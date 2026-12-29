import { useEffect, useRef } from 'react';
import { parse, type ParseError } from 'jsonc-parser';
import * as monaco from 'monaco-editor/editor/editor.api';
import 'monaco-editor/editor/common/services/treeViewsDndService';
import 'monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching';
import 'monaco-editor/editor/contrib/clipboard/browser/clipboard';
import 'monaco-editor/editor/contrib/codelens/browser/codeLensCache';
import 'monaco-editor/editor/contrib/comment/browser/comment';
import 'monaco-editor/editor/contrib/contextmenu/browser/contextmenu';
import 'monaco-editor/editor/contrib/find/browser/findController';
import 'monaco-editor/editor/contrib/folding/browser/folding';
import 'monaco-editor/editor/contrib/format/browser/formatActions';
import 'monaco-editor/editor/contrib/hover/browser/hoverContribution';
import 'monaco-editor/editor/contrib/linesOperations/browser/linesOperations';
import 'monaco-editor/editor/contrib/suggest/browser/suggestController';
import 'monaco-editor/editor/contrib/wordHighlighter/browser/wordHighlighter';
import { jsonDefaults } from 'monaco-editor/language/json/monaco.contribution';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import JsonWorker from 'monaco-editor/language/json/json.worker?worker';
import { cn } from '@ui/lib/utils';

interface MonacoGlobalEnvironment {
  getWorker: (moduleId: string, label: string) => Worker;
}

interface ErrorLensEntry {
  lineNumber: number;
  isError: boolean;
  label: string;
  fullMessage: string;
}

interface RegisteredSchema {
  uri: string;
  fileMatch: string[];
  schema: Record<string, unknown>;
}

const SLATE_THEME_ID = 'cordis-slate-dark';
const JSON_WORKER_LABEL = 'json' as const;
const MAX_ERROR_LENS_LENGTH = 68;

let isMonacoEnvironmentReady = false;
let isSlateThemeDefined = false;
const schemaRegistry = new Map<string, RegisteredSchema>();

function syncJsonSchemas(): void {
  jsonDefaults.setDiagnosticsOptions({
    validate: true,
    allowComments: true,
    trailingCommas: 'ignore',
    enableSchemaRequest: false,
    schemas: [...schemaRegistry.values()],
  });
}

function groupMarkersByLine(model: monaco.editor.ITextModel, markers: monaco.editor.IMarkerData[]): ErrorLensEntry[] {
  const byLine = new Map<number, monaco.editor.IMarkerData[]>();
  for (const marker of markers) {
    if (marker.severity < monaco.MarkerSeverity.Warning) continue;
    const list = byLine.get(marker.startLineNumber);
    if (list) {
      list.push(marker);
    } else {
      byLine.set(marker.startLineNumber, [marker]);
    }
  }

  const entries: ErrorLensEntry[] = [];
  const lineCount = model.getLineCount();
  for (const [lineNumber, lineMarkers] of byLine.entries()) {
    if (lineNumber < 1 || lineNumber > lineCount) continue;
    const sorted = [...lineMarkers].sort((left, right) => right.severity - left.severity);
    const primary = sorted[0];
    if (!primary) continue;
    const compactMessage = primary.message.replace(/\s+/g, ' ').trim();
    const clipped =
      compactMessage.length > MAX_ERROR_LENS_LENGTH
        ? `${compactMessage.slice(0, MAX_ERROR_LENS_LENGTH - 1)}…`
        : compactMessage;
    const extraCount = sorted.length > 1 ? ` (+${sorted.length - 1})` : '';
    entries.push({
      lineNumber,
      isError: primary.severity >= monaco.MarkerSeverity.Error,
      label: `${clipped}${extraCount}`,
      fullMessage: sorted.map(item => item.message).join('\n'),
    });
  }
  return entries;
}

function buildLineHighlightDecorations(entries: ErrorLensEntry[]): monaco.editor.IModelDeltaDecoration[] {
  return entries.map(entry => ({
    range: new monaco.Range(entry.lineNumber, 1, entry.lineNumber, 1),
    options: {
      isWholeLine: true,
      className: entry.isError ? 'cordis-error-lens-line-error' : 'cordis-error-lens-line-warning',
      overviewRuler: {
        color: entry.isError ? '#f87171' : '#fbbf24',
        position: monaco.editor.OverviewRulerLane.Right,
      },
    },
  }));
}

function createErrorLensWidget(
  model: monaco.editor.ITextModel,
  entry: ErrorLensEntry,
  index: number,
): monaco.editor.IContentWidget {
  const domNode = document.createElement('div');
  domNode.className = entry.isError ? 'cordis-error-lens-text-error' : 'cordis-error-lens-text-warning';
  domNode.textContent = entry.label;
  domNode.title = entry.fullMessage;

  return {
    getId: () => `cordis.errorLens.${entry.lineNumber}.${index}`,
    getDomNode: () => domNode,
    getPosition: () => {
      const clampedLine = Math.min(entry.lineNumber, model.getLineCount());
      return {
        position: { lineNumber: clampedLine, column: model.getLineMaxColumn(clampedLine) },
        preference: [monaco.editor.ContentWidgetPositionPreference.EXACT],
      };
    },
  };
}

function isValidJsoncSyntax(rawText: string): boolean {
  const errors: ParseError[] = [];
  parse(rawText, errors, { allowTrailingComma: true, disallowComments: false, allowEmptyContent: false });
  return errors.length === 0;
}

function ensureMonacoEnvironment(): void {
  if (isMonacoEnvironmentReady) return;
  const host = globalThis as typeof globalThis & { MonacoEnvironment?: MonacoGlobalEnvironment };
  host.MonacoEnvironment = {
    getWorker: (_moduleId: string, label: string) => {
      if (label === JSON_WORKER_LABEL) {
        return new JsonWorker();
      }
      return new EditorWorker();
    },
  };
  isMonacoEnvironmentReady = true;
}

function ensureSlateTheme(): void {
  if (isSlateThemeDefined) return;
  monaco.editor.defineTheme(SLATE_THEME_ID, {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment.line.json', foreground: '6b7280', fontStyle: 'italic' },
      { token: 'comment.block.json', foreground: '6b7280', fontStyle: 'italic' },
      { token: 'string.key.json', foreground: 'e4e4e7' },
      { token: 'string.value.json', foreground: '6ee7b7' },
      { token: 'number.json', foreground: 'fcd34d' },
      { token: 'keyword.json', foreground: 'c084fc' },
      { token: 'delimiter.bracket.json', foreground: '9b9ba5' },
      { token: 'delimiter.array.json', foreground: '9b9ba5' },
      { token: 'delimiter.colon.json', foreground: '8a8a96' },
      { token: 'delimiter.comma.json', foreground: '8a8a96' },
    ],
    colors: {
      'editor.background': '#0f0f12',
      'editor.foreground': '#f4f4f5',
      'editorGutter.background': '#0f0f12',
      'editorLineNumber.foreground': '#52525b',
      'editorLineNumber.activeForeground': '#d4d4d8',
      'editor.lineHighlightBackground': '#16161a',
      'editor.selectionBackground': '#32323a',
      'editor.inactiveSelectionBackground': '#222227',
      'editorCursor.foreground': '#f4f4f5',
      'editorIndentGuide.background1': '#222227',
      'editorIndentGuide.activeBackground1': '#32323a',
      'editorWidget.background': '#16161a',
      'editorWidget.border': '#32323a',
      'editorSuggestWidget.background': '#16161a',
      'editorSuggestWidget.border': '#32323a',
      'editorSuggestWidget.selectedBackground': '#222227',
      'editorSuggestWidget.highlightForeground': '#34d399',
      'editorHoverWidget.background': '#16161a',
      'editorHoverWidget.border': '#32323a',
      'editorError.foreground': '#f87171',
      'editorWarning.foreground': '#fbbf24',
      'scrollbarSlider.background': '#ffffff24',
      'scrollbarSlider.hoverBackground': '#ffffff40',
      'scrollbarSlider.activeBackground': '#ffffff55',
    },
  });
  isSlateThemeDefined = true;
}

export interface JsonEditorHandle {
  undo: () => void;
  redo: () => void;
  format: () => void;
}

export interface JsonEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  schema?: Record<string, unknown>;
  schemaUri?: string;
  modelUri?: string;
  readOnly?: boolean;
  fontSize?: number;
  tabSize?: number;
  autoFormatOnPaste?: boolean;
  errorLens?: boolean;
  onSave?: () => void;
  onActionsReady?: (handle: JsonEditorHandle | null) => void;
  className?: string;
}

/**
 * Editor JSONC estilo VS Code encapsulado sobre Monaco com workers locais (100% offline),
 * validação por JSON Schema, comentários `//`, auto-formatação e Error Lens inline.
 */
export function JsonEditor({
  value,
  onChange,
  schema,
  schemaUri = 'cordis://schema.json',
  modelUri = 'cordis://document.json',
  readOnly = false,
  fontSize = 13,
  tabSize = 2,
  autoFormatOnPaste = true,
  errorLens = true,
  onSave,
  onActionsReady,
  className,
}: JsonEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const onChangeRef = useRef(onChange);
  const onSaveRef = useRef(onSave);
  const onActionsReadyRef = useRef(onActionsReady);
  const initialValueRef = useRef(value);
  const initialOptionsRef = useRef({ readOnly, fontSize, tabSize, autoFormatOnPaste, errorLens });
  const autoFormatRef = useRef(autoFormatOnPaste);
  const errorLensEnabledRef = useRef(errorLens);
  const syncMarkersRef = useRef<(() => void) | null>(null);
  const isApplyingExternalRef = useRef(false);

  useEffect(() => {
    onChangeRef.current = onChange;
    onSaveRef.current = onSave;
    onActionsReadyRef.current = onActionsReady;
    initialValueRef.current = value;
    initialOptionsRef.current = { readOnly, fontSize, tabSize, autoFormatOnPaste, errorLens };
    autoFormatRef.current = autoFormatOnPaste;
    errorLensEnabledRef.current = errorLens;
  });

  useEffect(() => {
    if (schema) {
      schemaRegistry.set(schemaUri, { uri: schemaUri, fileMatch: [modelUri], schema });
    } else {
      schemaRegistry.delete(schemaUri);
    }
    syncJsonSchemas();
  }, [schema, schemaUri, modelUri]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    ensureMonacoEnvironment();
    ensureSlateTheme();
    syncJsonSchemas();

    const parsedUri = monaco.Uri.parse(modelUri);
    const existingModel = monaco.editor.getModel(parsedUri);
    const initialValue = initialValueRef.current;
    const model = existingModel ?? monaco.editor.createModel(initialValue, 'json', parsedUri);
    if (existingModel && existingModel.getValue() !== initialValue) {
      existingModel.setValue(initialValue);
    }

    const opts = initialOptionsRef.current;
    model.updateOptions({ tabSize: opts.tabSize, insertSpaces: true });

    const editor = monaco.editor.create(container, {
      model,
      theme: SLATE_THEME_ID,
      readOnly: opts.readOnly,
      automaticLayout: true,
      fontFamily: '"Geist Mono Variable", ui-monospace, monospace',
      fontSize: opts.fontSize,
      lineHeight: Math.round(opts.fontSize * 1.62),
      tabSize: opts.tabSize,
      insertSpaces: true,
      minimap: { enabled: false },
      lineNumbers: 'on',
      renderLineHighlight: 'line',
      scrollBeyondLastLine: false,
      folding: true,
      bracketPairColorization: { enabled: true },
      matchBrackets: 'always',
      autoIndent: 'full',
      autoClosingBrackets: 'always',
      autoClosingQuotes: 'always',
      formatOnPaste: true,
      formatOnType: true,
      renderWhitespace: 'selection',
      guides: {
        indentation: true,
        highlightActiveIndentation: true,
        bracketPairs: 'active',
        bracketPairsHorizontal: 'active',
      },
      quickSuggestions: { other: true, comments: false, strings: true },
      suggestOnTriggerCharacters: true,
      hover: { enabled: 'on', delay: 250 },
      padding: { top: 12, bottom: 12 },
      overviewRulerBorder: false,
      hideCursorInOverviewRuler: true,
    });

    editorRef.current = editor;
    const errorLensLines = editor.createDecorationsCollection();
    let activeWidgets: monaco.editor.IContentWidget[] = [];

    const clearLensWidgets = () => {
      for (const widget of activeWidgets) {
        editor.removeContentWidget(widget);
      }
      activeWidgets = [];
    };

    const syncMarkers = () => {
      if (!errorLensEnabledRef.current) {
        errorLensLines.clear();
        clearLensWidgets();
        return;
      }
      const markers = monaco.editor.getModelMarkers({ resource: parsedUri });
      const relevant = markers.filter(marker => marker.severity >= monaco.MarkerSeverity.Warning);
      const entries = groupMarkersByLine(model, relevant);
      errorLensLines.set(buildLineHighlightDecorations(entries));
      clearLensWidgets();
      activeWidgets = entries.map((entry, index) => createErrorLensWidget(model, entry, index));
      for (const widget of activeWidgets) {
        editor.addContentWidget(widget);
      }
    };
    syncMarkersRef.current = syncMarkers;

    const pasteSub = editor.onDidPaste(() => {
      if (!autoFormatRef.current) return;
      window.setTimeout(() => {
        if (!isValidJsoncSyntax(model.getValue())) return;
        void editor.getAction('editor.action.formatDocument')?.run();
      }, 20);
    });

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      const formatAction = isValidJsoncSyntax(model.getValue())
        ? editor.getAction('editor.action.formatDocument')
        : null;
      if (formatAction) {
        void formatAction.run().finally(() => onSaveRef.current?.());
      } else {
        onSaveRef.current?.();
      }
    });

    const contentSub = model.onDidChangeContent(() => {
      if (isApplyingExternalRef.current) return;
      onChangeRef.current(model.getValue());
    });

    const markerSub = monaco.editor.onDidChangeMarkers(uris => {
      if (!uris.some(uri => uri.toString() === parsedUri.toString())) return;
      syncMarkers();
    });

    syncMarkers();
    onActionsReadyRef.current?.({
      undo: () => {
        editor.focus();
        editor.trigger('cordis-toolbar', 'undo', null);
      },
      redo: () => {
        editor.focus();
        editor.trigger('cordis-toolbar', 'redo', null);
      },
      format: () => {
        editor.focus();
        void editor.getAction('editor.action.formatDocument')?.run();
      },
    });
    editor.focus();

    return () => {
      onActionsReadyRef.current?.(null);
      syncMarkersRef.current = null;
      clearLensWidgets();
      errorLensLines.clear();
      pasteSub.dispose();
      markerSub.dispose();
      contentSub.dispose();
      editor.dispose();
      if (!existingModel) {
        model.dispose();
      }
      editorRef.current = null;
    };
  }, [modelUri]);

  useEffect(() => {
    editorRef.current?.updateOptions({
      readOnly,
      fontSize,
      lineHeight: Math.round(fontSize * 1.62),
      tabSize,
    });
    editorRef.current?.getModel()?.updateOptions({ tabSize, insertSpaces: true });
    syncMarkersRef.current?.();
  }, [readOnly, fontSize, tabSize, errorLens]);

  useEffect(() => {
    const editor = editorRef.current;
    const model = editor?.getModel();
    if (!editor || !model || model.getValue() === value) return;
    isApplyingExternalRef.current = true;
    const position = editor.getPosition();
    model.setValue(value);
    if (position) {
      editor.setPosition(position);
    }
    isApplyingExternalRef.current = false;
  }, [value]);

  return <div ref={containerRef} data-slot="json-editor" className={cn('h-full w-full min-h-0', className)} />;
}

export default JsonEditor;

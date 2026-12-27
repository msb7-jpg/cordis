/**
 * @module ui/core/errors/AppErrorBoundary
 * @description Error Boundary global e por rota no padrão Slate Pro Studio com recuperação imediata e detalhes técnicos copiáveis.
 */

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, RefreshCw, RotateCcw } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { CopyButton } from '@ui/components/ui/copy-button';
import { CollapsibleRegion } from '@ui/components/ui/motion/presence-primitives';
import { Surface } from '@ui/components/ui/surface';
import { cn } from '@ui/lib/utils';

/** Propriedades do `AppErrorBoundary`. */
export interface AppErrorBoundaryProps {
  scope?: string;
  variant?: 'fullscreen' | 'inline';
  onReset?: () => void;
  children: ReactNode;
}

interface AppErrorBoundaryState {
  error: Error | null;
  componentStack: string | null;
  showDetails: boolean;
}

interface ErrorFallbackViewProps {
  scope: string;
  variant: 'fullscreen' | 'inline';
  error: Error;
  componentStack: string | null;
  showDetails: boolean;
  onToggleDetails: () => void;
  onRetry: () => void;
}

function formatErrorReport(scope: string, error: Error, componentStack: string | null): string {
  const lines = [`Escopo: ${scope}`, `Data: ${new Date().toISOString()}`, `Erro: ${error.name}: ${error.message}`];
  if (error.stack) {
    lines.push('', 'Stack:', error.stack);
  }
  if (componentStack) {
    lines.push('', 'Componentes:', componentStack.trim());
  }
  return lines.join('\n');
}

function ErrorFallbackView({
  scope,
  variant,
  error,
  componentStack,
  showDetails,
  onToggleDetails,
  onRetry,
}: ErrorFallbackViewProps) {
  const report = formatErrorReport(scope, error, componentStack);
  const isFullscreen = variant === 'fullscreen';

  return (
    <Surface
      role="alert"
      tone={isFullscreen ? 'canvas' : 'transparent'}
      padding="lg"
      data-testid="app-error-boundary"
      className={cn('flex w-full items-center justify-center', isFullscreen ? 'min-h-screen' : 'h-full min-h-64')}
    >
      <Surface
        tone="base"
        border="strong"
        radius="2xl"
        padding="lg"
        shadow="2xl"
        gap="md"
        className="flex w-full max-w-lg flex-col"
      >
        <div className="flex items-start gap-3.5">
          <Surface
            tone="destructive"
            border="destructive"
            radius="full"
            className="flex size-10 shrink-0 items-center justify-center"
            aria-hidden="true"
          >
            <AlertTriangle className="h-5 w-5 text-destructive-foreground" strokeWidth={1.75} />
          </Surface>

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold tracking-tight text-foreground">Algo deu errado nesta tela</h2>
              <Badge variant="destructive" size="sm">
                {scope}
              </Badge>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              O servidor de projeção continua ativo. Você pode tentar novamente sem fechar o aplicativo.
            </p>
          </div>
        </div>

        <Surface tone="canvas" border="subtle" radius="lg" padding="sm" className="min-w-0">
          <p className="truncate font-mono text-caption text-destructive-soft">
            {error.message || 'Erro inesperado durante a renderização.'}
          </p>
        </Surface>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="default" size="sm" onClick={onRetry}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Tentar novamente</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Recarregar</span>
            </Button>
          </div>

          <Button variant="ghost" size="xs" onClick={onToggleDetails} aria-expanded={showDetails}>
            {showDetails ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            <span>Detalhes</span>
          </Button>
        </div>

        <CollapsibleRegion isOpen={showDetails}>
          <div className="flex flex-col gap-2 pt-1">
            <Surface tone="canvas" border="subtle" radius="lg" padding="sm" className="max-h-48 overflow-y-auto">
              <pre className="whitespace-pre-wrap break-words font-mono text-2xs leading-relaxed text-muted-foreground">
                {report}
              </pre>
            </Surface>
            <div className="flex justify-end">
              <CopyButton value={report} label="Copiar relatório" copiedLabel="Copiado" size="xs" />
            </div>
          </div>
        </CollapsibleRegion>
      </Surface>
    </Surface>
  );
}

/**
 * Captura exceções de renderização React e exibe uma tela de recuperação consistente sem derrubar o app inteiro.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  override state: AppErrorBoundaryState = { error: null, componentStack: null, showDetails: false };

  /**
   * Atualiza o estado interno com a exceção capturada durante o render.
   *
   * @param error - Exceção lançada pela árvore filha.
   * @returns Novo estado parcial contendo o erro.
   */
  static getDerivedStateFromError(error: Error): Partial<AppErrorBoundaryState> {
    return { error };
  }

  /**
   * Registra o erro capturado e armazena a pilha de componentes para inspeção.
   *
   * @param error - Exceção lançada pela árvore filha.
   * @param info - Metadados do React com a pilha de componentes.
   */
  override componentDidCatch(error: Error, info: ErrorInfo): void {
    const scope = this.props.scope ?? 'Aplicação';
    console.error(`[AppErrorBoundary:${scope}]`, error, info.componentStack);
    this.setState({ componentStack: info.componentStack ?? null });
  }

  private handleToggleDetails = (): void => {
    this.setState(prev => ({ showDetails: !prev.showDetails }));
  };

  private handleRetry = (): void => {
    this.setState({ error: null, componentStack: null, showDetails: false });
    this.props.onReset?.();
  };

  /**
   * Renderiza a tela de fallback quando houver erro ativo ou os filhos normalmente.
   *
   * @returns Fallback de recuperação ou conteúdo normal da rota.
   */
  override render(): ReactNode {
    const { error, componentStack, showDetails } = this.state;
    if (error) {
      return (
        <ErrorFallbackView
          scope={this.props.scope ?? 'Aplicação'}
          variant={this.props.variant ?? 'fullscreen'}
          error={error}
          componentStack={componentStack}
          showDetails={showDetails}
          onToggleDetails={this.handleToggleDetails}
          onRetry={this.handleRetry}
        />
      );
    }
    return this.props.children;
  }
}

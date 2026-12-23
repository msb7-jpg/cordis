import { describe, expect, test } from 'bun:test';
import { shouldAllowNativeContextMenu } from '../native-context-menu';

describe('shouldAllowNativeContextMenu', () => {
  test('returns false for null or non-element targets', () => {
    expect(shouldAllowNativeContextMenu(null)).toBe(false);
    expect(shouldAllowNativeContextMenu({} as EventTarget)).toBe(false);
  });

  test('allows native menu for editable targets and blocks non-editable elements', () => {
    const previousHtmlElement = globalThis.HTMLElement;
    class FakeHtmlElement {
      tagName: string;
      isContentEditable: boolean;
      closestMatch: unknown;

      constructor(tagName: string, isContentEditable = false, closestMatch: unknown = null) {
        this.tagName = tagName;
        this.isContentEditable = isContentEditable;
        this.closestMatch = closestMatch;
      }

      closest() {
        return this.closestMatch;
      }
    }

    globalThis.HTMLElement = FakeHtmlElement as unknown as typeof HTMLElement;
    try {
      expect(shouldAllowNativeContextMenu(new FakeHtmlElement('INPUT') as unknown as EventTarget)).toBe(true);
      expect(shouldAllowNativeContextMenu(new FakeHtmlElement('TEXTAREA') as unknown as EventTarget)).toBe(true);
      expect(shouldAllowNativeContextMenu(new FakeHtmlElement('DIV', true) as unknown as EventTarget)).toBe(true);
      expect(shouldAllowNativeContextMenu(new FakeHtmlElement('SPAN', false, {}) as unknown as EventTarget)).toBe(true);
      expect(shouldAllowNativeContextMenu(new FakeHtmlElement('DIV', false, null) as unknown as EventTarget)).toBe(
        false,
      );
    } finally {
      globalThis.HTMLElement = previousHtmlElement;
    }
  });
});

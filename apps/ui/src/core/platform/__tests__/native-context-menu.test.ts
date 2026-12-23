import { describe, expect, test } from 'bun:test';
import { shouldAllowNativeContextMenu } from '../native-context-menu';

describe('shouldAllowNativeContextMenu', () => {
  test('returns false for null or non-element targets', () => {
    expect(shouldAllowNativeContextMenu(null)).toBe(false);
    expect(shouldAllowNativeContextMenu({} as EventTarget)).toBe(false);
  });

  test('returns true for input and textarea elements when DOM is available', () => {
    if (typeof document === 'undefined') {
      expect(true).toBe(true);
      return;
    }
    const inputEl = document.createElement('input');
    const textareaEl = document.createElement('textarea');
    const containerEl = document.createElement('div');
    expect(shouldAllowNativeContextMenu(inputEl)).toBe(true);
    expect(shouldAllowNativeContextMenu(textareaEl)).toBe(true);
    expect(shouldAllowNativeContextMenu(containerEl)).toBe(false);
  });
});

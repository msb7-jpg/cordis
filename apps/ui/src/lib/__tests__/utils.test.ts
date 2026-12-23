import { describe, expect, it } from 'bun:test';
import { cn } from '../utils';

describe('cn (extendTailwindMerge)', () => {
  it('preserves custom font-size tokens alongside text color tokens', () => {
    expect(cn('text-caption', 'text-muted-foreground')).toBe('text-caption text-muted-foreground');
    expect(cn('text-muted-foreground', 'text-caption')).toBe('text-muted-foreground text-caption');
    expect(cn('text-3xs', 'text-foreground')).toBe('text-3xs text-foreground');
    expect(cn('text-2xs', 'text-subtle-foreground')).toBe('text-2xs text-subtle-foreground');
    expect(cn('text-ui', 'text-foreground')).toBe('text-ui text-foreground');
  });

  it('resolves conflicts between custom and built-in font-size tokens', () => {
    expect(cn('text-xs', 'text-caption')).toBe('text-caption');
    expect(cn('text-caption', 'text-xs')).toBe('text-xs');
  });

  it('resolves semantic background conflicts normally', () => {
    expect(cn('bg-surface', 'bg-elevated')).toBe('bg-elevated');
  });
});

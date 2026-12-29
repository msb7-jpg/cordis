/**
 * @module ui/components/ui/motion/__tests__/tokens.test
 * @description Garantias contra regressões silenciosas nos tokens de transição (`restDelta` compatível com `scale`).
 */

import { describe, expect, it } from 'bun:test';
import { STUDIO_TRANSITION } from '../tokens';

describe('STUDIO_TRANSITION motion invariants', () => {
  it('mantém mediaModalSpring sem restDelta/restSpeed grosseiro que encerre scale no frame 0', () => {
    const spring = STUDIO_TRANSITION.mediaModalSpring as {
      type?: string;
      restDelta?: number;
      restSpeed?: number;
    };
    expect(spring.type).toBe('spring');
    if (spring.restDelta !== undefined) {
      expect(spring.restDelta).toBeLessThanOrEqual(0.01);
    }
    if (spring.restSpeed !== undefined) {
      expect(spring.restSpeed).toBeLessThanOrEqual(0.1);
    }
  });
});

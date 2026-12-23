import { describe, expect, it } from 'bun:test';
import { LumenEventBus } from '../event-bus';

describe('LumenEventBus', () => {
  it('entrega eventos para ouvintes inscritos e respeita cancelamento de inscrição', () => {
    const bus = new LumenEventBus();
    const received: number[] = [];

    const unsubscribe = bus.on<number>('slide-changed', slideIndex => {
      received.push(slideIndex);
    });

    bus.emit('slide-changed', 1);
    bus.emit('slide-changed', 2);
    unsubscribe();
    bus.emit('slide-changed', 3);

    expect(received).toEqual([1, 2]);
  });
});

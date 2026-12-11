import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { sortearAtraso, useBotTurn } from './useBotTurn';

describe('sortearAtraso', () => {
  it('fica sempre entre 900 e 1400ms', () => {
    expect(sortearAtraso(900, 1400, () => 0)).toBe(900);
    expect(sortearAtraso(900, 1400, () => 0.999999)).toBe(1400);
    for (let i = 0; i < 200; i++) {
      const a = sortearAtraso();
      expect(a).toBeGreaterThanOrEqual(900);
      expect(a).toBeLessThanOrEqual(1400);
    }
  });
});

describe('useBotTurn', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('mostra "pensando" e joga depois do atraso', () => {
    const jogar = vi.fn();
    const meio = () => 0.5;
    const { result, rerender } = renderHook((p: { ativo: boolean }) => useBotTurn({ ativo: p.ativo, jogar, aleatorio: meio }), {
      initialProps: { ativo: false },
    });
    expect(result.current.pensando).toBe(false);
    rerender({ ativo: true });
    expect(result.current.pensando).toBe(true);
    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(jogar).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(jogar).toHaveBeenCalledTimes(1);
    expect(result.current.pensando).toBe(false);
  });

  it('cancela a jogada se deixar de ser a vez do Caio', () => {
    const jogar = vi.fn();
    const { rerender } = renderHook((p: { ativo: boolean }) => useBotTurn({ ativo: p.ativo, jogar }), {
      initialProps: { ativo: true },
    });
    rerender({ ativo: false });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(jogar).not.toHaveBeenCalled();
  });

  it('agenda uma nova ação quando a chave muda', () => {
    const jogar = vi.fn();
    const { rerender } = renderHook((p: { chave: number }) => useBotTurn({ ativo: true, chave: p.chave, jogar }), {
      initialProps: { chave: 1 },
    });
    act(() => {
      vi.advanceTimersByTime(1400);
    });
    rerender({ chave: 2 });
    act(() => {
      vi.advanceTimersByTime(1400);
    });
    expect(jogar).toHaveBeenCalledTimes(2);
  });
});

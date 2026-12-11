import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { reducerUndo, useUndo } from './useUndo';

describe('reducerUndo', () => {
  it('empilha e desfaz em ordem', () => {
    let p = { passado: [] as number[], presente: 0 };
    p = reducerUndo(p, { tipo: 'push', estado: 1 });
    p = reducerUndo(p, { tipo: 'push', estado: 2 });
    expect(p).toEqual({ passado: [0, 1], presente: 2 });
    p = reducerUndo(p, { tipo: 'undo' });
    expect(p.presente).toBe(1);
    p = reducerUndo(p, { tipo: 'undo' });
    expect(p.presente).toBe(0);
  });

  it('desfazer sem histórico não muda nada', () => {
    const p = { passado: [], presente: 'a' };
    expect(reducerUndo(p, { tipo: 'undo' })).toBe(p);
  });

  it('reset limpa a pilha', () => {
    const p = reducerUndo({ passado: [1, 2], presente: 3 }, { tipo: 'reset', estado: 9 });
    expect(p).toEqual({ passado: [], presente: 9 });
  });

  it('substituir troca o presente sem criar ponto de desfazer', () => {
    const p = reducerUndo({ passado: [1], presente: 2 }, { tipo: 'substituir', estado: 5 });
    expect(p).toEqual({ passado: [1], presente: 5 });
  });
});

describe('useUndo', () => {
  it('expõe push, undo, canUndo e reset', () => {
    const { result } = renderHook(() => useUndo(() => ({ n: 0 })));
    expect(result.current.canUndo).toBe(false);
    act(() => result.current.push({ n: 1 }));
    act(() => result.current.push({ n: 2 }));
    expect(result.current.estado.n).toBe(2);
    expect(result.current.passos).toBe(2);
    act(() => result.current.undo());
    expect(result.current.estado.n).toBe(1);
    expect(result.current.canUndo).toBe(true);
    act(() => result.current.reset({ n: 10 }));
    expect(result.current.estado.n).toBe(10);
    expect(result.current.canUndo).toBe(false);
  });
});

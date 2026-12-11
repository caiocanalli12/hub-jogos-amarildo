import { useCallback, useReducer } from 'react';

/** Estado da pilha de desfazer: o presente e todos os estados anteriores. */
export interface PilhaUndo<T> {
  passado: T[];
  presente: T;
}

export type AcaoUndo<T> =
  | { tipo: 'push'; estado: T }
  | { tipo: 'undo' }
  | { tipo: 'reset'; estado: T }
  | { tipo: 'substituir'; estado: T };

/** Reducer puro (testável sem React). Desfazer é ilimitado. */
export function reducerUndo<T>(pilha: PilhaUndo<T>, acao: AcaoUndo<T>): PilhaUndo<T> {
  switch (acao.tipo) {
    case 'push':
      return { passado: [...pilha.passado, pilha.presente], presente: acao.estado };
    case 'undo': {
      if (pilha.passado.length === 0) return pilha;
      const passado = pilha.passado.slice(0, -1);
      return { passado, presente: pilha.passado[pilha.passado.length - 1] };
    }
    case 'reset':
      return { passado: [], presente: acao.estado };
    case 'substituir':
      return { passado: pilha.passado, presente: acao.estado };
  }
}

export interface UseUndo<T> {
  /** Estado atual. */
  estado: T;
  /** Registra um novo estado (o atual vai para a pilha). */
  push: (novo: T) => void;
  /** Volta ao estado anterior. */
  undo: () => void;
  canUndo: boolean;
  /** Recomeça a pilha com um estado novo (ex.: nova partida). */
  reset: (novo: T) => void;
  /** Troca o estado atual sem criar um ponto de desfazer (ex.: animação automática). */
  substituir: (novo: T) => void;
  /** Quantos passos dá para desfazer. */
  passos: number;
}

/** Pilha de estados para "↶ Desfazer" ilimitado. Os estados devem ser imutáveis. */
export function useUndo<T>(inicial: T | (() => T)): UseUndo<T> {
  const [pilha, despachar] = useReducer(
    reducerUndo<T>,
    undefined,
    (): PilhaUndo<T> => ({
      passado: [],
      presente: typeof inicial === 'function' ? (inicial as () => T)() : inicial,
    }),
  );

  const push = useCallback((estado: T) => despachar({ tipo: 'push', estado }), []);
  const undo = useCallback(() => despachar({ tipo: 'undo' }), []);
  const reset = useCallback((estado: T) => despachar({ tipo: 'reset', estado }), []);
  const substituir = useCallback((estado: T) => despachar({ tipo: 'substituir', estado }), []);

  return {
    estado: pilha.presente,
    push,
    undo,
    canUndo: pilha.passado.length > 0,
    reset,
    substituir,
    passos: pilha.passado.length,
  };
}

import { useEffect, useRef, useState } from 'react';

export const ATRASO_MIN = 900;
export const ATRASO_MAX = 1400;

/** Sorteia o atraso da jogada do Caio (900–1400ms por padrão). */
export function sortearAtraso(min = ATRASO_MIN, max = ATRASO_MAX, aleatorio: () => number = Math.random): number {
  return Math.round(min + (max - min) * aleatorio());
}

export interface OpcoesBotTurn {
  /** true quando é a vez do Caio agir. */
  ativo: boolean;
  /** Faz a jogada do Caio. Sempre chama a versão mais recente. */
  jogar: () => void;
  /**
   * Muda a cada ação (ex.: número da jogada ou o próprio estado do jogo).
   * Se o Caio jogar várias vezes seguidas, cada mudança agenda uma nova ação.
   */
  chave?: unknown;
  atrasoMin?: number;
  atrasoMax?: number;
  /** Para testes. */
  aleatorio?: () => number;
}

/**
 * Agenda a jogada do Caio com um atraso de 900–1400ms e expõe o estado "pensando",
 * para mostrar o balão "Caio está pensando…".
 */
export function useBotTurn({ ativo, jogar, chave, atrasoMin = ATRASO_MIN, atrasoMax = ATRASO_MAX, aleatorio }: OpcoesBotTurn) {
  const [pensando, setPensando] = useState(false);
  const jogarRef = useRef(jogar);
  jogarRef.current = jogar;

  useEffect(() => {
    if (!ativo) {
      setPensando(false);
      return;
    }
    setPensando(true);
    const t = window.setTimeout(() => {
      setPensando(false);
      jogarRef.current();
    }, sortearAtraso(atrasoMin, atrasoMax, aleatorio));
    return () => window.clearTimeout(t);
  }, [ativo, chave, atrasoMin, atrasoMax, aleatorio]);

  return { pensando };
}

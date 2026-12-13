/* =====================================================================
   Show do Milhão — regras puras (sem React).

   16 perguntas: 1–5 fáceis, 6–10 médias, 11–15 difíceis e a 16ª do milhão.
   A cada pergunta: ACERTAR = valor da pergunta, PARAR = o que já acumulou,
   ERRAR = metade de PARAR (na pergunta do milhão, errar = R$ 0).
   Ajudas: 3 pulos, cartas, universitários e placas (uma vez cada).
   Na pergunta do milhão, nenhuma ajuda pode ser usada.
   ===================================================================== */

export type Nivel = 'facil' | 'medio' | 'dificil' | 'milhao';
export type Ajuda = 'cartas' | 'universitarios' | 'placas';
export type ValorCarta = 'K' | 'A' | '2' | '3';

export interface Pergunta {
  id: string;
  nivel: Nivel;
  pergunta: string;
  alternativas: string[];
  correta: number;
}

export const TOTAL_PERGUNTAS = 16;
export const PULOS = 3;

/** Escada de prêmios (índice 0 = 1ª pergunta). */
export const PREMIOS = [
  1_000, 2_000, 3_000, 4_000, 5_000, 10_000, 20_000, 30_000, 40_000, 50_000, 100_000, 200_000, 300_000, 400_000, 500_000, 1_000_000,
] as const;

export function nivelDaPergunta(indice: number): Nivel {
  if (indice < 5) return 'facil';
  if (indice < 10) return 'medio';
  if (indice < 15) return 'dificil';
  return 'milhao';
}

export const ehDoMilhao = (indice: number) => indice === TOTAL_PERGUNTAS - 1;

export interface Valores {
  acertar: number;
  parar: number;
  errar: number;
}

/** Os três valores mostrados em cada pergunta. */
export function valores(indice: number): Valores {
  const acertar = PREMIOS[indice];
  const parar = indice === 0 ? 0 : PREMIOS[indice - 1];
  const errar = ehDoMilhao(indice) ? 0 : Math.floor(parar / 2);
  return { acertar, parar, errar };
}

/** R$ 1 mil · R$ 2.500 · R$ 1 MILHÃO · R$ 0 */
export function formatarReais(valor: number): string {
  if (valor >= 1_000_000) return 'R$ 1 MILHÃO';
  if (valor >= 1_000 && valor % 1_000 === 0) return `R$ ${valor / 1_000} mil`;
  return `R$ ${valor.toLocaleString('pt-BR')}`;
}

/* ----------------------------- Sorteio ----------------------------- */

export function sortearPergunta(
  banco: Pergunta[],
  nivel: Nivel,
  usadas: ReadonlySet<string>,
  aleatorio: () => number = Math.random,
  evitar: ReadonlySet<string> = new Set(),
): Pergunta {
  const doNivel = banco.filter((p) => p.nivel === nivel);
  let livres = doNivel.filter((p) => !usadas.has(p.id) && !evitar.has(p.id));
  // Acabaram as novas desse nível: volta a usar as antigas (menos as desta partida).
  if (livres.length === 0) livres = doNivel.filter((p) => !evitar.has(p.id));
  if (livres.length === 0) livres = doNivel;
  return livres[Math.floor(aleatorio() * livres.length)];
}

/* ----------------------------- Estado ----------------------------- */

export interface Fim {
  motivo: 'milhao' | 'parou' | 'errou';
  premio: number;
}

export interface Estado {
  indice: number;
  pergunta: Pergunta;
  /** Ids sorteados nesta partida (inclui os pulados). */
  vistas: string[];
  pulos: number;
  usadas: Record<Ajuda, boolean>;
  /** Alternativas eliminadas pelas cartas na pergunta atual. */
  eliminadas: number[];
  fim: Fim | null;
}

export function novoJogo(banco: Pergunta[], usadasNaSessao: ReadonlySet<string>, aleatorio: () => number = Math.random): Estado {
  const pergunta = sortearPergunta(banco, 'facil', usadasNaSessao, aleatorio);
  return {
    indice: 0,
    pergunta,
    vistas: [pergunta.id],
    pulos: PULOS,
    usadas: { cartas: false, universitarios: false, placas: false },
    eliminadas: [],
    fim: null,
  };
}

export interface Resposta {
  acertou: boolean;
  estado: Estado;
}

export function responder(
  e: Estado,
  alternativa: number,
  banco: Pergunta[],
  usadasNaSessao: ReadonlySet<string>,
  aleatorio: () => number = Math.random,
): Resposta | null {
  if (e.fim || alternativa < 0 || alternativa > 3 || e.eliminadas.includes(alternativa)) return null;
  const acertou = alternativa === e.pergunta.correta;
  if (!acertou) return { acertou, estado: { ...e, fim: { motivo: 'errou', premio: valores(e.indice).errar } } };
  if (ehDoMilhao(e.indice)) return { acertou, estado: { ...e, fim: { motivo: 'milhao', premio: PREMIOS[e.indice] } } };

  const indice = e.indice + 1;
  const pergunta = sortearPergunta(banco, nivelDaPergunta(indice), usadasNaSessao, aleatorio, new Set(e.vistas));
  return { acertou, estado: { ...e, indice, pergunta, vistas: [...e.vistas, pergunta.id], eliminadas: [] } };
}

/** Encerra levando o valor acumulado. */
export function parar(e: Estado): Estado | null {
  if (e.fim) return null;
  return { ...e, fim: { motivo: 'parou', premio: valores(e.indice).parar } };
}

/* ----------------------------- Ajudas ----------------------------- */

export const ajudasBloqueadas = (e: Estado) => ehDoMilhao(e.indice) || !!e.fim;

export function podePular(e: Estado): boolean {
  return !ajudasBloqueadas(e) && e.pulos > 0;
}

/** Troca a pergunta por outra do mesmo nível (no máximo 3 vezes por partida). */
export function pular(
  e: Estado,
  banco: Pergunta[],
  usadasNaSessao: ReadonlySet<string>,
  aleatorio: () => number = Math.random,
): Estado | null {
  if (!podePular(e)) return null;
  const pergunta = sortearPergunta(banco, nivelDaPergunta(e.indice), usadasNaSessao, aleatorio, new Set(e.vistas));
  return { ...e, pergunta, vistas: [...e.vistas, pergunta.id], pulos: e.pulos - 1, eliminadas: [] };
}

export function podeUsar(e: Estado, ajuda: Ajuda): boolean {
  return !ajudasBloqueadas(e) && !e.usadas[ajuda];
}

/** Marca a ajuda como usada (cada uma vale uma vez por partida). */
export function usarAjuda(e: Estado, ajuda: Ajuda): Estado | null {
  if (!podeUsar(e, ajuda)) return null;
  return { ...e, usadas: { ...e.usadas, [ajuda]: true } };
}

export const ELIMINA: Record<ValorCarta, number> = { K: 0, A: 1, '2': 2, '3': 3 };

export function embaralhar<T>(lista: readonly T[], aleatorio: () => number = Math.random): T[] {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** As 4 cartas viradas para baixo, embaralhadas. */
export const embaralharCartas = (aleatorio: () => number = Math.random): ValorCarta[] => embaralhar(['K', 'A', '2', '3'], aleatorio);

/** Escolhe `quantas` alternativas erradas para sumir (nunca a correta). */
export function eliminarAlternativas(pergunta: Pergunta, quantas: number, aleatorio: () => number = Math.random): number[] {
  const erradas = [0, 1, 2, 3].filter((i) => i !== pergunta.correta);
  return embaralhar(erradas, aleatorio)
    .slice(0, Math.max(0, Math.min(3, quantas)))
    .sort((a, b) => a - b);
}

/** Usa as cartas: marca a ajuda e elimina conforme a carta tirada. */
export function usarCartas(e: Estado, carta: ValorCarta, aleatorio: () => number = Math.random): Estado | null {
  const marcado = usarAjuda(e, 'cartas');
  if (!marcado) return null;
  return { ...marcado, eliminadas: eliminarAlternativas(e.pergunta, ELIMINA[carta], aleatorio) };
}

/** Chance de cada universitário acertar, pelo nível. */
export const CHANCE_UNIVERSITARIO: Record<Exclude<Nivel, 'milhao'>, number> = { facil: 0.85, medio: 0.7, dificil: 0.5 };

const nivelDeAjuda = (n: Nivel): Exclude<Nivel, 'milhao'> => (n === 'milhao' ? 'dificil' : n);

/** As respostas (índices) dos 3 universitários. Nunca escolhem uma alternativa eliminada. */
export function respostasUniversitarios(pergunta: Pergunta, eliminadas: number[], aleatorio: () => number = Math.random): number[] {
  const chance = CHANCE_UNIVERSITARIO[nivelDeAjuda(pergunta.nivel)];
  const erradas = [0, 1, 2, 3].filter((i) => i !== pergunta.correta && !eliminadas.includes(i));
  return [0, 1, 2].map(() => {
    if (erradas.length === 0 || aleatorio() < chance) return pergunta.correta;
    return erradas[Math.floor(aleatorio() * erradas.length)];
  });
}

/** Quanto da plateia vai na correta, pelo nível (faixa mínima–máxima). */
export const FAIXA_PLATEIA: Record<Exclude<Nivel, 'milhao'>, [number, number]> = {
  facil: [0.62, 0.82],
  medio: [0.45, 0.62],
  dificil: [0.33, 0.48],
};

/** Porcentagens das placas para as 4 alternativas (somam 100; eliminadas = 0). */
export function porcentagensPlacas(pergunta: Pergunta, eliminadas: number[], aleatorio: () => number = Math.random): number[] {
  const restantes = [0, 1, 2, 3].filter((i) => i !== pergunta.correta && !eliminadas.includes(i));
  if (restantes.length === 0) return [0, 1, 2, 3].map((i) => (i === pergunta.correta ? 100 : 0));
  const [min, max] = FAIXA_PLATEIA[nivelDeAjuda(pergunta.nivel)];
  const naCorreta = Math.round((min + (max - min) * aleatorio()) * 100);
  const pesos = restantes.map(() => 0.4 + aleatorio());
  const soma = pesos.reduce((a, b) => a + b, 0);
  const resultado = [0, 0, 0, 0];
  resultado[pergunta.correta] = naCorreta;
  let sobra = 100 - naCorreta;
  restantes.forEach((i, k) => {
    const parte = k === restantes.length - 1 ? sobra : Math.round(((100 - naCorreta) * pesos[k]) / soma);
    resultado[i] = Math.min(parte, sobra);
    sobra -= resultado[i];
  });
  return resultado;
}

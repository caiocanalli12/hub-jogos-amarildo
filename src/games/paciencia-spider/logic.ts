/* Regras puras da Paciência Spider de 1 naipe (só copas). Sem React. */

export const NUM_COLUNAS = 10;
export const TOTAL_SEQUENCIAS = 8;
export const CARTAS_POR_LOTE = 10;
/** Ás = 1 … Rei = 13. */
export const REI = 13;

export interface Carta {
  readonly id: number;
  /** 1 (A) a 13 (K). */
  readonly valor: number;
  /** true = virada para cima. */
  readonly aberta: boolean;
}

export interface EstadoSpider {
  readonly colunas: readonly (readonly Carta[])[];
  /** Lotes do estoque; distribuir usa o ÚLTIMO lote. */
  readonly estoque: readonly (readonly Carta[])[];
  /** Sequências completas retiradas, cada uma de K (0) até A (12). */
  readonly completas: readonly (readonly Carta[])[];
}

type Aleatorio = () => number;

/** Gerador simples com semente (para testes e para repetir uma partida). */
export function criarAleatorio(semente: number): Aleatorio {
  let s = semente >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function criarCartas(): Carta[] {
  return Array.from({ length: TOTAL_SEQUENCIAS * REI }, (_, i) => ({ id: i, valor: (i % REI) + 1, aberta: false }));
}

function embaralhar<T>(lista: T[], aleatorio: Aleatorio): T[] {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const abrir = (c: Carta): Carta => (c.aberta ? c : { ...c, aberta: true });

/** Distribuição inicial: 4 colunas com 6 cartas, 6 com 5; só a última aberta; 5 lotes de 10 no estoque. */
export function novaPartida(aleatorio: Aleatorio = Math.random): EstadoSpider {
  const cartas = embaralhar(criarCartas(), aleatorio);
  let k = 0;
  const colunas: Carta[][] = [];
  for (let c = 0; c < NUM_COLUNAS; c++) {
    const n = c < 4 ? 6 : 5;
    const col = cartas.slice(k, k + n);
    k += n;
    col[col.length - 1] = abrir(col[col.length - 1]);
    colunas.push(col);
  }
  const estoque: Carta[][] = [];
  while (k < cartas.length) {
    estoque.push(cartas.slice(k, k + CARTAS_POR_LOTE));
    k += CARTAS_POR_LOTE;
  }
  return { colunas, estoque, completas: [] };
}

/* ----------------------------- Movimentos ----------------------------- */

/** As cartas de `idx` até o fim da coluna formam uma sequência que pode ser levada junta? */
export function sequenciaMovel(coluna: readonly Carta[], idx: number): boolean {
  if (idx < 0 || idx >= coluna.length) return false;
  for (let i = idx; i < coluna.length; i++) {
    if (!coluna[i].aberta) return false;
    if (i > idx && coluna[i].valor !== coluna[i - 1].valor - 1) return false;
  }
  return true;
}

/** Uma carta (ou sequência começando nela) de valor `valor` pode ir para esta coluna? */
export function aceita(coluna: readonly Carta[], valor: number): boolean {
  const topo = coluna[coluna.length - 1];
  if (!topo) return true; // coluna vazia aceita qualquer carta
  return topo.aberta && topo.valor === valor + 1;
}

export function destinosValidos(s: EstadoSpider, col: number, idx: number): number[] {
  const origem = s.colunas[col];
  if (!origem || !sequenciaMovel(origem, idx)) return [];
  const valor = origem[idx].valor;
  const r: number[] = [];
  s.colunas.forEach((c, i) => {
    if (i !== col && aceita(c, valor)) r.push(i);
  });
  return r;
}

/** Melhor destino para o duplo clique: coluna que continua a sequência > coluna vazia. */
export function melhorDestino(s: EstadoSpider, col: number, idx: number): number | null {
  const destinos = destinosValidos(s, col, idx);
  const continua = destinos.find((d) => s.colunas[d].length > 0);
  if (continua !== undefined) return continua;
  // Não vale a pena levar a coluna inteira para outra coluna vazia (não muda nada).
  if (idx === 0) return null;
  return destinos.find((d) => s.colunas[d].length === 0) ?? null;
}

/** Vira a última carta da coluna se ela estiver para baixo. */
function virarTopo(coluna: readonly Carta[]): Carta[] {
  const c = [...coluna];
  if (c.length > 0) c[c.length - 1] = abrir(c[c.length - 1]);
  return c;
}

/** Move a sequência e vira a carta exposta, SEM retirar sequências completas. */
export function moverSemRetirar(s: EstadoSpider, col: number, idx: number, destino: number): EstadoSpider | null {
  if (!destinosValidos(s, col, idx).includes(destino)) return null;
  const origem = s.colunas[col];
  const levadas = origem.slice(idx);
  const colunas = s.colunas.map((c, i) => {
    if (i === col) return virarTopo(origem.slice(0, idx));
    if (i === destino) return [...c, ...levadas];
    return c;
  });
  return { ...s, colunas };
}

/** Coluna termina numa sequência K→A completa (todas abertas)? */
export function terminaEmSequenciaCompleta(coluna: readonly Carta[]): boolean {
  if (coluna.length < REI) return false;
  const inicio = coluna.length - REI;
  return coluna[inicio].valor === REI && sequenciaMovel(coluna, inicio);
}

/** Retira todas as sequências K→A completas e vira as cartas expostas. */
export function retirarCompletas(s: EstadoSpider): EstadoSpider {
  let mudou = false;
  const completas = [...s.completas];
  const colunas = s.colunas.map((c) => {
    if (!terminaEmSequenciaCompleta(c)) return c;
    mudou = true;
    completas.push(c.slice(c.length - REI));
    return virarTopo(c.slice(0, c.length - REI));
  });
  return mudou ? { ...s, colunas, completas } : s;
}

/** Uma jogada completa. `intermediario` é o estado antes de retirar sequências (para animar em duas fases). */
export interface ResultadoJogada {
  intermediario: EstadoSpider;
  final: EstadoSpider;
}

export function mover(s: EstadoSpider, col: number, idx: number, destino: number): ResultadoJogada | null {
  const intermediario = moverSemRetirar(s, col, idx, destino);
  if (!intermediario) return null;
  return { intermediario, final: retirarCompletas(intermediario) };
}

/* ----------------------------- Estoque ----------------------------- */

export type SituacaoEstoque = 'ok' | 'sem-estoque' | 'coluna-vazia';

export function podeDistribuir(s: EstadoSpider): SituacaoEstoque {
  if (s.estoque.length === 0) return 'sem-estoque';
  if (s.colunas.some((c) => c.length === 0)) return 'coluna-vazia';
  return 'ok';
}

/** Uma carta aberta do último lote para cada coluna. */
export function distribuir(s: EstadoSpider): ResultadoJogada | null {
  if (podeDistribuir(s) !== 'ok') return null;
  const lote = s.estoque[s.estoque.length - 1];
  const intermediario: EstadoSpider = {
    ...s,
    estoque: s.estoque.slice(0, -1),
    colunas: s.colunas.map((c, i) => [...c, abrir(lote[i])]),
  };
  return { intermediario, final: retirarCompletas(intermediario) };
}

/* ----------------------------- Consultas ----------------------------- */

export const venceu = (s: EstadoSpider) => s.completas.length === TOTAL_SEQUENCIAS;

/** Onde está a carta nas colunas? */
export function localizar(s: EstadoSpider, id: number): { col: number; idx: number } | null {
  for (let col = 0; col < s.colunas.length; col++) {
    const idx = s.colunas[col].findIndex((c) => c.id === id);
    if (idx >= 0) return { col, idx };
  }
  return null;
}

/** Ainda há alguma jogada útil (para dicas internas e testes)? */
export function temJogada(s: EstadoSpider): boolean {
  if (podeDistribuir(s) === 'ok') return true;
  return s.colunas.some((c, col) => c.some((_, idx) => melhorDestino(s, col, idx) !== null));
}

/* ----------------------------- Layout ----------------------------- */

/**
 * Distância vertical (topo de cada carta) numa coluna. Cartas para baixo ficam mais juntas
 * que as abertas, e tudo se comprime para a coluna caber em `alturaDisponivel`.
 */
export function deslocamentosDaColuna(coluna: readonly Carta[], alturaCarta: number, alturaDisponivel: number): number[] {
  const passoFechada = alturaCarta * 0.12;
  const minFechada = alturaCarta * 0.035;
  const passoAberta = alturaCarta * 0.27;
  const anteriores = coluna.slice(0, -1);
  const nFechadas = anteriores.filter((c) => !c.aberta).length;
  const nAbertas = anteriores.length - nFechadas;
  const espaco = Math.max(0, alturaDisponivel - alturaCarta);

  // 1º aperta as cartas para baixo (até um mínimo); só depois as abertas.
  let fechada = passoFechada;
  let aberta = passoAberta;
  if (nFechadas * fechada + nAbertas * aberta > espaco) {
    fechada = Math.max(minFechada, (espaco - nAbertas * aberta) / Math.max(1, nFechadas));
    if (nFechadas * fechada + nAbertas * aberta > espaco) {
      fechada = Math.min(fechada, minFechada);
      aberta = nAbertas > 0 ? (espaco - nFechadas * fechada) / nAbertas : aberta;
      if (aberta < 0) {
        aberta = 0;
        fechada = nFechadas > 0 ? espaco / nFechadas : 0;
      }
    }
  }

  const r: number[] = [];
  let y = 0;
  for (let i = 0; i < coluna.length; i++) {
    r.push(Math.round(y * 10) / 10);
    if (i < anteriores.length) y += anteriores[i].aberta ? aberta : fechada;
  }
  return r;
}

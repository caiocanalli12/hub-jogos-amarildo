/* Regras puras do quebra-cabeça: encaixes, formato das peças, layout e estado. */

export const COLUNAS = 5;
export const LINHAS = 4;
export const TOTAL = COLUNAS * LINHAS;
/** Distância (em px) do centro da peça ao lugar certo para ela encaixar ao soltar. */
export const LIMITE_ENCAIXE = 30;

type Aleatorio = () => number;

/* ----------------------------- Encaixes ----------------------------- */

/**
 * Sentido de cada encaixe entre vizinhas:
 * +1 = a peça da esquerda/de cima tem o "dente" e a outra a reentrância; -1 = o contrário.
 * vertical[r][c]: entre (r,c) e (r,c+1).  horizontal[r][c]: entre (r,c) e (r+1,c).
 */
export interface Encaixes {
  vertical: number[][];
  horizontal: number[][];
}

export function gerarEncaixes(aleatorio: Aleatorio = Math.random): Encaixes {
  const sorteio = () => (aleatorio() < 0.5 ? 1 : -1);
  return {
    vertical: Array.from({ length: LINHAS }, () => Array.from({ length: COLUNAS - 1 }, sorteio)),
    horizontal: Array.from({ length: LINHAS - 1 }, () => Array.from({ length: COLUNAS }, sorteio)),
  };
}

/** Lados de uma peça: +1 dente para fora, -1 reentrância, 0 borda reta. */
export interface Lados {
  topo: number;
  direita: number;
  baixo: number;
  esquerda: number;
}

export function ladosDaPeca(e: Encaixes, linha: number, coluna: number): Lados {
  return {
    topo: linha === 0 ? 0 : -e.horizontal[linha - 1][coluna],
    direita: coluna === COLUNAS - 1 ? 0 : e.vertical[linha][coluna],
    baixo: linha === LINHAS - 1 ? 0 : e.horizontal[linha][coluna],
    esquerda: coluna === 0 ? 0 : -e.vertical[linha][coluna - 1],
  };
}

export const linhaDaPeca = (indice: number) => Math.floor(indice / COLUNAS);
export const colunaDaPeca = (indice: number) => indice % COLUNAS;

/* ------------------------- Formato das peças ------------------------- */

type Ponto = [number, number];

interface Traco {
  tipo: 'L' | 'C';
  pontos: Ponto[];
}

/**
 * Um lado da peça em coordenadas (u ao longo do lado, v para fora).
 * O dente é simétrico em u = L/2, então vale igual nas duas peças vizinhas.
 */
function tracosDoLado(L: number, k: number, s: number): Traco[] {
  if (s === 0) return [{ tipo: 'L', pontos: [[L, 0]] }];
  const v = (x: number): number => x * k * s;
  return [
    { tipo: 'L', pontos: [[0.36 * L, 0]] },
    { tipo: 'C', pontos: [[0.4 * L, v(0.02)], [0.43 * L, v(0.18)], [0.41 * L, v(0.34)]] }, // pescoço
    { tipo: 'C', pontos: [[0.38 * L, v(0.5)], [0.29 * L, v(1)], [0.5 * L, v(1)]] }, // cabeça (lado esquerdo)
    { tipo: 'C', pontos: [[0.71 * L, v(1)], [0.62 * L, v(0.5)], [0.59 * L, v(0.34)]] }, // cabeça (lado direito)
    { tipo: 'C', pontos: [[0.57 * L, v(0.18)], [0.6 * L, v(0.02)], [0.64 * L, 0]] }, // volta do pescoço
    { tipo: 'L', pontos: [[L, 0]] },
  ];
}

interface Eixo {
  origem: Ponto;
  /** Direção do percurso. */
  d: Ponto;
  /** Normal apontando para fora da peça. */
  n: Ponto;
  L: number;
}

const arred = (x: number) => Math.round(x * 100) / 100;

function pontoAbsoluto(e: Eixo, u: number, v: number): Ponto {
  return [arred(e.origem[0] + e.d[0] * u + e.n[0] * v), arred(e.origem[1] + e.d[1] * u + e.n[1] * v)];
}

/** Todos os pontos (âncoras e de controle) de um lado, já na posição final. Usado no caminho e nos testes. */
export function pontosDoLado(e: Eixo, k: number, s: number): Ponto[] {
  return tracosDoLado(e.L, k, s).flatMap((t) => t.pontos.map(([u, v]) => pontoAbsoluto(e, u, v)));
}

function caminhoDoLado(e: Eixo, k: number, s: number): string {
  return tracosDoLado(e.L, k, s)
    .map((t) => t.tipo + ' ' + t.pontos.map(([u, v]) => pontoAbsoluto(e, u, v).join(' ')).join(' '))
    .join(' ');
}

/** Os quatro lados de uma peça, na ordem do percurso (topo → direita → baixo → esquerda). */
export function eixosDaPeca(x0: number, y0: number, w: number, h: number): Eixo[] {
  return [
    { origem: [x0, y0], d: [1, 0], n: [0, -1], L: w },
    { origem: [x0 + w, y0], d: [0, 1], n: [1, 0], L: h },
    { origem: [x0 + w, y0 + h], d: [-1, 0], n: [0, 1], L: w },
    { origem: [x0, y0 + h], d: [0, -1], n: [-1, 0], L: h },
  ];
}

/** Caminho SVG do contorno da peça (em coordenadas do tabuleiro). */
export function caminhoDaPeca(e: Encaixes, indice: number, w: number, h: number, k: number): string {
  const l = linhaDaPeca(indice);
  const c = colunaDaPeca(indice);
  const x0 = c * w;
  const y0 = l * h;
  const lados = ladosDaPeca(e, l, c);
  const sinais = [lados.topo, lados.direita, lados.baixo, lados.esquerda];
  const lado = eixosDaPeca(x0, y0, w, h)
    .map((eixo, i) => caminhoDoLado(eixo, k, sinais[i]))
    .join(' ');
  return `M ${x0} ${y0} ${lado} Z`;
}

/* ------------------------------ Layout ------------------------------ */

export interface Layout {
  /** Tamanho de uma casa (peça sem os dentes). A proporção do tabuleiro é 3:2. */
  w: number;
  h: number;
  /** Altura do dente. */
  k: number;
  /** Folga ao redor da casa para caber os dentes. */
  folga: number;
  caixaW: number;
  caixaH: number;
  tabW: number;
  tabH: number;
  tremor: number;
  /** Tamanho do tabuleiro. */
  tabuleiroW: number;
  tabuleiroH: number;
  /** Espaço entre o tabuleiro e as áreas de peças. */
  vao: number;
  passoX: number;
  passoY: number;
  larguraTotal: number;
  alturaTotal: number;
}

/** Altura reservada acima e abaixo do tabuleiro (rótulo do tema e mensagem). */
export const FAIXA_VERTICAL = 56;

function medidas(m: number): Layout {
  const w = 6 * m;
  const h = 5 * m;
  const k = Math.round(0.25 * Math.min(w, h));
  const folga = k + 3;
  const caixaW = w + 2 * folga;
  const caixaH = h + 2 * folga;
  const passoX = Math.round(caixaW * 0.94);
  const passoY = Math.round(caixaH * 0.74);
  const tremor = Math.round(caixaW * 0.06);
  const tabW = caixaW + passoX;
  const tabH = caixaH + 4 * passoY;
  const vao = Math.round(w * 0.25);
  const tabuleiroW = COLUNAS * w;
  const tabuleiroH = LINHAS * h;
  return {
    w,
    h,
    k,
    folga,
    caixaW,
    caixaH,
    tabW,
    tabH,
    tremor,
    tabuleiroW,
    tabuleiroH,
    vao,
    passoX,
    passoY,
    larguraTotal: tabuleiroW + 2 * (vao + tabW + 2 * tremor),
    alturaTotal: Math.max(tabH + 2 * tremor, tabuleiroH + 2 * FAIXA_VERTICAL + 20),
  };
}

/** O maior layout que cabe na área disponível (em px). */
export function calcularLayout(larguraDisponivel: number, alturaDisponivel: number): Layout {
  for (let m = 40; m > 6; m--) {
    const l = medidas(m);
    if (l.larguraTotal <= larguraDisponivel && l.alturaTotal <= alturaDisponivel) return l;
  }
  return medidas(6);
}

/** Canto superior esquerdo da caixa da peça no tabuleiro (coordenadas do tabuleiro). */
export function posicaoNoTabuleiro(l: Layout, indice: number): { x: number; y: number } {
  return { x: colunaDaPeca(indice) * l.w - l.folga, y: linhaDaPeca(indice) * l.h - l.folga };
}

/** Canto superior esquerdo da caixa da peça numa casa da bandeja (coordenadas do tabuleiro). */
export function posicaoNaBandeja(l: Layout, casa: number): { x: number; y: number } {
  const lado = casa < TOTAL / 2 ? 0 : 1;
  const local = casa % (TOTAL / 2);
  const col = local % 2;
  const lin = Math.floor(local / 2);
  const x0 = lado === 0 ? -(l.vao + l.tabW + l.tremor) : l.tabuleiroW + l.vao + l.tremor;
  const y0 = (l.tabuleiroH - l.tabH) / 2;
  // Um empurrãozinho fixo por casa, para as peças não ficarem alinhadas demais.
  const jx = (((casa * 37) % 11) - 5) / 5;
  const jy = (((casa * 53) % 13) - 6) / 6;
  return {
    x: Math.round(x0 + col * l.passoX + jx * l.tremor),
    y: Math.round(y0 + lin * l.passoY + jy * l.tremor * 0.8),
  };
}

/** Sorteia em que casa da bandeja cada peça começa (embaralha 0..TOTAL-1). */
export function sortearBandeja(aleatorio: Aleatorio = Math.random): number[] {
  const casas = Array.from({ length: TOTAL }, (_, i) => i);
  for (let i = casas.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [casas[i], casas[j]] = [casas[j], casas[i]];
  }
  return casas;
}

/* ------------------------------ Estado ------------------------------ */

/** Peças já encaixadas, na ordem em que foram encaixadas (o desfazer tira a última). */
export interface EstadoPuzzle {
  readonly encaixadas: readonly number[];
}

export const ESTADO_INICIAL: EstadoPuzzle = { encaixadas: [] };

export const estaEncaixada = (s: EstadoPuzzle, indice: number) => s.encaixadas.includes(indice);

export function encaixar(s: EstadoPuzzle, indice: number): EstadoPuzzle {
  if (indice < 0 || indice >= TOTAL || estaEncaixada(s, indice)) return s;
  return { encaixadas: [...s.encaixadas, indice] };
}

export function desencaixarUltima(s: EstadoPuzzle): { estado: EstadoPuzzle; indice: number | null } {
  if (s.encaixadas.length === 0) return { estado: s, indice: null };
  return { estado: { encaixadas: s.encaixadas.slice(0, -1) }, indice: s.encaixadas[s.encaixadas.length - 1] };
}

export const completo = (s: EstadoPuzzle) => s.encaixadas.length === TOTAL;

/** A peça solta está perto o bastante do lugar certo? (distância entre centros, em px) */
export function pertoDoLugar(centroPeca: { x: number; y: number }, centroLugar: { x: number; y: number }, limite = LIMITE_ENCAIXE): boolean {
  return Math.hypot(centroPeca.x - centroLugar.x, centroPeca.y - centroLugar.y) <= limite;
}

/** O lugar certo da peça é a casa de mesmo número. */
export const lugarCerto = (indicePeca: number, indiceCasa: number) => indicePeca === indiceCasa;

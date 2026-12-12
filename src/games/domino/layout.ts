/* =====================================================================
   Layout da "cobra" do dominó (puro, testável).

   Unidade: 1 = lado menor da peça (a peça deitada mede 2×1).
   A primeira peça fica no centro da mesa. A ponta direita cresce para a direita
   e, ao chegar na borda, dobra para BAIXO, volta para a esquerda na linha de baixo,
   e assim por diante. A ponta esquerda faz o espelho: cresce para a esquerda,
   dobra para CIMA e volta para a direita na linha de cima.
   Carroças ficam atravessadas (perpendiculares) nos trechos retos.
   As peças já colocadas nunca mudam de lugar quando entram novas peças.
   ===================================================================== */
import { ehCarroca, type Colocada } from './logic';

export interface Posicionada {
  id: string;
  /** Centro da peça, em unidades. */
  cx: number;
  cy: number;
  /** Giro horário (graus) da peça desenhada deitada como [a | b]. */
  giro: number;
  /** Número da primeira e da segunda metade (antes do giro). */
  a: number;
  b: number;
  carroca: boolean;
  /** Retângulo realmente ocupado (depois do giro). */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface PontaAberta {
  /** Centro da metade onde a próxima peça vai encaixar. */
  cx: number;
  cy: number;
  valor: number;
}

export interface Layout {
  pecas: Posicionada[];
  pontas: { esq: PontaAberta | null; dir: PontaAberta | null };
}

type Nome = 'dir' | 'baixo' | 'esq' | 'cima';
interface Vec {
  x: number;
  y: number;
}

const DIRS: Record<Nome, Vec> = { dir: { x: 1, y: 0 }, baixo: { x: 0, y: 1 }, esq: { x: -1, y: 0 }, cima: { x: 0, y: -1 } };
const GIRO: Record<Nome, number> = { dir: 0, baixo: 90, esq: 180, cima: 270 };
const MARGEM = 0.12;
const EPS = 1e-6;

interface Cursor {
  /** Centro da face aberta da última peça. */
  p: Vec;
  nome: Nome;
  /** Esta ponta dobra sempre para o mesmo lado vertical. */
  vertical: 'baixo' | 'cima';
}

const ehVertical = (n: Nome) => n === 'baixo' || n === 'cima';

interface Colocacao {
  cx: number;
  cy: number;
  w: number;
  h: number;
  giro: number;
  nome: Nome;
  cursor: Cursor;
}

function curva(cur: Cursor, nd: Nome): Colocacao {
  const d = DIRS[cur.nome];
  const v = DIRS[nd];
  const cx = cur.p.x + d.x * 0.5 + v.x * 0.5;
  const cy = cur.p.y + d.y * 0.5 + v.y * 0.5;
  const novo: Vec = { x: cur.p.x + d.x * 0.5 + v.x * 1.5, y: cur.p.y + d.y * 0.5 + v.y * 1.5 };
  return {
    cx,
    cy,
    w: ehVertical(nd) ? 1 : 2,
    h: ehVertical(nd) ? 2 : 1,
    giro: GIRO[nd],
    nome: nd,
    cursor: { ...cur, p: novo, nome: nd },
  };
}

function colocar(cur: Cursor, carroca: boolean, larg: number): Colocacao {
  if (ehVertical(cur.nome)) {
    // Depois da peça que desce/sobe, a linha volta no sentido contrário.
    return curva(cur, cur.p.x > larg / 2 ? 'esq' : 'dir');
  }
  const d = DIRS[cur.nome];
  const len = carroca ? 1 : 2;
  const fim = cur.p.x + d.x * len;
  const cabe = d.x > 0 ? fim <= larg - MARGEM - 1 : fim >= MARGEM + 1;
  if (!cabe) return curva(cur, cur.vertical);
  return {
    cx: cur.p.x + (d.x * len) / 2,
    cy: cur.p.y,
    w: carroca ? 1 : 2,
    h: carroca ? 2 : 1,
    giro: carroca ? 90 : GIRO[cur.nome],
    nome: cur.nome,
    cursor: { ...cur, p: { x: cur.p.x + d.x * len, y: cur.p.y } },
  };
}

/**
 * Posiciona toda a linha numa mesa de `larg`×`alt` unidades.
 * Devolve null se não couber (aí a tela usa peças menores).
 */
export function calcularLayout(mesa: Colocada[], larg: number, alt: number): Layout | null {
  if (mesa.length === 0) return { pecas: [], pontas: { esq: null, dir: null } };
  const idx = mesa.findIndex((c) => c.lado === 'centro');
  const centro = mesa[idx];
  const cx = larg / 2;
  const cy = alt / 2;
  const pecas: Posicionada[] = [];
  const dentro = (x0: number, y0: number, x1: number, y1: number) => x0 >= -EPS && y0 >= -EPS && x1 <= larg + EPS && y1 <= alt + EPS;

  const carroC = ehCarroca(centro.peca);
  const wC = carroC ? 1 : 2;
  const hC = carroC ? 2 : 1;
  pecas.push({
    id: centro.peca.id,
    cx,
    cy,
    giro: carroC ? 90 : 0,
    a: centro.esq,
    b: centro.dir,
    carroca: carroC,
    x0: cx - wC / 2,
    y0: cy - hC / 2,
    x1: cx + wC / 2,
    y1: cy + hC / 2,
  });

  const metade = wC / 2;
  let dir: Cursor = { p: { x: cx + metade, y: cy }, nome: 'dir', vertical: 'baixo' };
  let esq: Cursor = { p: { x: cx - metade, y: cy }, nome: 'esq', vertical: 'cima' };
  let ok = true;

  const adicionar = (c: Colocada, cursor: Cursor, entrada: number, saida: number): Cursor => {
    const carroca = ehCarroca(c.peca);
    const r = colocar(cursor, carroca, larg);
    const x0 = r.cx - r.w / 2;
    const y0 = r.cy - r.h / 2;
    const x1 = r.cx + r.w / 2;
    const y1 = r.cy + r.h / 2;
    if (!dentro(x0, y0, x1, y1)) ok = false;
    pecas.push({ id: c.peca.id, cx: r.cx, cy: r.cy, giro: r.giro, a: entrada, b: saida, carroca, x0, y0, x1, y1 });
    return r.cursor;
  };

  for (const c of mesa.slice(idx + 1)) dir = adicionar(c, dir, c.esq, c.dir);
  for (const c of mesa.slice(0, idx).reverse()) esq = adicionar(c, esq, c.dir, c.esq);
  if (!ok) return null;

  const marcar = (cur: Cursor, valor: number): PontaAberta => {
    const sim = colocar(cur, false, larg);
    const d = DIRS[sim.nome];
    return {
      cx: Math.min(larg - 0.5, Math.max(0.5, sim.cx - d.x * 0.5)),
      cy: Math.min(alt - 0.5, Math.max(0.5, sim.cy - d.y * 0.5)),
      valor,
    };
  };

  return {
    pecas,
    pontas: { esq: marcar(esq, mesa[0].esq), dir: marcar(dir, mesa[mesa.length - 1].dir) },
  };
}

/** Escolhe o maior tamanho de peça (px por unidade) em que a linha inteira cabe na mesa. */
export function melhorEscala(mesa: Colocada[], largPx: number, altPx: number, umax: number, umin = 12): { u: number; layout: Layout } {
  let u = umax;
  for (;;) {
    const layout = calcularLayout(mesa, largPx / u, altPx / u);
    if (layout) return { u, layout };
    if (u <= umin) break;
    u = Math.max(umin, u * 0.94);
  }
  // Não coube nem no menor tamanho (não deve acontecer): coloca sem verificar limites.
  return { u: umin, layout: calcularLayout(mesa, largPx / umin, altPx / umin) ?? { pecas: [], pontas: { esq: null, dir: null } } };
}

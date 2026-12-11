/* Ilustrações próprias dos cartões do hub — flat retrô, nas cores da paleta.
   Todas usam viewBox 0 0 260 170. */
import type { ReactNode } from 'react';

const ROYAL = '#2828BC';
const AZUL = '#0063C8';
const FELTRO = '#2A88B9';
const CLARO = '#C0D6FA';
const LARANJA = '#ED7933';
const CREME = '#F7F1E3';
const CARTA = '#FFFDF8';
const M = '#14164A';
const VERDE = '#1E8449';
const VERMELHO = '#C93C3C';
const OURO = '#F2B33D';
const OURO_ESC = '#C98A1E';
const PRATA = '#D5DAE3';
const PRATA_ESC = '#9CA3B4';

const T = 4; // espessura do contorno

function Quadro({ children, fundo = CLARO }: { children: ReactNode; fundo?: string }) {
  return (
    <svg viewBox="0 0 260 170" width="100%" height="100%" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      {/* raios de sol retrô ao fundo */}
      <g opacity="0.55">
        <circle cx="130" cy="92" r="74" fill={fundo} />
      </g>
      <g opacity="0.18" fill={ROYAL}>
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M130 92 L124 6 L136 6 Z" transform={`rotate(${i * 30} 130 92)`} />
        ))}
      </g>
      {children}
    </svg>
  );
}

/* --------- naipes simplificados (caixa -10..10) --------- */
const COPAS = 'M0 9 C-3 6 -10 1 -10 -4 C-10 -8 -7 -10 -4 -10 C-2 -10 -0.5 -9 0 -7 C0.5 -9 2 -10 4 -10 C7 -10 10 -8 10 -4 C10 1 3 6 0 9 Z';
const ESPADAS = 'M0 -10 C2 -6 10 -3 10 2 C10 6 6 7 3 5 C3.5 7 5 9 6 10 L-6 10 C-5 9 -3.5 7 -3 5 C-6 7 -10 6 -10 2 C-10 -3 -2 -6 0 -10 Z';
const PAUS =
  'M0 -10 C3 -10 5 -8 5 -5 C5 -4 4.5 -3 4 -2 C5 -3 6 -3 6 -3 C9 -3 10 -1 10 2 C10 4 8 6 6 6 C4 6 2 5 1 4 C1 7 3 9 5 10 L-5 10 C-3 9 -1 7 -1 4 C-2 5 -4 6 -6 6 C-8 6 -10 4 -10 2 C-10 -1 -9 -3 -6 -3 C-6 -3 -5 -3 -4 -2 C-4.5 -3 -5 -4 -5 -5 C-5 -8 -3 -10 0 -10 Z';

function Naipe({ d, x, y, s, cor }: { d: string; x: number; y: number; s: number; cor: string }) {
  return <path d={d} fill={cor} transform={`translate(${x} ${y}) scale(${s})`} />;
}

function Carta({
  x,
  y,
  rot = 0,
  valor,
  naipe,
  cor,
  w = 62,
  h = 88,
  destaque = false,
}: {
  x: number;
  y: number;
  rot?: number;
  valor: string;
  naipe: string;
  cor: string;
  w?: number;
  h?: number;
  destaque?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      {destaque && <rect x={-w / 2 - 7} y={-h / 2 - 7} width={w + 14} height={h + 14} rx="13" fill={LARANJA} stroke={M} strokeWidth={T} />}
      <rect x={-w / 2 + 3} y={-h / 2 + 5} width={w} height={h} rx="8" fill={M} opacity="0.25" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="8" fill={CARTA} stroke={M} strokeWidth={T} />
      <text x={-w / 2 + 8} y={-h / 2 + 22} fontFamily="Nunito" fontWeight="900" fontSize="20" fill={cor}>
        {valor}
      </text>
      <Naipe d={naipe} x={0} y={8} s={destaque ? 2.1 : 1.8} cor={cor} />
    </g>
  );
}

/* ------------------------- Paciência Spider ------------------------- */
export function IlustraSpider() {
  const valores = ['9', '10', 'J', 'Q', 'K'];
  return (
    <Quadro>
      {valores.map((v, i) => (
        <g key={v} transform={`rotate(${-36 + i * 18} 130 190)`}>
          <Carta x={130} y={82} valor={v} naipe={COPAS} cor={VERMELHO} />
        </g>
      ))}
      {/* aranha simpática */}
      <g transform="translate(212 40)">
        <path d="M0 0 L0 -40" stroke={M} strokeWidth="2.5" />
        <g stroke={M} strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M-6 -2 L-16 -10 L-20 -2 M-6 2 L-17 4 L-20 12 M6 -2 L16 -10 L20 -2 M6 2 L17 4 L20 12" />
        </g>
        <circle r="9" fill={M} />
        <circle cx="-3" cy="-1" r="2.2" fill={CARTA} />
        <circle cx="3" cy="-1" r="2.2" fill={CARTA} />
      </g>
    </Quadro>
  );
}

/* ------------------------------ Truco ------------------------------ */
export function IlustraTruco() {
  return (
    <Quadro fundo="#F5C9A9">
      <Carta x={72} y={96} rot={-14} valor="A" naipe={ESPADAS} cor={M} />
      <Carta x={188} y={96} rot={14} valor="7" naipe={COPAS} cor={VERMELHO} />
      {/* brilho do zap */}
      <g transform="translate(130 80)" fill={LARANJA} opacity="0.9">
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M0 0 L-5 -66 L5 -66 Z" transform={`rotate(${i * 45 + 22})`} />
        ))}
      </g>
      <Carta x={130} y={84} valor="4" naipe={PAUS} cor={M} w={70} h={98} destaque />
      {/* estrelinhas */}
      <path d="M222 26 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" fill={ROYAL} />
      <path d="M36 30 l2 5 5 .6 -3.6 3.4 .8 5 -4.2 -2.4 -4.2 2.4 .8 -5 -3.6 -3.4 5 -.6z" fill={ROYAL} />
    </Quadro>
  );
}

/* ------------------------------- Uno ------------------------------- */
function CartaUno({ x, y, rot, cor, texto }: { x: number; y: number; rot: number; cor: string; texto: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x="-30" y="-42" width="60" height="88" rx="9" fill={M} opacity="0.25" transform="translate(3 4)" />
      <rect x="-30" y="-44" width="60" height="88" rx="9" fill={cor} stroke={M} strokeWidth={T} />
      <rect x="-23" y="-37" width="46" height="74" rx="6" fill="none" stroke={CARTA} strokeWidth="2.5" opacity="0.8" />
      <circle r="17" fill={CARTA} stroke={M} strokeWidth="3" />
      <text y="8" textAnchor="middle" fontFamily="Nunito" fontWeight="900" fontSize="23" fill={cor === OURO ? M : cor}>
        {texto}
      </text>
    </g>
  );
}

export function IlustraUno() {
  return (
    <Quadro fundo="#F9E3B0">
      <CartaUno x={64} y={98} rot={-20} cor={VERMELHO} texto="7" />
      <CartaUno x={106} y={86} rot={-7} cor={AZUL} texto="+2" />
      <CartaUno x={150} y={86} rot={7} cor={VERDE} texto="3" />
      <CartaUno x={194} y={98} rot={20} cor={OURO} texto="9" />
    </Quadro>
  );
}

/* ------------------------------ Damas ------------------------------ */
export function IlustraDamas() {
  const n = 5;
  const tam = 24;
  const x0 = 130 - (n * tam) / 2;
  const y0 = 28;
  const casas = [];
  for (let l = 0; l < n; l++)
    for (let c = 0; c < n; c++)
      casas.push(<rect key={`${l}-${c}`} x={x0 + c * tam} y={y0 + l * tam} width={tam} height={tam} fill={(l + c) % 2 ? ROYAL : CREME} />);
  const peca = (c: number, l: number, cor: string, dama = false) => {
    const cx = x0 + c * tam + tam / 2;
    const cy = y0 + l * tam + tam / 2;
    return (
      <g key={`p${c}${l}`}>
        <ellipse cx={cx} cy={cy + 3} rx="10" ry="9" fill={M} />
        <circle cx={cx} cy={cy} r="10" fill={cor} stroke={M} strokeWidth="2.5" />
        <circle cx={cx} cy={cy} r="6" fill="none" stroke={M} strokeWidth="1.5" opacity="0.5" />
        {dama && <path d={`M${cx - 6} ${cy + 3} l1 -7 3 3 2 -5 2 5 3 -3 1 7z`} fill={CARTA} stroke={M} strokeWidth="1.2" />}
      </g>
    );
  };
  return (
    <Quadro>
      <rect x={x0 - 10} y={y0 - 10} width={n * tam + 20} height={n * tam + 20} rx="10" fill={LARANJA} stroke={M} strokeWidth={T} />
      <g>{casas}</g>
      <rect x={x0} y={y0} width={n * tam} height={n * tam} fill="none" stroke={M} strokeWidth="2.5" />
      {peca(0, 0, CARTA)}
      {peca(2, 0, CARTA)}
      {peca(1, 1, CARTA)}
      {peca(3, 3, LARANJA)}
      {peca(0, 4, LARANJA)}
      {peca(2, 4, LARANJA, true)}
      {peca(4, 2, CARTA, true)}
    </Quadro>
  );
}

/* ------------------------------ Dominó ------------------------------ */
const PONTOS: Record<number, [number, number][]> = {
  0: [],
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

function Pedra({ x, y, rot, a, b }: { x: number; y: number; rot: number; a: number; b: number }) {
  const meio = (v: number, cy: number) =>
    PONTOS[v].map(([px, py], i) => <circle key={i} cx={px * 10} cy={cy + py * 10} r="4.2" fill={M} />);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x="-24" y="-56" width="48" height="112" rx="9" fill={M} transform="translate(5 5)" opacity="0.3" />
      <rect x="-24" y="-56" width="48" height="112" rx="9" fill={CARTA} stroke={M} strokeWidth={T} />
      <line x1="-15" y1="0" x2="15" y2="0" stroke={M} strokeWidth="3" />
      <circle r="3" fill={LARANJA} stroke={M} strokeWidth="1.5" />
      {meio(a, -28)}
      {meio(b, 28)}
    </g>
  );
}

export function IlustraDomino() {
  return (
    <Quadro>
      <rect x="30" y="146" width="200" height="10" rx="5" fill={M} opacity="0.2" />
      <Pedra x={74} y={88} rot={-4} a={6} b={3} />
      <Pedra x={130} y={84} rot={0} a={5} b={5} />
      <Pedra x={190} y={94} rot={16} a={2} b={4} />
    </Quadro>
  );
}

/* ------------------------------ Forca ------------------------------ */
function Letra({ x, y, l }: { x: number; y: number; l: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-13" y="-16" width="26" height="30" rx="5" fill={l ? CARTA : CLARO} stroke={M} strokeWidth="3" />
      {l && (
        <text y="8" textAnchor="middle" fontFamily="Nunito" fontWeight="900" fontSize="20" fill={ROYAL}>
          {l}
        </text>
      )}
      {!l && <line x1="-6" y1="8" x2="6" y2="8" stroke={M} strokeWidth="2.5" strokeLinecap="round" />}
    </g>
  );
}

export function IlustraForca() {
  return (
    <Quadro>
      {/* forca */}
      <g stroke={M} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M40 132 L110 132 M66 132 L66 22 L140 22 M66 48 L92 22" />
      </g>
      <path d="M140 22 L140 42" stroke={OURO_ESC} strokeWidth="4" strokeLinecap="round" />
      <circle cx="140" cy="52" r="11" fill="none" stroke={OURO_ESC} strokeWidth="4" />
      {/* palavra */}
      <Letra x={150} y={128} l="C" />
      <Letra x={180} y={128} l="A" />
      <Letra x={210} y={128} l="" />
      <Letra x={240} y={128} l="A" />
      {/* balão de letra */}
      <g transform="translate(200 62)">
        <circle r="18" fill={LARANJA} stroke={M} strokeWidth="3.5" />
        <text y="8" textAnchor="middle" fontFamily="Nunito" fontWeight="900" fontSize="22" fill={M}>
          A
        </text>
      </g>
    </Quadro>
  );
}

/* --------------------------- Caça-palavras --------------------------- */
export function IlustraCacaPalavras() {
  const linhas = ['GATOLP', 'RXCASA', 'MESAUB', 'TIOLUA'];
  const tam = 22;
  const x0 = 46;
  const y0 = 30;
  return (
    <Quadro>
      <rect x={x0 - 10} y={y0 - 10} width={linhas[0].length * tam + 20} height={linhas.length * tam + 20} rx="10" fill={CARTA} stroke={M} strokeWidth={T} />
      {/* palavra encontrada: CASA */}
      <rect x={x0 + 2 * tam + 1} y={y0 + tam + 2} width={4 * tam - 2} height={tam - 4} rx="9" fill={LARANJA} opacity="0.85" />
      {/* palavra encontrada: GATO */}
      <rect x={x0 + 1} y={y0 + 2} width={4 * tam - 2} height={tam - 4} rx="9" fill={CLARO} stroke={AZUL} strokeWidth="2" />
      {linhas.map((linha, l) =>
        linha.split('').map((ch, c) => (
          <text key={`${l}-${c}`} x={x0 + c * tam + tam / 2} y={y0 + l * tam + 16} textAnchor="middle" fontFamily="Nunito" fontWeight="900" fontSize="16" fill={M}>
            {ch}
          </text>
        )),
      )}
      {/* lupa */}
      <g transform="translate(196 104) rotate(-20)">
        <rect x="-6" y="26" width="12" height="40" rx="6" fill={LARANJA} stroke={M} strokeWidth={T} />
        <circle r="30" fill={CLARO} fillOpacity="0.55" stroke={M} strokeWidth="7" />
        <circle r="30" fill="none" stroke={ROYAL} strokeWidth="3" />
        <path d="M-16 -10 A18 18 0 0 1 -4 -20" stroke={CARTA} strokeWidth="5" fill="none" strokeLinecap="round" />
      </g>
    </Quadro>
  );
}

/* --------------------------- Quebra-cabeça --------------------------- */
/** Contorno de uma peça. Lados: 1 = encaixe para fora, -1 = para dentro, 0 = reto. Ordem: cima, direita, baixo, esquerda. */
function pecaPath(x: number, y: number, s: number, [c, d, b, e]: [number, number, number, number]) {
  const r = s * 0.2;
  const arco = (lado: number, dx: number, dy: number) => `a${r} ${r} 0 1 ${lado > 0 ? 1 : 0} ${dx} ${dy}`;
  const lado = (v: number, dx: number, dy: number) => {
    if (v === 0) return `l${dx} ${dy}`;
    const ux = dx / 3;
    const uy = dy / 3;
    return `l${ux} ${uy} ${arco(v, ux, uy)} l${ux} ${uy}`;
  };
  return `M${x} ${y} ${lado(c, s, 0)} ${lado(d, 0, s)} ${lado(b, -s, 0)} ${lado(e, 0, -s)} Z`;
}

export function IlustraQuebraCabeca() {
  const s = 54;
  return (
    <Quadro>
      <path d={pecaPath(64, 34, s, [0, 1, -1, 0])} fill={AZUL} stroke={M} strokeWidth={T} strokeLinejoin="round" />
      <path d={pecaPath(64 + s, 34, s, [0, 0, 1, -1])} fill={FELTRO} stroke={M} strokeWidth={T} strokeLinejoin="round" />
      <path d={pecaPath(64, 34 + s, s, [1, -1, 0, 0])} fill={ROYAL} stroke={M} strokeWidth={T} strokeLinejoin="round" />
      {/* sol e montanha dentro das peças */}
      <circle cx="146" cy="58" r="9" fill={OURO} />
      <path d="M72 140 L96 112 L112 128 L124 116 L118 140 Z" fill={CLARO} opacity="0.7" />
      {/* peça chegando para encaixar */}
      <g transform="translate(30 -18) rotate(14 145 115)">
        <path d={pecaPath(64 + s, 34 + s, s, [-1, 0, 0, 1])} fill={M} opacity="0.25" transform="translate(4 6)" />
        <path d={pecaPath(64 + s, 34 + s, s, [-1, 0, 0, 1])} fill={LARANJA} stroke={M} strokeWidth={T} strokeLinejoin="round" />
      </g>
      {/* lugar vazio */}
      <path d={pecaPath(64 + s, 34 + s, s, [-1, 0, 0, 1])} fill="none" stroke={M} strokeWidth="2.5" strokeDasharray="6 5" opacity="0.6" />
    </Quadro>
  );
}

/* --------------------------- Show do Milhão --------------------------- */
function Barra({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 26 L10 0 L60 0 L70 26 Z" fill={OURO} stroke={M} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M12 4 L58 4 L61 12 L9 12 Z" fill="#FFE29A" opacity="0.8" />
      <path d="M58 0 L70 26" stroke={OURO_ESC} strokeWidth="3" />
    </g>
  );
}

export function IlustraShowDoMilhao() {
  return (
    <Quadro fundo="#F9E3B0">
      <Barra x={25} y={96} />
      <Barra x={95} y={96} />
      <Barra x={165} y={96} />
      <Barra x={60} y={70} />
      <Barra x={130} y={70} />
      <Barra x={95} y={44} />
      {/* faixa 1.000.000 */}
      <g transform="translate(130 140)">
        <path d="M-104 -16 L104 -16 L94 0 L104 16 L-104 16 L-94 0 Z" fill={ROYAL} stroke={M} strokeWidth={T} strokeLinejoin="round" />
        <text y="9" textAnchor="middle" fontFamily="Alfa Slab One" fontSize="25" fill={CREME} letterSpacing="1">
          1.000.000
        </text>
      </g>
      {/* brilhos */}
      <path d="M44 40 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill={LARANJA} />
      <path d="M222 50 l2.4 6 6 2.4 -6 2.4 -2.4 6 -2.4 -6 -6 -2.4 6 -2.4z" fill={LARANJA} />
    </Quadro>
  );
}

/* --------------------------- Topa ou Não Topa --------------------------- */
export function IlustraTopaOuNaoTopa() {
  return (
    <Quadro>
      {/* alça */}
      <path d="M106 40 L106 26 Q106 18 114 18 L146 18 Q154 18 154 26 L154 40" fill="none" stroke={M} strokeWidth="11" strokeLinecap="round" />
      <path d="M106 40 L106 26 Q106 18 114 18 L146 18 Q154 18 154 26 L154 40" fill="none" stroke={PRATA_ESC} strokeWidth="5" strokeLinecap="round" />
      {/* sombra */}
      <rect x="52" y="44" width="160" height="106" rx="14" fill={M} opacity="0.25" transform="translate(5 6)" />
      {/* corpo */}
      <rect x="50" y="40" width="160" height="106" rx="14" fill={PRATA} stroke={M} strokeWidth={T} />
      <path d="M56 48 L204 48" stroke="#FFFFFF" strokeWidth="5" opacity="0.7" strokeLinecap="round" />
      <path d="M50 74 L210 74" stroke={PRATA_ESC} strokeWidth="3" />
      {/* frisos */}
      <g stroke={PRATA_ESC} strokeWidth="2.5" opacity="0.8">
        <line x1="66" y1="86" x2="66" y2="136" />
        <line x1="194" y1="86" x2="194" y2="136" />
      </g>
      {/* fechos */}
      <rect x="76" y="66" width="20" height="16" rx="3" fill={OURO} stroke={M} strokeWidth="3" />
      <rect x="164" y="66" width="20" height="16" rx="3" fill={OURO} stroke={M} strokeWidth="3" />
      {/* etiqueta com número */}
      <circle cx="130" cy="110" r="27" fill={LARANJA} stroke={M} strokeWidth={T} />
      <circle cx="130" cy="110" r="20" fill="none" stroke={M} strokeWidth="1.5" opacity="0.5" />
      <text x="130" y="120" textAnchor="middle" fontFamily="Alfa Slab One" fontSize="28" fill={M}>
        13
      </text>
    </Quadro>
  );
}

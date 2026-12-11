/* Desenhos SVG das cartas francesas — todos feitos à mão para o projeto.
   Sistema de coordenadas da carta: viewBox 0 0 250 350. */

export type Naipe = 'copas' | 'ouros' | 'espadas' | 'paus';
export type Valor = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export const NAIPES: Naipe[] = ['copas', 'ouros', 'paus', 'espadas'];
export const VALORES: Valor[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const NOME_NAIPE: Record<Naipe, string> = {
  copas: 'copas',
  ouros: 'ouros',
  espadas: 'espadas',
  paus: 'paus',
};

export const NOME_VALOR: Record<Valor, string> = {
  A: 'Ás',
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
  '6': '6',
  '7': '7',
  '8': '8',
  '9': '9',
  '10': '10',
  J: 'Valete',
  Q: 'Dama',
  K: 'Rei',
};

export const ehVermelho = (n: Naipe) => n === 'copas' || n === 'ouros';
export const corDoNaipe = (n: Naipe) => (ehVermelho(n) ? '#C93C3C' : '#14164A');

/* Formas dos naipes desenhadas numa caixa de -50..50, centrada em 0,0. */
const FORMA: Record<Naipe, string> = {
  copas:
    'M0 44 C-14 30 -46 8 -46 -16 C-46 -34 -32 -46 -18 -46 C-8 -46 -2 -40 0 -32 C2 -40 8 -46 18 -46 C32 -46 46 -34 46 -16 C46 8 14 30 0 44 Z',
  ouros: 'M0 -48 C10 -30 22 -14 36 0 C22 14 10 30 0 48 C-10 30 -22 14 -36 0 C-22 -14 -10 -30 0 -48 Z',
  espadas:
    'M0 -48 C10 -32 46 -14 44 10 C43 26 28 34 12 26 C8 24 5 22 4 20 C6 32 12 42 20 48 L-20 48 C-12 42 -6 32 -4 20 C-5 22 -8 24 -12 26 C-28 34 -43 26 -44 10 C-46 -14 -10 -32 0 -48 Z',
  paus:
    'M0 -46 C12 -46 21 -37 21 -25 C21 -18 18 -13 14 -9 C18 -12 22 -13 26 -13 C38 -13 46 -4 46 8 C46 20 37 29 26 29 C17 29 9 24 5 17 C6 31 12 41 20 48 L-20 48 C-12 41 -6 31 -5 17 C-9 24 -17 29 -26 29 C-37 29 -46 20 -46 8 C-46 -4 -38 -13 -26 -13 C-22 -13 -18 -12 -14 -9 C-18 -13 -21 -18 -21 -25 C-21 -37 -12 -46 0 -46 Z',
};

interface SimboloProps {
  naipe: Naipe;
  x: number;
  y: number;
  /** Largura aproximada em unidades do viewBox. */
  tamanho: number;
  invertido?: boolean;
  cor?: string;
}

/** Símbolo do naipe posicionado no SVG. */
export function SimboloNaipe({ naipe, x, y, tamanho, invertido, cor }: SimboloProps) {
  const s = tamanho / 100;
  return (
    <path
      d={FORMA[naipe]}
      fill={cor ?? corDoNaipe(naipe)}
      transform={`translate(${x} ${y}) scale(${s})${invertido ? ' rotate(180)' : ''}`}
    />
  );
}

/** Ícone de naipe solto (para usar fora das cartas). */
export function IconeNaipe({ naipe, tamanho = 24, cor }: { naipe: Naipe; tamanho?: number; cor?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" width={tamanho} height={tamanho} aria-hidden="true">
      <path d={FORMA[naipe]} fill={cor ?? corDoNaipe(naipe)} />
    </svg>
  );
}

/* ---------------- Disposição dos símbolos (A a 10) ---------------- */
const X = [80, 125, 170];
const TOPO = 72;
const BASE = 278;
const MEIO = 175;
const L1 = 141; // linhas internas para 9 e 10
const L2 = 209;

type Pip = [number, number];

const PIPS: Partial<Record<Valor, Pip[]>> = {
  '2': [[X[1], TOPO], [X[1], BASE]],
  '3': [[X[1], TOPO], [X[1], MEIO], [X[1], BASE]],
  '4': [[X[0], TOPO], [X[2], TOPO], [X[0], BASE], [X[2], BASE]],
  '5': [[X[0], TOPO], [X[2], TOPO], [X[1], MEIO], [X[0], BASE], [X[2], BASE]],
  '6': [[X[0], TOPO], [X[2], TOPO], [X[0], MEIO], [X[2], MEIO], [X[0], BASE], [X[2], BASE]],
  '7': [[X[0], TOPO], [X[2], TOPO], [X[1], 123], [X[0], MEIO], [X[2], MEIO], [X[0], BASE], [X[2], BASE]],
  '8': [[X[0], TOPO], [X[2], TOPO], [X[1], 123], [X[0], MEIO], [X[2], MEIO], [X[1], 227], [X[0], BASE], [X[2], BASE]],
  '9': [[X[0], TOPO], [X[2], TOPO], [X[0], L1], [X[2], L1], [X[1], MEIO], [X[0], L2], [X[2], L2], [X[0], BASE], [X[2], BASE]],
  '10': [[X[0], TOPO], [X[2], TOPO], [X[1], 106], [X[0], L1], [X[2], L1], [X[0], L2], [X[2], L2], [X[1], 244], [X[0], BASE], [X[2], BASE]],
};

/** Miolo da carta: símbolos (A–10) ou figura (J/Q/K). */
export function MioloCarta({ valor, naipe }: { valor: Valor; naipe: Naipe }) {
  if (valor === 'J' || valor === 'Q' || valor === 'K') return <Figura valor={valor} naipe={naipe} />;
  if (valor === 'A') return <As naipe={naipe} />;
  const tamanho = valor === '10' || valor === '9' ? 40 : 46;
  return (
    <g>
      {PIPS[valor]!.map(([x, y], i) => (
        <SimboloNaipe key={i} naipe={naipe} x={x} y={y} tamanho={tamanho} invertido={y > MEIO + 1} />
      ))}
    </g>
  );
}

function As({ naipe }: { naipe: Naipe }) {
  const cor = corDoNaipe(naipe);
  return (
    <g>
      <circle cx="125" cy="175" r="68" fill="none" stroke={cor} strokeOpacity="0.18" strokeWidth="3" />
      <circle cx="125" cy="175" r="78" fill="none" stroke={cor} strokeOpacity="0.12" strokeWidth="2" strokeDasharray="4 6" />
      <SimboloNaipe naipe={naipe} x={125} y={175} tamanho={100} />
    </g>
  );
}

/* ---------------- Índices dos cantos ---------------- */
export function Indice({ valor, naipe, invertido }: { valor: Valor; naipe: Naipe; invertido?: boolean }) {
  const cor = corDoNaipe(naipe);
  const dez = valor === '10';
  return (
    <g transform={invertido ? 'rotate(180 125 175)' : undefined}>
      <text
        x="32"
        y="60"
        textAnchor="middle"
        fill={cor}
        fontFamily="Nunito, system-ui, sans-serif"
        fontWeight="900"
        fontSize={dez ? 46 : 58}
        letterSpacing={dez ? -4 : 0}
      >
        {valor}
      </text>
      <SimboloNaipe naipe={naipe} x={32} y={88} tamanho={32} />
    </g>
  );
}

/* ---------------- Figuras (Valete, Dama, Rei) ---------------- */
const PELE = '#F2C9A0';
const PELE_SOMBRA = '#DFA97C';
const MARINHO = '#14164A';
const LARANJA = '#ED7933';
const CREME = '#FFFDF8';
const AZUL_CLARO = '#C0D6FA';
const ROYAL = '#2828BC';

function Figura({ valor, naipe }: { valor: 'J' | 'Q' | 'K'; naipe: Naipe }) {
  const corRoupa = ehVermelho(naipe) ? '#C93C3C' : ROYAL;
  const corRoupaEscura = ehVermelho(naipe) ? '#8F2626' : '#1C1C8A';
  return (
    <g>
      {/* Moldura */}
      <rect x="60" y="34" width="130" height="282" rx="10" fill={AZUL_CLARO} stroke={MARINHO} strokeWidth="3" />
      <rect x="66" y="40" width="118" height="270" rx="7" fill="none" stroke={MARINHO} strokeOpacity="0.35" strokeWidth="1.5" />
      {/* Raios de fundo, bem suaves */}
      <g opacity="0.22" stroke={ROYAL} strokeWidth="2">
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1="125" y1="150" x2={70 + i * 13.75} y2="44" />
        ))}
      </g>

      {/* Corpo / manto */}
      <path d="M72 312 C72 258 92 232 125 228 C158 232 178 258 178 312 Z" fill={corRoupa} stroke={MARINHO} strokeWidth="3" strokeLinejoin="round" />
      {/* Faixas do manto */}
      <path d="M125 230 L125 312" stroke={LARANJA} strokeWidth="9" />
      <path d="M125 230 L125 312" stroke={MARINHO} strokeWidth="1.5" strokeDasharray="0 0" opacity="0.4" />
      <path d="M86 270 C100 262 112 262 125 266 C138 262 150 262 164 270" fill="none" stroke={corRoupaEscura} strokeWidth="3" opacity="0.7" />
      {/* Gola */}
      <path d="M100 236 L125 258 L150 236 L142 226 L125 236 L108 226 Z" fill={CREME} stroke={MARINHO} strokeWidth="2.5" strokeLinejoin="round" />
      {/* Medalhão com o naipe no peito */}
      <circle cx="125" cy="284" r="17" fill={CREME} stroke={MARINHO} strokeWidth="2.5" />
      <SimboloNaipe naipe={naipe} x={125} y={284} tamanho={20} />

      {/* Pescoço */}
      <rect x="116" y="200" width="18" height="30" fill={PELE_SOMBRA} />

      {valor === 'Q' && <CabeloDama />}
      {/* Rosto */}
      <ellipse cx="125" cy="168" rx="30" ry="35" fill={PELE} stroke={MARINHO} strokeWidth="3" />
      <Rosto />
      {valor === 'K' && <Rei />}
      {valor === 'Q' && <Tiara />}
      {valor === 'J' && <Valete corRoupa={corRoupa} />}
    </g>
  );
}

function Rosto() {
  return (
    <g>
      <ellipse cx="114" cy="166" rx="3.2" ry="4" fill={MARINHO} />
      <ellipse cx="136" cy="166" rx="3.2" ry="4" fill={MARINHO} />
      <path d="M108 156 q6 -4 12 0 M130 156 q6 -4 12 0" stroke={MARINHO} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M125 170 q-3 9 2 11" stroke={PELE_SOMBRA} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="108" cy="181" r="5" fill="#E9967A" opacity="0.55" />
      <circle cx="142" cy="181" r="5" fill="#E9967A" opacity="0.55" />
    </g>
  );
}

function Rei() {
  return (
    <g>
      {/* Barba */}
      <path d="M96 172 C96 200 110 214 125 214 C140 214 154 200 154 172 C148 186 140 190 125 190 C110 190 102 186 96 172 Z" fill="#8A8FA8" stroke={MARINHO} strokeWidth="3" strokeLinejoin="round" />
      {/* Bigode e boca */}
      <path d="M110 190 C116 184 122 186 125 189 C128 186 134 184 140 190 C134 192 128 192 125 191 C122 192 116 192 110 190 Z" fill="#6C7190" stroke={MARINHO} strokeWidth="1.8" />
      {/* Coroa */}
      <path d="M94 140 L96 104 L110 122 L125 98 L140 122 L154 104 L156 140 Z" fill={LARANJA} stroke={MARINHO} strokeWidth="3" strokeLinejoin="round" />
      <rect x="93" y="134" width="64" height="12" rx="3" fill={LARANJA} stroke={MARINHO} strokeWidth="3" />
      <circle cx="96" cy="104" r="4.5" fill={CREME} stroke={MARINHO} strokeWidth="2" />
      <circle cx="125" cy="98" r="5" fill={CREME} stroke={MARINHO} strokeWidth="2" />
      <circle cx="154" cy="104" r="4.5" fill={CREME} stroke={MARINHO} strokeWidth="2" />
      <circle cx="125" cy="140" r="3.6" fill={ROYAL} />
      <circle cx="108" cy="140" r="3" fill="#C93C3C" />
      <circle cx="142" cy="140" r="3" fill="#C93C3C" />
    </g>
  );
}

function CabeloDama() {
  return (
    <path
      d="M90 170 C86 130 104 122 125 122 C146 122 164 130 160 170 C162 196 168 212 160 226 C150 220 152 200 150 186 L100 186 C98 200 100 220 90 226 C82 212 88 196 90 170 Z"
      fill="#7A4A2A"
      stroke={MARINHO}
      strokeWidth="3"
      strokeLinejoin="round"
    />
  );
}

function Tiara() {
  return (
    <g>
      {/* Franja */}
      <path d="M96 160 C98 138 112 132 125 132 C138 132 152 138 154 160 C144 146 134 144 125 150 C116 144 106 146 96 160 Z" fill="#7A4A2A" stroke={MARINHO} strokeWidth="2.5" strokeLinejoin="round" />
      {/* Tiara */}
      <path d="M100 136 C110 120 140 120 150 136 L142 132 L134 118 L125 128 L116 118 L108 132 Z" fill={LARANJA} stroke={MARINHO} strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="125" cy="118" r="5" fill={CREME} stroke={MARINHO} strokeWidth="2" />
      {/* Boca */}
      <path d="M117 191 q8 6 16 0" stroke="#C93C3C" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* Brincos */}
      <circle cx="95" cy="186" r="4" fill={LARANJA} stroke={MARINHO} strokeWidth="1.8" />
      <circle cx="155" cy="186" r="4" fill={LARANJA} stroke={MARINHO} strokeWidth="1.8" />
    </g>
  );
}

function Valete({ corRoupa }: { corRoupa: string }) {
  return (
    <g>
      {/* Cabelo curto nas laterais */}
      <path d="M95 160 C94 146 98 140 104 138 L104 172 C99 170 96 166 95 160 Z M155 160 C156 146 152 140 146 138 L146 172 C151 170 154 166 155 160 Z" fill="#5A3A22" stroke={MARINHO} strokeWidth="2.2" />
      {/* Boina */}
      <path d="M90 146 C88 120 108 108 128 110 C150 112 166 126 160 146 Z" fill={corRoupa} stroke={MARINHO} strokeWidth="3" strokeLinejoin="round" />
      <rect x="90" y="140" width="72" height="11" rx="4" fill={LARANJA} stroke={MARINHO} strokeWidth="2.6" />
      {/* Pena */}
      <path d="M150 128 C166 112 176 92 172 74 C162 92 150 104 142 126 Z" fill={CREME} stroke={MARINHO} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M146 126 C156 108 164 94 170 80" stroke={MARINHO} strokeWidth="1.5" fill="none" />
      {/* Sorriso */}
      <path d="M115 190 q10 8 20 0" stroke={MARINHO} strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </g>
  );
}

/* ---------------- Verso ---------------- */
/** Verso azul-royal com padrão geométrico retrô em azul-claro. `id` precisa ser único na página. */
export function VersoCarta({ id }: { id: string }) {
  const pid = `verso-${id}`;
  return (
    <g>
      <defs>
        <pattern id={pid} width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="translate(125 175)">
          <rect width="28" height="28" fill={ROYAL} />
          <path d="M14 0 L28 14 L14 28 L0 14 Z" fill="none" stroke={AZUL_CLARO} strokeWidth="2" />
          <circle cx="14" cy="14" r="3" fill={AZUL_CLARO} />
          <circle cx="0" cy="0" r="2" fill={LARANJA} />
          <circle cx="28" cy="0" r="2" fill={LARANJA} />
          <circle cx="0" cy="28" r="2" fill={LARANJA} />
          <circle cx="28" cy="28" r="2" fill={LARANJA} />
        </pattern>
      </defs>
      <rect x="0" y="0" width="250" height="350" fill={ROYAL} />
      <rect x="16" y="16" width="218" height="318" rx="12" fill={`url(#${pid})`} stroke={AZUL_CLARO} strokeWidth="4" />
      <rect x="24" y="24" width="202" height="302" rx="8" fill="none" stroke={AZUL_CLARO} strokeOpacity="0.6" strokeWidth="2" />
      {/* Medalhão central */}
      <circle cx="125" cy="175" r="46" fill={ROYAL} stroke={AZUL_CLARO} strokeWidth="4" />
      <circle cx="125" cy="175" r="36" fill="none" stroke={LARANJA} strokeWidth="3" />
      <path
        d="M125 145 L132 166 L154 166 L136 179 L143 200 L125 187 L107 200 L114 179 L96 166 L118 166 Z"
        fill={AZUL_CLARO}
        stroke={MARINHO}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </g>
  );
}

import { forwardRef, useEffect, useId, type CSSProperties, type HTMLAttributes } from 'react';
import { motion, useAnimate, useReducedMotion } from 'motion/react';
import type { Carta, Cor } from './logic';
import styles from './Uno.module.css';

/* Cartas de Uno com design ORIGINAL do hub: cor chapada, símbolo enorme num círculo branco,
   índices nos cantos e verso escuro com "UNO". */

export const COR_HEX: Record<Cor, string> = {
  vermelho: '#D64545',
  amarelo: '#F2C14E',
  verde: '#3BA55D',
  azul: '#0063C8',
};

const MARINHO = '#14164A';
const CREME = '#FFFDF8';

const NOME_TIPO = {
  numero: '',
  pular: 'Pular',
  inverter: 'Inverter',
  mais2: '+2',
  coringa: 'Coringa',
  mais4: 'Coringa +4',
} as const;

export function nomeDaCarta(c: Carta): string {
  const cor = c.cor ? ` ${c.cor}` : '';
  if (c.tipo === 'numero') return `${c.numero}${cor}`;
  return `${NOME_TIPO[c.tipo]}${cor}`;
}

/* ----------------------------- Ícones ----------------------------- */

/** Pular: círculo cortado. Desenhado centrado em (0,0), raio ~1. */
function IconePular({ cor, escala }: { cor: string; escala: number }) {
  return (
    <g transform={`scale(${escala})`}>
      <circle r="0.78" fill="none" stroke={MARINHO} strokeWidth="0.42" />
      <circle r="0.78" fill="none" stroke={cor} strokeWidth="0.24" />
      <line x1="-0.55" y1="0.55" x2="0.55" y2="-0.55" stroke={MARINHO} strokeWidth="0.42" strokeLinecap="round" />
      <line x1="-0.55" y1="0.55" x2="0.55" y2="-0.55" stroke={cor} strokeWidth="0.24" strokeLinecap="round" />
    </g>
  );
}

/** Inverter: duas setas em sentidos opostos. */
function IconeInverter({ cor, escala }: { cor: string; escala: number }) {
  const seta = 'M -0.85 -0.28 L 0.35 -0.28 L 0.35 -0.62 L 0.92 -0.05 L 0.35 0.5 L 0.35 0.16 L -0.85 0.16 Z';
  return (
    <g transform={`scale(${escala})`} strokeLinejoin="round">
      <path d={seta} transform="translate(0 -0.32)" fill={cor} stroke={MARINHO} strokeWidth="0.1" />
      <path d={seta} transform="translate(0 0.32) rotate(180)" fill={cor} stroke={MARINHO} strokeWidth="0.1" />
    </g>
  );
}

/** Quatro cores num círculo (coringas). */
function CirculoCores({ r }: { r: number }) {
  const q = (a0: number, a1: number) => {
    const p = (a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
    return `M 0 0 L ${p(a0)} A ${r} ${r} 0 0 1 ${p(a1)} Z`;
  };
  const cores = [COR_HEX.vermelho, COR_HEX.azul, COR_HEX.amarelo, COR_HEX.verde];
  return (
    <g>
      {cores.map((c, i) => (
        <path key={c} d={q((i * Math.PI) / 2 - Math.PI, ((i + 1) * Math.PI) / 2 - Math.PI)} fill={c} />
      ))}
      <circle r={r} fill="none" stroke={MARINHO} strokeWidth="5" />
    </g>
  );
}

function Texto({ texto, tamanho, cor, y = 0, contorno }: { texto: string; tamanho: number; cor: string; y?: number; contorno: number }) {
  return (
    <text
      x="0"
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      fontFamily="'Alfa Slab One', Georgia, serif"
      fontSize={tamanho}
      fill={cor}
      stroke={MARINHO}
      strokeWidth={contorno}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {texto}
    </text>
  );
}

/** O símbolo da carta, centrado em (0,0). `grande` = miolo; senão = índice do canto. */
function Simbolo({ carta, grande }: { carta: Carta; grande: boolean }) {
  const cor = carta.cor ? COR_HEX[carta.cor] : CREME;
  const corTexto = grande ? cor : CREME;
  switch (carta.tipo) {
    case 'numero':
      return <Texto texto={String(carta.numero)} tamanho={grande ? 128 : 44} cor={corTexto} contorno={grande ? 9 : 6} y={grande ? 4 : 2} />;
    case 'mais2':
      return <Texto texto="+2" tamanho={grande ? 92 : 34} cor={corTexto} contorno={grande ? 8 : 5} y={grande ? 4 : 2} />;
    case 'pular':
      return <IconePular cor={grande ? cor : CREME} escala={grande ? 62 : 20} />;
    case 'inverter':
      return <IconeInverter cor={grande ? cor : CREME} escala={grande ? 64 : 21} />;
    case 'coringa':
      return grande ? <CirculoCores r={66} /> : <CirculoCores r={17} />;
    case 'mais4':
      return grande ? (
        <g>
          <CirculoCores r={66} />
          <Texto texto="+4" tamanho={78} cor={CREME} contorno={9} y={4} />
        </g>
      ) : (
        <Texto texto="+4" tamanho={34} cor={CREME} contorno={5} y={2} />
      );
  }
}

function Frente({ carta }: { carta: Carta }) {
  const fundo = carta.cor ? COR_HEX[carta.cor] : MARINHO;
  return (
    <svg viewBox="0 0 250 350" className={styles.svg} aria-hidden="true">
      <rect width="250" height="350" fill={fundo} />
      <rect x="12" y="12" width="226" height="326" rx="16" fill="none" stroke={CREME} strokeWidth="5" opacity="0.9" />
      {/* Círculo branco central (nada de oval inclinado). */}
      <circle cx="125" cy="175" r="92" fill={CREME} stroke={MARINHO} strokeWidth="6" />
      <g transform="translate(125 175)">
        <Simbolo carta={carta} grande />
      </g>
      <g transform="translate(46 50)">
        <Simbolo carta={carta} grande={false} />
      </g>
      <g transform="translate(204 300) rotate(180)">
        <Simbolo carta={carta} grande={false} />
      </g>
    </svg>
  );
}

function Verso({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 250 350" className={styles.svg} aria-hidden="true">
      <defs>
        <pattern id={`listras-${id}`} width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="22" height="22" fill={MARINHO} />
          <rect width="7" height="22" fill="#232673" />
        </pattern>
      </defs>
      <rect width="250" height="350" fill={`url(#listras-${id})`} />
      <rect x="12" y="12" width="226" height="326" rx="16" fill="none" stroke="#ED7933" strokeWidth="5" />
      <rect x="22" y="128" width="206" height="94" rx="47" fill={MARINHO} stroke={CREME} strokeWidth="5" />
      <g transform="translate(125 178)">
        <Texto texto="UNO" tamanho={64} cor="#ED7933" contorno={7} />
      </g>
    </svg>
  );
}

export interface UnoCardProps extends HTMLAttributes<HTMLDivElement> {
  /** null = carta de costas. */
  carta: Carta | null;
  /** Altura em CSS (ex.: '24vh' ou 'clamp(...)'). */
  altura?: string;
  selecionada?: boolean;
  /** Serve agora: brilho e levemente elevada. */
  jogavel?: boolean;
  /** Não serve agora: um pouco apagada. */
  apagada?: boolean;
  balancar?: number;
}

export const UnoCard = forwardRef<HTMLDivElement, UnoCardProps>(function UnoCard(
  { carta, altura, selecionada = false, jogavel = false, apagada = false, balancar = 0, className, style, ...resto },
  ref,
) {
  const id = useId().replace(/:/g, '');
  const reduzir = useReducedMotion();
  const [escopo, animar] = useAnimate<HTMLDivElement>();
  useEffect(() => {
    if (!balancar || reduzir || !escopo.current) return;
    animar(escopo.current, { x: [0, -8, 8, -5, 5, 0] }, { duration: 0.4 });
  }, [balancar, reduzir, animar, escopo]);

  const classes = [styles.carta, selecionada ? styles.cartaSelecionada : '', jogavel ? styles.cartaJogavel : '', apagada ? styles.cartaApagada : '', className ?? '']
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={ref}
      className={classes}
      style={{ ...(altura ? { ['--altura-uno' as string]: altura } : {}), ...(style as CSSProperties) } as CSSProperties}
      role="img"
      aria-label={carta ? nomeDaCarta(carta) : 'Carta de costas'}
      {...resto}
    >
      <motion.div
        ref={escopo}
        className={styles.cartaCorpo}
        initial={false}
        animate={{ y: selecionada ? -30 : jogavel ? -14 : 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        {carta ? <Frente carta={carta} /> : <Verso id={id} />}
      </motion.div>
    </div>
  );
});

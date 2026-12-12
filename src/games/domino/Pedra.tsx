import type { CSSProperties } from 'react';
import styles from './Domino.module.css';

/**
 * Peça de dominó de osso, desenhada por nós em SVG: face creme, pontos marinho e uma
 * linha no meio com um pino. O tamanho vem da variável CSS `--u` do elemento pai
 * (1 unidade = lado menor da peça).
 */

// Posição dos pontos numa metade de 100×100.
const E = 27;
const C = 50;
const D = 73;
const PONTOS: Record<number, [number, number][]> = {
  0: [],
  1: [[C, C]],
  2: [
    [E, E],
    [D, D],
  ],
  3: [
    [E, E],
    [C, C],
    [D, D],
  ],
  4: [
    [E, E],
    [D, E],
    [E, D],
    [D, D],
  ],
  5: [
    [E, E],
    [D, E],
    [C, C],
    [E, D],
    [D, D],
  ],
  6: [
    [E, E],
    [D, E],
    [E, C],
    [D, C],
    [E, D],
    [D, D],
  ],
};

const MARINHO = '#14164A';
const OSSO = '#FFFDF8';

export interface PedraProps {
  a?: number;
  b?: number;
  /** Em pé (a em cima, b embaixo). Padrão: deitada (a à esquerda, b à direita). */
  vertical?: boolean;
  /** De costas (a mão do Caio e o monte). */
  verso?: boolean;
  className?: string;
  style?: CSSProperties;
}

function Metade({ n, ox, oy }: { n: number; ox: number; oy: number }) {
  return (
    <>
      {PONTOS[n].map(([x, y], i) => (
        <g key={i}>
          <circle cx={ox + x} cy={oy + y + 2} r={9.5} fill="rgb(20 22 74 / 0.22)" />
          <circle cx={ox + x} cy={oy + y} r={9.5} fill={MARINHO} />
          <circle cx={ox + x - 3} cy={oy + y - 3} r={2.6} fill="rgb(255 255 255 / 0.35)" />
        </g>
      ))}
    </>
  );
}

export function Pedra({ a = 0, b = 0, vertical = false, verso = false, className, style }: PedraProps) {
  const w = vertical ? 100 : 200;
  const h = vertical ? 200 : 100;
  const classes = `${styles.pedra} ${vertical ? styles.pedraEmPe : styles.pedraDeitada} ${className ?? ''}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={classes} style={style} aria-hidden="true" focusable="false">
      <rect x="2.5" y="2.5" width={w - 5} height={h - 5} rx="17" fill={verso ? '#2828BC' : OSSO} stroke={MARINHO} strokeWidth="5" />
      {verso ? (
        <>
          <rect x="12" y="12" width={w - 24} height={h - 24} rx="10" fill="none" stroke="#C0D6FA" strokeWidth="3" opacity="0.8" />
          {/* losangos retrô, o mesmo padrão do verso das cartas */}
          {(vertical
            ? [
                [50, 52],
                [50, 100],
                [50, 148],
              ]
            : [
                [52, 50],
                [100, 50],
                [148, 50],
              ]
          ).map(([x, y], i) => (
            <path key={i} d={`M ${x} ${y - 16} L ${x + 12} ${y} L ${x} ${y + 16} L ${x - 12} ${y} Z`} fill="#C0D6FA" opacity="0.9" />
          ))}
        </>
      ) : (
        <>
          {/* brilho de osso na borda de cima */}
          <rect x="9" y="8" width={w - 18} height="7" rx="3.5" fill="rgb(255 255 255 / 0.9)" />
          <rect x="6" y={h - 14} width={w - 12} height="6" rx="3" fill="rgb(20 22 74 / 0.08)" />
          {vertical ? (
            <line x1="14" y1="100" x2="86" y2="100" stroke={MARINHO} strokeWidth="4.5" strokeLinecap="round" />
          ) : (
            <line x1="100" y1="14" x2="100" y2="86" stroke={MARINHO} strokeWidth="4.5" strokeLinecap="round" />
          )}
          <circle cx={vertical ? 50 : 100} cy={vertical ? 100 : 50} r="5.5" fill="#ED7933" stroke={MARINHO} strokeWidth="2.5" />
          <Metade n={a} ox={0} oy={0} />
          <Metade n={b} ox={vertical ? 0 : 100} oy={vertical ? 100 : 0} />
        </>
      )}
    </svg>
  );
}

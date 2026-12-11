import { useLayoutEffect, useRef, type HTMLAttributes } from 'react';
import { colunaDaPeca, linhaDaPeca, type Layout } from './logic';
import styles from './QuebraCabeca.module.css';

export interface Deslocamento {
  /** Posição de onde a peça "voa" até a posição nova (coordenadas do tabuleiro). */
  x: number;
  y: number;
  /** Muda a cada voo, para reiniciar a animação. */
  id: number;
}

export interface PecaProps {
  indice: number;
  layout: Layout;
  /** Contorno SVG da peça (coordenadas do tabuleiro). */
  caminho: string;
  foto: string;
  /** Foto do Amarildo é vertical: aparece inteira, centralizada, sobre um degradê. */
  fotoPeloTopo?: boolean;
  /** Id único para o clipPath. */
  idUnico: string;
  /** Posição da caixa da peça (coordenadas do tabuleiro). */
  x: number;
  y: number;
  desde?: Deslocamento;
  z: number;
  encaixada: boolean;
  selecionada: boolean;
  /** Muda a cada jogada inválida. */
  balanco: number;
  completo: boolean;
  /** Props do useClickOrDrag (só para peças soltas). */
  origem?: HTMLAttributes<HTMLDivElement>;
}

/** Uma peça: foto recortada no formato do encaixe. */
export function Peca({ indice, layout: l, caminho, foto, fotoPeloTopo, idUnico, x, y, desde, z, encaixada, selecionada, balanco, completo, origem }: PecaProps) {
  const ref = useRef<HTMLDivElement>(null);
  const x0 = colunaDaPeca(indice) * l.w;
  const y0 = linhaDaPeca(indice) * l.h;
  const idClip = `cp-${idUnico}-${indice}`;

  // Voo suave: começa de `desde` e vai até a posição nova.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !desde) return;
    el.style.transition = 'none';
    el.style.transform = `translate(${desde.x}px, ${desde.y}px)`;
    void el.offsetWidth;
    el.style.transition = 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)';
    el.style.transform = `translate(${x}px, ${y}px)`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desde?.id]);

  const classes = [
    styles.pecaInterna,
    encaixada ? styles.pecaFixa : '',
    selecionada ? styles.pecaSelecionada : '',
    !encaixada && balanco > 0 ? (balanco % 2 ? styles.tremerA : styles.tremerB) : '',
    completo ? styles.pecaCompleta : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={ref}
      className={styles.pecaExterna}
      style={{ width: l.caixaW, height: l.caixaH, transform: `translate(${x}px, ${y}px)`, zIndex: z }}
    >
      <div {...(encaixada ? {} : origem)} className={classes} aria-label={encaixada ? undefined : `Peça ${indice + 1}`}>
        <svg width={l.caixaW} height={l.caixaH} viewBox={`${x0 - l.folga} ${y0 - l.folga} ${l.caixaW} ${l.caixaH}`} aria-hidden="true">
          <defs>
            <clipPath id={idClip}>
              <path d={caminho} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${idClip})`}>
            {fotoPeloTopo && (
              <defs>
                <linearGradient id={`${idClip}-fundo`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#C0D6FA" />
                  <stop offset="0.5" stopColor="#F7F1E3" />
                  <stop offset="1" stopColor="#F4B58C" />
                </linearGradient>
              </defs>
            )}
            <rect x={0} y={0} width={l.tabuleiroW} height={l.tabuleiroH} fill={fotoPeloTopo ? `url(#${idClip}-fundo)` : '#C0D6FA'} />
            <image
              href={foto}
              x={0}
              y={0}
              width={l.tabuleiroW}
              height={l.tabuleiroH}
              preserveAspectRatio={fotoPeloTopo ? 'xMidYMid meet' : 'xMidYMid slice'}
            />
          </g>
          <path d={caminho} className={styles.contorno} />
        </svg>
      </div>
    </div>
  );
}

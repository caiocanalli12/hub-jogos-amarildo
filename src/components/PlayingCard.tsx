import { forwardRef, useEffect, useId, type CSSProperties, type HTMLAttributes } from 'react';
import { motion, useAnimate, useReducedMotion } from 'motion/react';
import { Indice, MioloCarta, NOME_VALOR, VersoCarta, type Naipe, type Valor } from './cartasSvg';
import styles from './PlayingCard.module.css';

export type { Naipe, Valor } from './cartasSvg';
export { NAIPES, VALORES, ehVermelho, corDoNaipe, IconeNaipe } from './cartasSvg';

/** Alturas pré-definidas, calculadas pela altura da janela (cabem em 1366×768 e 1920×1080). */
const ALTURAS = {
  mini: 'clamp(64px, 10vh, 104px)',
  pequena: 'clamp(92px, 15vh, 156px)',
  media: 'clamp(118px, 20vh, 208px)',
  grande: 'clamp(150px, 27vh, 280px)',
} as const;

export type TamanhoCarta = keyof typeof ALTURAS | number;

export interface PlayingCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd'> {
  valor: Valor;
  naipe: Naipe;
  /** true = virada para baixo (mostra o verso). Trocar o valor anima um flip 3D. */
  virada?: boolean;
  /** Carta escolhida pelo jogador: contorno laranja e leve elevação. */
  selecionada?: boolean;
  /** Destino válido: brilho verde. */
  destacada?: boolean;
  /** Altura: 'mini' | 'pequena' | 'media' | 'grande' (pela altura da tela) ou um número em px. */
  tamanho?: TamanhoCarta;
  /** Mude este número para a carta dar uma leve balançada (jogada inválida). */
  balancar?: number;
}

/** Carta de baralho francês desenhada em SVG próprio. */
export const PlayingCard = forwardRef<HTMLDivElement, PlayingCardProps>(function PlayingCard(
  { valor, naipe, virada = false, selecionada = false, destacada = false, tamanho = 'media', balancar = 0, className, style, ...resto },
  ref,
) {
  const id = useId().replace(/:/g, '');
  const reduzir = useReducedMotion();
  const [escopo, animar] = useAnimate<HTMLDivElement>();

  // Leve balançada quando `balancar` muda (jogada inválida).
  useEffect(() => {
    if (!balancar || reduzir || !escopo.current) return;
    animar(escopo.current, { x: [0, -8, 8, -5, 5, 0] }, { duration: 0.4 });
  }, [balancar, reduzir, animar, escopo]);
  const altura = typeof tamanho === 'number' ? `${tamanho}px` : ALTURAS[tamanho];
  const rotulo = virada ? 'Carta virada para baixo' : `${NOME_VALOR[valor]} de ${naipe}`;
  const clicavel = resto.onClick != null || resto.onPointerDown != null;

  const classes = [
    styles.carta,
    selecionada ? styles.selecionada : '',
    destacada ? styles.destacada : '',
    clicavel ? styles.clicavel : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={ref}
      className={classes}
      style={{ ['--altura-carta' as string]: altura, ...(style as CSSProperties) } as CSSProperties}
      role="img"
      aria-label={rotulo}
      {...resto}
    >
      <motion.div
        ref={escopo}
        className={styles.elevador}
        initial={false}
        animate={{ y: selecionada ? -14 : 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.div
          className={styles.giro}
          initial={false}
          animate={{ rotateY: virada ? 180 : 0 }}
          transition={{ duration: reduzir ? 0 : 0.45, ease: [0.4, 0, 0.2, 1] }}
        >
          <div className={`${styles.lado} ${styles.frente}`}>
            <svg viewBox="0 0 250 350" className={styles.svg} aria-hidden="true">
              <rect x="0" y="0" width="250" height="350" fill="var(--creme-carta)" />
              <Indice valor={valor} naipe={naipe} />
              <Indice valor={valor} naipe={naipe} invertido />
              <MioloCarta valor={valor} naipe={naipe} />
            </svg>
          </div>
          <div className={`${styles.lado} ${styles.verso}`}>
            <svg viewBox="0 0 250 350" className={styles.svg} aria-hidden="true">
              <VersoCarta id={id} />
            </svg>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
});

/** Espaço vazio do tamanho de uma carta (pilha vazia, lugar de destino). */
export function CardSlot({
  tamanho = 'media',
  destacada = false,
  rotulo,
  className,
  ...resto
}: { tamanho?: TamanhoCarta; destacada?: boolean; rotulo?: string } & HTMLAttributes<HTMLDivElement>) {
  const altura = typeof tamanho === 'number' ? `${tamanho}px` : ALTURAS[tamanho];
  return (
    <div
      className={`${styles.vaga} ${destacada ? styles.destacada : ''} ${className ?? ''}`}
      style={{ ['--altura-carta' as string]: altura } as CSSProperties}
      aria-label={rotulo}
      {...resto}
    >
      {rotulo && <span className={styles.vagaTexto}>{rotulo}</span>}
    </div>
  );
}

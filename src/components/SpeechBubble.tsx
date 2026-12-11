import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import styles from './SpeechBubble.module.css';

export interface SpeechBubbleProps {
  /** Texto do balão. Quando vazio/nulo, o balão some com animação. */
  texto?: ReactNode;
  /** Lado de onde sai o "rabinho" do balão. */
  lado?: 'esquerda' | 'direita' | 'baixo' | 'cima';
  /** "grito" = TRUCO!, UNO!… (laranja, maior). "pensando" mostra reticências animadas. */
  tipo?: 'normal' | 'grito' | 'pensando';
}

/** Balão de fala animado do Caio ("Caio está pensando…", "TRUCO!", "UNO!"…). */
export function SpeechBubble({ texto, lado = 'esquerda', tipo = 'normal' }: SpeechBubbleProps) {
  const chave = typeof texto === 'string' ? texto : 'balao';
  return (
    <AnimatePresence mode="wait">
      {texto ? (
        <motion.div
          key={chave + tipo}
          className={`${styles.balao} ${styles[lado]} ${styles[tipo]}`}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, scale: 0.6, y: 8 }}
          animate={{ opacity: 1, scale: tipo === 'grito' ? [0.6, 1.12, 1] : 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85 }}
          transition={{ duration: tipo === 'grito' ? 0.45 : 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <span>{texto}</span>
          {tipo === 'pensando' && (
            <span className={styles.pontos} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import styles from './StatusBar.module.css';

export type TomStatus = 'jogador' | 'bot' | 'neutro' | 'acerto' | 'aviso';

export interface StatusBarProps {
  /** Mensagem principal: "Sua vez!", "Vez do Caio"… */
  mensagem: ReactNode;
  /** jogador = laranja · bot = azul-royal · neutro = creme · acerto = verde · aviso = calmo (azul-claro). */
  tom?: TomStatus;
  /** Informação fixa à direita (placar, monte, etc.). */
  direita?: ReactNode;
  /** Informação fixa à esquerda. */
  esquerda?: ReactNode;
}

/** Faixa de estado sempre visível num lugar fixo da tela. Altura constante para nada "pular". */
export function StatusBar({ mensagem, tom = 'neutro', direita, esquerda }: StatusBarProps) {
  const chave = typeof mensagem === 'string' ? mensagem : String(tom);
  return (
    <div className={`${styles.barra} ${styles[tom]}`} role="status" aria-live="polite">
      <div className={styles.lado}>{esquerda}</div>
      <div className={styles.centro}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={chave}
            className={styles.mensagem}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
          >
            {mensagem}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className={`${styles.lado} ${styles.ladoDireito}`}>{direita}</div>
    </div>
  );
}

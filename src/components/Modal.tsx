import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import styles from './Modal.module.css';

export interface ModalProps {
  aberto: boolean;
  titulo?: ReactNode;
  children?: ReactNode;
  /** Botões do rodapé (use BigButton). */
  acoes?: ReactNode;
  /** Chamado com Esc ou clique no fundo. Sem ele, o modal só fecha pelos botões. */
  aoFechar?: () => void;
  largura?: number;
  /** Conteúdo extra acima do título (ex.: ilustração). */
  topo?: ReactNode;
}

/** Janela modal do projeto (nunca use alert/confirm do navegador). */
export function Modal({ aberto, titulo, children, acoes, aoFechar, largura = 640, topo }: ModalProps) {
  const idTitulo = useId();
  const caixaRef = useRef<HTMLDivElement>(null);
  const focoAnterior = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!aberto) return;
    focoAnterior.current = document.activeElement as HTMLElement | null;
    // Foca o primeiro botão (ou a própria caixa) depois da animação começar.
    const t = window.setTimeout(() => {
      const caixa = caixaRef.current;
      if (!caixa) return;
      const alvo = caixa.querySelector<HTMLElement>('[data-autofoco], button, [href], input');
      (alvo ?? caixa).focus();
    }, 30);

    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && aoFechar) {
        e.preventDefault();
        aoFechar();
      }
      // Mantém o Tab dentro do modal.
      if (e.key === 'Tab' && caixaRef.current) {
        const focaveis = caixaRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focaveis.length === 0) return;
        const primeiro = focaveis[0];
        const ultimo = focaveis[focaveis.length - 1];
        if (e.shiftKey && document.activeElement === primeiro) {
          e.preventDefault();
          ultimo.focus();
        } else if (!e.shiftKey && document.activeElement === ultimo) {
          e.preventDefault();
          primeiro.focus();
        }
      }
    };
    document.addEventListener('keydown', aoTeclar);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', aoTeclar);
      focoAnterior.current?.focus?.();
    };
  }, [aberto, aoFechar]);

  return createPortal(
    <AnimatePresence>
      {aberto && (
        <motion.div
          className={styles.fundo}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) aoFechar?.();
          }}
        >
          <motion.div
            ref={caixaRef}
            className={styles.caixa}
            style={{ width: largura }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titulo ? idTitulo : undefined}
            tabIndex={-1}
            initial={{ opacity: 0, y: 40, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {topo}
            {titulo && (
              <h2 id={idTitulo} className={styles.titulo}>
                {titulo}
              </h2>
            )}
            {children && <div className={styles.corpo}>{children}</div>}
            {acoes && <div className={styles.acoes}>{acoes}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

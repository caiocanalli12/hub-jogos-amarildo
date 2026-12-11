import { motion } from 'motion/react';
import styles from './Forca.module.css';

/* Traço retrô: forca em marinho, corda laranja, boneco azul-royal.
   Cada erro desenha uma parte: cabeça, corpo, braço, braço, perna, perna. */
const PARTES: { id: string; d: string }[] = [
  { id: 'corpo', d: 'M170 120 L170 198' },
  { id: 'braco-esq', d: 'M170 138 L134 176' },
  { id: 'braco-dir', d: 'M170 138 L206 176' },
  { id: 'perna-esq', d: 'M170 198 L140 252' },
  { id: 'perna-dir', d: 'M170 198 L200 252' },
];

const TRACO = { stroke: 'var(--marinho)', strokeWidth: 9, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;

export function ForcaDesenho({ erros }: { erros: number }) {
  const animacao = () => ({
    initial: { pathLength: 0, opacity: 0 },
    animate: { pathLength: 1, opacity: 1 },
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <svg viewBox="0 0 260 320" className={styles.desenho} role="img" aria-label={`Forca com ${erros} ${erros === 1 ? 'erro' : 'erros'} de 6`}>
      {/* chão */}
      <ellipse cx="110" cy="308" rx="96" ry="7" fill="var(--marinho)" opacity="0.18" />
      {/* estrutura */}
      <path d="M26 300 L150 300" {...TRACO} />
      <path d="M64 300 L64 28 L170 28" {...TRACO} />
      <path d="M64 86 L120 28" {...TRACO} strokeWidth={7} />
      {/* corda */}
      <path d="M170 28 L170 66" stroke="var(--laranja-escuro)" strokeWidth="7" strokeLinecap="round" fill="none" />

      {/* cabeça */}
      {erros >= 1 && (
        <motion.circle
          key="cabeca"
          cx="170"
          cy="92"
          r="26"
          {...TRACO}
          fill="var(--creme-carta)"
          initial={{ pathLength: 0, opacity: 0, scale: 0.6 }}
          animate={{ pathLength: 1, opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: '170px 92px' }}
        />
      )}
      {erros >= 1 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 0.25 }}>
          <circle cx="161" cy="88" r="3.2" fill="var(--marinho)" />
          <circle cx="179" cy="88" r="3.2" fill="var(--marinho)" />
          <path d={erros >= 6 ? 'M163 104 L177 104' : 'M160 101 q10 7 20 0'} stroke="var(--marinho)" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </motion.g>
      )}

      {PARTES.map((parte, i) =>
        erros >= i + 2 ? (
          <motion.path key={parte.id} d={parte.d} {...TRACO} stroke="var(--azul-royal)" {...animacao()} />
        ) : null,
      )}
    </svg>
  );
}

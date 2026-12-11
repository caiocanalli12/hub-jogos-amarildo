import { motion } from 'motion/react';
import { GameShell } from './GameShell';
import { infoDoJogo, type IdJogo } from '../hub/jogos';
import styles from './EmConstrucao.module.css';

/** Tela simpática para jogos que ainda não foram construídos. */
export function EmConstrucao({ id }: { id: IdJogo }) {
  const { nome, Ilustracao } = infoDoJogo(id);
  return (
    <GameShell titulo={nome}>
      <div className={styles.centro}>
        <motion.div
          className={styles.painel}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className={styles.arte}>
            <Ilustracao />
          </div>
          <h2 className={styles.titulo}>Em construção 🛠️</h2>
          <p className={styles.texto}>Logo, logo esse jogo chega!</p>
        </motion.div>
      </div>
    </GameShell>
  );
}

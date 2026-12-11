import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import type { InfoJogo } from './jogos';
import styles from './GameTile.module.css';

const entrada = {
  oculto: { opacity: 0, y: 28, scale: 0.96 },
  visivel: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const } },
};

/** Cartão do jogo no hub: o retângulo inteiro é um link (1 clique abre o jogo). */
export function GameTile({ jogo }: { jogo: InfoJogo }) {
  const { Ilustracao } = jogo;
  return (
    <motion.li className={styles.item} variants={entrada}>
      <Link to={jogo.rota} className={styles.cartao} aria-label={`Jogar ${jogo.nome}`}>
        <span className={styles.arte}>
          <span className={styles.arteInterna}>
            <Ilustracao />
          </span>
        </span>
        <span className={styles.nome}>{jogo.nome}</span>
      </Link>
    </motion.li>
  );
}

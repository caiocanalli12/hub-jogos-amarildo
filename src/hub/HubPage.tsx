import { motion, type Variants } from 'motion/react';
import { GRUPOS } from './jogos';
import { GameTile } from './GameTile';
import styles from './HubPage.module.css';

const LINHAS = [
  { palavras: ['HUB', 'DE', 'JOGOS'], classe: styles.linha1 },
  { palavras: ['AMARILDO'], classe: styles.linha2 },
];

const tituloVar: Variants = {
  oculto: {},
  visivel: { transition: { staggerChildren: 0.14, delayChildren: 0.15 } },
};

const palavraVar: Variants = {
  oculto: { opacity: 0, y: 36, rotate: -4 },
  visivel: { opacity: 1, y: 0, rotate: 0, transition: { type: 'spring', stiffness: 380, damping: 18 } },
};

const gradeVar: Variants = {
  oculto: {},
  visivel: { transition: { staggerChildren: 0.12, delayChildren: 0.55 } },
};

const grupoVar: Variants = {
  oculto: { opacity: 0 },
  visivel: { opacity: 1, transition: { duration: 0.3, staggerChildren: 0.08 } },
};

/** Página inicial: só o título, o Amarildo e os jogos. */
export function HubPage() {
  return (
    <div className={styles.pagina}>
      <header className={styles.faixa}>
        <div className={styles.faixaConteudo}>
          <motion.h1 className={styles.titulo} variants={tituloVar} initial="oculto" animate="visivel" aria-label="Hub de Jogos Amarildo">
            {LINHAS.map((linha, i) => (
              <span key={i} className={`${styles.linha} ${linha.classe}`} aria-hidden="true">
                {linha.palavras.map((p) => (
                  <motion.span key={p} className={styles.palavra} variants={palavraVar}>
                    {p}
                  </motion.span>
                ))}
              </span>
            ))}
          </motion.h1>

          <div className={styles.amarildoCaixa}>
            <motion.div
              className={styles.amarildoSobe}
              initial={{ y: '105%' }}
              animate={{ y: '0%' }}
              transition={{ type: 'spring', stiffness: 120, damping: 11, mass: 0.9, delay: 0.35 }}
            >
              <motion.img
                src="/img/pai.webp"
                alt="Ilustração do Amarildo sorrindo e fazendo joinha"
                className={styles.amarildo}
                width={658}
                height={800}
                draggable={false}
                animate={{ scale: [1, 1.015, 1] }}
                transition={{ duration: 4, ease: 'easeInOut', repeat: Infinity, delay: 1.6 }}
              />
            </motion.div>
          </div>
        </div>
        <div className={styles.toldo} aria-hidden="true" />
      </header>

      <motion.main className={styles.jogos} variants={gradeVar} initial="oculto" animate="visivel">
        {GRUPOS.map((grupo) => (
          <motion.section key={grupo.rotulo} className={styles.grupo} variants={grupoVar} aria-label={grupo.rotulo}>
            <h2 className={styles.rotulo}>{grupo.rotulo}</h2>
            <ul className={styles.lista}>
              {grupo.jogos.map((jogo) => (
                <GameTile key={jogo.id} jogo={jogo} />
              ))}
            </ul>
          </motion.section>
        ))}
      </motion.main>
    </div>
  );
}

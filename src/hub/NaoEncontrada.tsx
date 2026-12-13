import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { BigButton } from '../components/BigButton';
import styles from './NaoEncontrada.module.css';

/** Página 404: endereço que não existe. */
export function NaoEncontrada() {
  const navigate = useNavigate();
  return (
    <main className={styles.pagina}>
      <motion.div
        className={styles.painel}
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <img className={styles.retrato} src="/img/pai-rosto.webp" alt="Amarildo sorrindo" />
        <h1 className={styles.titulo}>Ops! Página não encontrada</h1>
        <p className={styles.texto}>Esse endereço não existe. Vamos voltar para os jogos?</p>
        <div className={styles.acoes}>
          <BigButton variante="destaque" tamanho="grande" onClick={() => navigate('/')} autoFocus>
            Voltar ao início
          </BigButton>
        </div>
      </motion.div>
    </main>
  );
}

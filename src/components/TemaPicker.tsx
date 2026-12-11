import { motion } from 'motion/react';
import { TEMAS, TEMA_IDS, sortearTema, type TemaId } from '../data/palavras';
import { BigButton } from './BigButton';
import styles from './TemaPicker.module.css';

export interface TemaPickerProps {
  titulo?: string;
  aoEscolher: (tema: TemaId) => void;
}

/** Tela de escolha de tema (Forca e Caça-Palavras): um botão grande por tema + "Tema surpresa". */
export function TemaPicker({ titulo = 'Escolha um tema', aoEscolher }: TemaPickerProps) {
  return (
    <div className={styles.tela}>
      <h2 className={styles.titulo}>{titulo}</h2>
      <ul className={styles.grade}>
        {TEMA_IDS.map((id, i) => (
          <motion.li
            key={id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.04 * i, ease: [0.22, 1, 0.36, 1] }}
          >
            <BigButton variante="primaria" tamanho="grande" icone={TEMAS[id].icone} larguraTotal onClick={() => aoEscolher(id)}>
              {TEMAS[id].nome}
            </BigButton>
          </motion.li>
        ))}
        <motion.li
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.04 * TEMA_IDS.length, ease: [0.22, 1, 0.36, 1] }}
        >
          <BigButton variante="destaque" tamanho="grande" icone="🎲" larguraTotal onClick={() => aoEscolher(sortearTema())}>
            Tema surpresa
          </BigButton>
        </motion.li>
      </ul>
    </div>
  );
}

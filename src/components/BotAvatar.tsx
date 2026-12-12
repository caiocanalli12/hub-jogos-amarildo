import { useState } from 'react';
import styles from './BotAvatar.module.css';

export interface BotAvatarProps {
  /** Diâmetro do círculo em px. */
  tamanho?: number;
  /** Destaca o avatar (ex.: quando é a vez do Caio). */
  ativo?: boolean;
  /** Texto do nome mostrado embaixo. Sempre "Caio". */
  nomeVisivel?: boolean;
  /** Cor do nome: escuro (sobre papel) ou claro (sobre o feltro). */
  sobre?: 'papel' | 'feltro';
}

const NOME = 'Caio';

/** Avatar do adversário Caio. Tenta /img/caio-rosto.webp; se não existir, mostra um "C" em creme. */
export function BotAvatar({ tamanho = 88, ativo = false, nomeVisivel = true, sobre = 'papel' }: BotAvatarProps) {
  const [semFoto, setSemFoto] = useState(false);

  return (
    <figure className={`${styles.avatar} ${ativo ? styles.ativo : ''}`} style={{ ['--tam' as string]: `${tamanho}px` }}>
      <div className={styles.circulo}>
        {semFoto ? (
          <span className={styles.letra} aria-hidden="true">
            C
          </span>
        ) : (
          <img src="/img/caio-rosto.webp" alt="" className={styles.foto} onError={() => setSemFoto(true)} draggable={false} />
        )}
      </div>
      {nomeVisivel && <figcaption className={`${styles.nome} ${sobre === 'feltro' ? styles.nomeClaro : ''}`}>{NOME}</figcaption>}
    </figure>
  );
}

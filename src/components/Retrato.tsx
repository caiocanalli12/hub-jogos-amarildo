import styles from './BotAvatar.module.css';

export type QuemRetrato = 'caio' | 'amarildo';

const FOTOS: Record<QuemRetrato, string> = {
  caio: '/img/caio-rosto.webp',
  amarildo: '/img/pai-rosto.webp',
};
const NOMES: Record<QuemRetrato, string> = { caio: 'Caio', amarildo: 'Amarildo' };

export interface RetratoProps {
  quem: QuemRetrato;
  /** Diâmetro do círculo em px. */
  tamanho?: number;
  /** Destaca o retrato (ex.: de quem é a vez). */
  ativo?: boolean;
  /** Mostra o nome numa plaquinha embaixo. */
  nomeVisivel?: boolean;
  /** Cor da plaquinha: escura (sobre papel) ou clara (sobre o feltro). */
  sobre?: 'papel' | 'feltro';
  /** Caio no modo mais difícil (Médio): camisa de time. */
  desafio?: boolean;
}

/** Retrato redondo do Amarildo ou do Caio, para pôr ao lado de cada jogador na mesa. */
export function Retrato({ quem, tamanho = 88, ativo = false, nomeVisivel = true, sobre = 'feltro', desafio = false }: RetratoProps) {
  const foto = quem === 'caio' && desafio ? '/img/caio-medio-rosto.webp' : FOTOS[quem];
  return (
    <figure className={`${styles.avatar} ${ativo ? styles.ativo : ''}`} style={{ ['--tam' as string]: `${tamanho}px` }}>
      <div className={styles.circulo}>
        <img src={foto} alt="" className={styles.foto} draggable={false} />
      </div>
      {nomeVisivel && <figcaption className={`${styles.nome} ${sobre === 'feltro' ? styles.nomeClaro : ''}`}>{NOMES[quem]}</figcaption>}
    </figure>
  );
}

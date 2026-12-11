import type { CSSProperties, ReactNode } from 'react';
import styles from './FeltTable.module.css';

export interface FeltTableProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Menos espaço interno, para jogos que precisam de toda a área (ex.: quebra-cabeça). */
  compacta?: boolean;
}

/** Mesa de feltro azul com textura, vinheta e borda acolchoada marinho. Ocupa o espaço disponível. */
export function FeltTable({ children, className, style, compacta = false }: FeltTableProps) {
  return (
    <div className={`${styles.borda} ${className ?? ''}`} style={style}>
      <div className={styles.feltro}>
        <div className={`${styles.conteudo} ${compacta ? styles.compacta : ''}`}>{children}</div>
      </div>
    </div>
  );
}

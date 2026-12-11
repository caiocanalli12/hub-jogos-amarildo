import type { CSSProperties, ReactNode } from 'react';
import styles from './FeltTable.module.css';

export interface FeltTableProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/** Mesa de feltro azul com textura, vinheta e borda acolchoada marinho. Ocupa o espaço disponível. */
export function FeltTable({ children, className, style }: FeltTableProps) {
  return (
    <div className={`${styles.borda} ${className ?? ''}`} style={style}>
      <div className={styles.feltro}>
        <div className={styles.conteudo}>{children}</div>
      </div>
    </div>
  );
}

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import styles from './BigButton.module.css';

export type VarianteBotao = 'primaria' | 'secundaria' | 'destaque' | 'perigo' | 'neutra';

export interface BigButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** primaria = azul-royal · secundaria = azul · destaque = laranja · perigo = vermelho · neutra = creme */
  variante?: VarianteBotao;
  /** "grande" para ações principais de tela (ex.: Jogar de novo). */
  tamanho?: 'normal' | 'grande';
  /** Ícone opcional à esquerda do texto (emoji ou SVG). */
  icone?: ReactNode;
  larguraTotal?: boolean;
}

/** Botão de "fliperama": borda marinho, sombra sólida que afunda ao clicar. */
export const BigButton = forwardRef<HTMLButtonElement, BigButtonProps>(function BigButton(
  { variante = 'primaria', tamanho = 'normal', icone, larguraTotal, className, children, type = 'button', ...resto },
  ref,
) {
  const classes = [
    styles.botao,
    styles[variante],
    tamanho === 'grande' ? styles.grande : '',
    larguraTotal ? styles.larguraTotal : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button ref={ref} type={type} className={classes} {...resto}>
      {icone != null && (
        <span className={styles.icone} aria-hidden="true">
          {icone}
        </span>
      )}
      <span>{children}</span>
    </button>
  );
});

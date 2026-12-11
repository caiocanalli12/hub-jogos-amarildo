import type { ReactNode } from 'react';
import { Modal } from './Modal';
import { BigButton, type VarianteBotao } from './BigButton';

export interface ConfirmDialogProps {
  aberto: boolean;
  titulo?: ReactNode;
  mensagem: ReactNode;
  textoConfirmar?: string;
  textoCancelar?: string;
  varianteConfirmar?: VarianteBotao;
  aoConfirmar: () => void;
  aoCancelar: () => void;
}

/**
 * Pergunta de confirmação do projeto. O botão "seguro" (cancelar) vem
 * primeiro e recebe o foco, para evitar perder a partida sem querer.
 */
export function ConfirmDialog({
  aberto,
  titulo = 'Tem certeza?',
  mensagem,
  textoConfirmar = 'Sim',
  textoCancelar = 'Não',
  varianteConfirmar = 'perigo',
  aoConfirmar,
  aoCancelar,
}: ConfirmDialogProps) {
  return (
    <Modal
      aberto={aberto}
      largura={720}
      titulo={titulo}
      aoFechar={aoCancelar}
      acoes={
        <>
          <BigButton variante="primaria" tamanho="grande" onClick={aoCancelar} data-autofoco>
            {textoCancelar}
          </BigButton>
          <BigButton variante={varianteConfirmar} tamanho="grande" onClick={aoConfirmar}>
            {textoConfirmar}
          </BigButton>
        </>
      }
    >
      {mensagem}
    </Modal>
  );
}

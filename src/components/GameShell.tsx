import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { BigButton } from './BigButton';
import { ConfirmDialog } from './ConfirmDialog';
import styles from './GameShell.module.css';

export interface GameShellProps {
  /** Nome do jogo, mostrado no centro da barra superior. */
  titulo: string;
  /** Com partida em andamento, sair ou reiniciar pede confirmação. */
  emAndamento?: boolean;
  /** Começa uma nova partida. Sem esta prop, o botão "Nova partida" não aparece. */
  aoNovaPartida?: () => void;
  /** Botões extras do jogo (ex.: "↶ Desfazer"), à esquerda de "Nova partida". */
  acoesExtras?: ReactNode;
  /** Faixa de estado fixa (use <StatusBar />). Fica logo abaixo da barra superior. */
  status?: ReactNode;
  children?: ReactNode;
}

type Pergunta = 'sair' | 'reiniciar' | null;

/** Moldura padrão de todas as telas de jogo: ocupa a janela inteira, sem rolagem. */
export function GameShell({ titulo, emAndamento = false, aoNovaPartida, acoesExtras, status, children }: GameShellProps) {
  const navigate = useNavigate();
  const [pergunta, setPergunta] = useState<Pergunta>(null);

  const irParaInicio = () => navigate('/');

  const pedirSair = () => {
    if (emAndamento) setPergunta('sair');
    else irParaInicio();
  };

  const pedirNovaPartida = () => {
    if (emAndamento) setPergunta('reiniciar');
    else aoNovaPartida?.();
  };

  const confirmar = () => {
    const acao = pergunta;
    setPergunta(null);
    if (acao === 'sair') irParaInicio();
    if (acao === 'reiniciar') aoNovaPartida?.();
  };

  return (
    <div className={styles.shell}>
      <header className={styles.barra}>
        <div className={styles.esquerda}>
          <BigButton variante="neutra" onClick={pedirSair} aria-label="Voltar ao início">
            ← Início
          </BigButton>
        </div>

        <h1 className={styles.titulo}>{titulo}</h1>

        <div className={styles.direita}>
          {acoesExtras}
          {aoNovaPartida && (
            <BigButton variante="destaque" onClick={pedirNovaPartida}>
              Nova partida
            </BigButton>
          )}
        </div>
      </header>

      {status && <div className={styles.status}>{status}</div>}

      <main className={styles.conteudo}>{children}</main>

      <ConfirmDialog
        aberto={pergunta !== null}
        titulo={pergunta === 'reiniciar' ? 'Começar de novo?' : 'Voltar ao início?'}
        mensagem="Quer mesmo sair? A partida atual será perdida."
        textoConfirmar="Sim, sair"
        textoCancelar="Continuar jogando"
        varianteConfirmar="destaque"
        aoConfirmar={confirmar}
        aoCancelar={() => setPergunta(null)}
      />
    </div>
  );
}

import { useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import confetti from 'canvas-confetti';
import { Modal } from './Modal';
import { BigButton } from './BigButton';
import styles from './ResultOverlay.module.css';

export type Resultado = 'vitoria' | 'derrota' | 'empate';

export interface ResultOverlayProps {
  /** null = escondido. */
  resultado: Resultado | null;
  /** Texto extra abaixo do título (ex.: placar final). */
  detalhe?: ReactNode;
  /** Troca o título padrão, se o jogo precisar. */
  tituloPersonalizado?: ReactNode;
  aoJogarDeNovo: () => void;
  /** Texto do botão principal (padrão: "Jogar de novo"). */
  textoJogarDeNovo?: string;
  /** Texto do segundo botão (padrão: "Voltar ao início"). */
  textoVoltar?: string;
  /** Padrão: volta para a página inicial. */
  aoVoltarInicio?: () => void;
}

const TITULOS: Record<Resultado, string> = {
  vitoria: 'Você venceu, Amarildo!',
  derrota: 'Não foi dessa vez! Bora a revanche?',
  empate: 'Deu empate! Que jogo bonito!',
};

const CORES_CONFETE = ['#2828BC', '#0063C8', '#2A88B9', '#C0D6FA', '#ED7933', '#F7F1E3'];

function soltarConfete() {
  const fim = Date.now() + 1600;
  const base = { colors: CORES_CONFETE, zIndex: 2000, disableForReducedMotion: true } as const;
  confetti({ ...base, particleCount: 140, spread: 100, startVelocity: 48, origin: { y: 0.6 } });
  const lateral = () => {
    confetti({ ...base, particleCount: 5, angle: 60, spread: 60, origin: { x: 0, y: 0.75 } });
    confetti({ ...base, particleCount: 5, angle: 120, spread: 60, origin: { x: 1, y: 0.75 } });
    if (Date.now() < fim) requestAnimationFrame(lateral);
  };
  lateral();
}

/** Tela de fim de partida: vitória com confete, derrota gentil ou empate. */
export function ResultOverlay({ resultado, detalhe, tituloPersonalizado, aoJogarDeNovo, aoVoltarInicio, textoJogarDeNovo = 'Jogar de novo', textoVoltar = 'Voltar ao início' }: ResultOverlayProps) {
  const navigate = useNavigate();
  const reduzir = useReducedMotion();

  useEffect(() => {
    if (resultado === 'vitoria' && !reduzir) soltarConfete();
  }, [resultado, reduzir]);

  const voltar = aoVoltarInicio ?? (() => navigate('/'));

  return (
    <Modal
      aberto={resultado !== null}
      largura={760}
      titulo={resultado ? (tituloPersonalizado ?? TITULOS[resultado]) : undefined}
      topo={resultado ? <Emblema resultado={resultado} /> : undefined}
      acoes={
        <>
          <BigButton variante="destaque" tamanho="grande" onClick={aoJogarDeNovo} data-autofoco>
            {textoJogarDeNovo}
          </BigButton>
          <BigButton variante="primaria" tamanho="grande" onClick={voltar}>
            {textoVoltar}
          </BigButton>
        </>
      }
    >
      {detalhe}
    </Modal>
  );
}

function Emblema({ resultado }: { resultado: Resultado }) {
  return (
    <motion.div
      className={styles.emblema}
      initial={{ scale: 0.4, rotate: -12, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ delay: 0.15, duration: 0.45, ease: [0.34, 1.56, 0.64, 1] }}
      aria-hidden="true"
    >
      {resultado === 'vitoria' && <Trofeu />}
      {resultado === 'derrota' && <Sorriso />}
      {resultado === 'empate' && <Aperto />}
    </motion.div>
  );
}

function Trofeu() {
  return (
    <svg viewBox="0 0 120 120" width="120" height="120">
      <circle cx="60" cy="60" r="56" fill="#C0D6FA" stroke="#14164A" strokeWidth="4" />
      <path d="M38 30h44v16c0 14-10 24-22 24S38 60 38 46z" fill="#ED7933" stroke="#14164A" strokeWidth="4" strokeLinejoin="round" />
      <path d="M38 36H26c0 12 6 18 14 19M82 36h12c0 12-6 18-14 19" fill="none" stroke="#14164A" strokeWidth="4" strokeLinecap="round" />
      <path d="M54 70h12v12H54z" fill="#ED7933" stroke="#14164A" strokeWidth="4" strokeLinejoin="round" />
      <rect x="42" y="82" width="36" height="12" rx="3" fill="#2828BC" stroke="#14164A" strokeWidth="4" />
      <path d="M60 38l3.5 7 7.5 1-5.5 5 1.5 7.5L60 55l-7 3.5 1.5-7.5-5.5-5 7.5-1z" fill="#FFFDF8" />
    </svg>
  );
}

function Sorriso() {
  return (
    <svg viewBox="0 0 120 120" width="120" height="120">
      <circle cx="60" cy="60" r="56" fill="#C0D6FA" stroke="#14164A" strokeWidth="4" />
      <circle cx="60" cy="58" r="34" fill="#ED7933" stroke="#14164A" strokeWidth="4" />
      <circle cx="48" cy="52" r="4.5" fill="#14164A" />
      <circle cx="72" cy="52" r="4.5" fill="#14164A" />
      <path d="M45 66c8 9 22 9 30 0" fill="none" stroke="#14164A" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M92 26l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" fill="#2828BC" />
    </svg>
  );
}

function Aperto() {
  return (
    <svg viewBox="0 0 120 120" width="120" height="120">
      <circle cx="60" cy="60" r="56" fill="#C0D6FA" stroke="#14164A" strokeWidth="4" />
      <circle cx="42" cy="58" r="22" fill="#2828BC" stroke="#14164A" strokeWidth="4" />
      <circle cx="78" cy="58" r="22" fill="#ED7933" stroke="#14164A" strokeWidth="4" />
      <text x="42" y="67" textAnchor="middle" fontFamily="Alfa Slab One" fontSize="24" fill="#FFFDF8">=</text>
      <text x="78" y="67" textAnchor="middle" fontFamily="Alfa Slab One" fontSize="24" fill="#14164A">=</text>
    </svg>
  );
}

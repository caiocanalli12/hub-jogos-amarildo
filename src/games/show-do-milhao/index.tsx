import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import confetti from 'canvas-confetti';
import { GameShell } from '../../components/GameShell';
import { BigButton } from '../../components/BigButton';
import { StatusBar, type TomStatus } from '../../components/StatusBar';
import { Modal } from '../../components/Modal';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { PlayingCard, type Naipe } from '../../components/PlayingCard';
import bancoJson from '../../data/perguntas-show.json';
import {
  PREMIOS,
  TOTAL_PERGUNTAS,
  ajudasBloqueadas,
  ehDoMilhao,
  embaralhar,
  embaralharCartas,
  formatarReais,
  novoJogo,
  parar,
  podePular,
  podeUsar,
  porcentagensPlacas,
  pular,
  responder,
  respostasUniversitarios,
  usarAjuda,
  usarCartas,
  valores,
  type Ajuda,
  type Estado,
  type Pergunta,
  type ValorCarta,
} from './logic';
import styles from './ShowDoMilhao.module.css';

const banco = bancoJson as Pergunta[];

/** Perguntas já vistas nesta sessão (só em memória: recarregar a página zera). */
const usadasNaSessao = new Set<string>();

type Fase = 'escolher' | 'confirmar' | 'suspense' | 'acertou' | 'errou';

const SUSPENSE_MS = 1500;
const COMEMORACAO_MS = 2200;
const REVELA_ERRO_MS = 2800;

const CORES_CONFETE = ['#2828BC', '#0063C8', '#C0D6FA', '#ED7933', '#FFD166', '#F7F1E3'];

const NOME_CARTA: Record<ValorCarta, string> = { K: 'Rei', A: 'Ás', '2': 'Dois', '3': 'Três' };
const TEXTO_CARTA: Record<ValorCarta, string> = {
  K: 'Rei! Nenhuma alternativa sai.',
  A: 'Ás! Sai 1 alternativa errada.',
  '2': 'Dois! Saem 2 alternativas erradas.',
  '3': 'Três! Saem 3 alternativas erradas.',
};

const UNIVERSITARIOS = [
  { nome: 'Bia', cor: '#ED7933', cabelo: '#5B3A1E' },
  { nome: 'Léo', cor: '#0063C8', cabelo: '#14164A' },
  { nome: 'Rafa', cor: '#1E8449', cabelo: '#8A5A2B' },
];

/* ----------------------------- Ícones das ajudas ----------------------------- */
function IconeAjuda({ tipo }: { tipo: Ajuda | 'pular' }) {
  const comum = { fill: 'none', stroke: '#14164A', strokeWidth: 5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 64 64" className={styles.iconeAjuda} aria-hidden="true">
      {tipo === 'pular' && (
        <>
          <path d="M12 44 C 14 22, 36 16, 48 28" {...comum} />
          <path d="M40 30 L 50 30 L 50 20" {...comum} />
          <circle cx="12" cy="48" r="5" fill="#ED7933" stroke="#14164A" strokeWidth="3" />
        </>
      )}
      {tipo === 'cartas' && (
        <>
          <rect
            x="10"
            y="14"
            width="26"
            height="36"
            rx="4"
            fill="#2828BC"
            stroke="#14164A"
            strokeWidth="3.5"
            transform="rotate(-12 23 32)"
          />
          <rect
            x="28"
            y="12"
            width="26"
            height="36"
            rx="4"
            fill="#FFFDF8"
            stroke="#14164A"
            strokeWidth="3.5"
            transform="rotate(10 41 30)"
          />
          <path d="M41 24 c -5 -6 -11 1 0 9 c 11 -8 5 -15 0 -9z" fill="#C93C3C" transform="rotate(10 41 30)" />
        </>
      )}
      {tipo === 'universitarios' && (
        <>
          <circle cx="32" cy="34" r="12" fill="#FFDDB8" stroke="#14164A" strokeWidth="3.5" />
          <path d="M14 22 L 32 13 L 50 22 L 32 30 Z" fill="#14164A" />
          <path d="M44 25 L 44 36" stroke="#ED7933" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M18 60 c 2 -9 8 -13 14 -13 s 12 4 14 13" fill="#0063C8" stroke="#14164A" strokeWidth="3.5" />
        </>
      )}
      {tipo === 'placas' && (
        <>
          <rect x="6" y="34" width="12" height="22" rx="2" fill="#ED7933" stroke="#14164A" strokeWidth="3" />
          <rect x="22" y="20" width="12" height="36" rx="2" fill="#ED7933" stroke="#14164A" strokeWidth="3" />
          <rect x="38" y="10" width="12" height="46" rx="2" fill="#FFD166" stroke="#14164A" strokeWidth="3" />
          <path d="M4 58 L 60 58" {...comum} strokeWidth={3.5} />
        </>
      )}
    </svg>
  );
}

function Estudante({ cor, cabelo }: { cor: string; cabelo: string }) {
  return (
    <svg viewBox="0 0 100 110" className={styles.estudante} aria-hidden="true">
      <path d="M18 108 c 3 -24 16 -34 32 -34 s 29 10 32 34" fill={cor} stroke="#14164A" strokeWidth="4" />
      <circle cx="50" cy="50" r="26" fill="#FFDDB8" stroke="#14164A" strokeWidth="4" />
      <path d="M25 46 c 2 -14 12 -20 25 -20 s 23 6 25 20 c -8 -6 -16 -8 -25 -8 s -17 2 -25 8z" fill={cabelo} />
      <circle cx="41" cy="52" r="3.4" fill="#14164A" />
      <circle cx="59" cy="52" r="3.4" fill="#14164A" />
      <path d="M41 63 c 5 5 13 5 18 0" fill="none" stroke="#14164A" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M14 24 L 50 8 L 86 24 L 50 38 Z" fill="#14164A" />
      <path d="M76 28 L 76 46" stroke="#ED7933" strokeWidth="4" strokeLinecap="round" />
      <circle cx="76" cy="48" r="4" fill="#ED7933" />
    </svg>
  );
}

function Pessoa({ numero, cor, atraso }: { numero: number; cor: string; atraso: number }) {
  return (
    <motion.svg
      viewBox="0 0 60 110"
      className={styles.pessoa}
      aria-hidden="true"
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: atraso, duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
    >
      <rect x="6" y="2" width="48" height="34" rx="5" fill="#FFFDF8" stroke="#14164A" strokeWidth="3.5" />
      <text x="30" y="29" textAnchor="middle" fontFamily="Alfa Slab One, serif" fontSize="26" fill="#14164A">
        {numero}
      </text>
      <path d="M30 36 L 30 52" stroke="#14164A" strokeWidth="4" />
      <circle cx="30" cy="62" r="11" fill="#FFDDB8" stroke="#14164A" strokeWidth="3.5" />
      <path d="M12 108 c 2 -18 9 -26 18 -26 s 16 8 18 26" fill={cor} stroke="#14164A" strokeWidth="3.5" />
    </motion.svg>
  );
}

function BarrasDeOuro({ quantidade }: { quantidade: number }) {
  const reduzir = useReducedMotion();
  return (
    <div className={styles.ouro} aria-hidden="true">
      {Array.from({ length: quantidade }, (_, i) => (
        <motion.svg
          key={i}
          viewBox="0 0 120 50"
          className={styles.barra}
          initial={reduzir ? false : { y: -120, opacity: 0, rotate: -8 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          transition={{ delay: 0.3 + i * 0.12, duration: 0.45, ease: [0.34, 1.56, 0.64, 1] }}
        >
          <path d="M16 46 L 104 46 L 92 6 L 28 6 Z" fill="#F2B233" stroke="#14164A" strokeWidth="4" strokeLinejoin="round" />
          <path d="M28 6 L 92 6 L 86 16 L 34 16 Z" fill="#FFE08A" />
          <path d="M40 30 L 80 30" stroke="#B9561C" strokeWidth="4" strokeLinecap="round" />
        </motion.svg>
      ))}
    </div>
  );
}

function quantidadeDeOuro(premio: number): number {
  if (premio >= 1_000_000) return 8;
  if (premio >= 400_000) return 6;
  if (premio >= 100_000) return 5;
  if (premio >= 40_000) return 4;
  if (premio >= 10_000) return 3;
  return 0;
}

function festa(maxima: boolean) {
  const base = { colors: CORES_CONFETE, zIndex: 2000, disableForReducedMotion: true } as const;
  confetti({ ...base, particleCount: maxima ? 220 : 90, spread: maxima ? 130 : 80, startVelocity: maxima ? 55 : 40, origin: { y: 0.6 } });
  if (!maxima) return;
  const fim = Date.now() + 3500;
  const lateral = () => {
    confetti({ ...base, particleCount: 6, angle: 60, spread: 65, origin: { x: 0, y: 0.7 } });
    confetti({ ...base, particleCount: 6, angle: 120, spread: 65, origin: { x: 1, y: 0.7 } });
    if (Date.now() < fim) requestAnimationFrame(lateral);
  };
  lateral();
}

/* ============================================================================ */

export default function ShowDoMilhao() {
  const navigate = useNavigate();
  const reduzir = useReducedMotion();
  const [estado, setEstado] = useState<Estado>(() => novoJogo(banco, usadasNaSessao));
  const [fase, setFase] = useState<Fase>('escolher');
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const [ajudaAberta, setAjudaAberta] = useState<Ajuda | null>(null);
  const [cartas, setCartas] = useState<{ valor: ValorCarta; naipe: Naipe }[]>([]);
  const [cartaVirada, setCartaVirada] = useState<number | null>(null);
  const [universitarios, setUniversitarios] = useState<number[] | null>(null);
  const [placas, setPlacas] = useState<number[] | null>(null);
  const [perguntarParar, setPerguntarParar] = useState(false);
  const [mostrarFim, setMostrarFim] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const timerAviso = useRef(0);

  const { pergunta, indice, fim } = estado;
  const milhao = ehDoMilhao(indice);
  const v = valores(indice);
  const bloqueadas = ajudasBloqueadas(estado);
  const podeAgir = !fim && (fase === 'escolher' || fase === 'confirmar');

  // Guarda as perguntas vistas na sessão.
  useEffect(() => {
    for (const id of estado.vistas) usadasNaSessao.add(id);
  }, [estado.vistas]);

  const limparTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const depois = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(
    () => () => {
      limparTimers();
      window.clearTimeout(timerAviso.current);
    },
    [],
  );

  const avisar = (texto: string) => {
    window.clearTimeout(timerAviso.current);
    setAviso(texto);
    timerAviso.current = window.setTimeout(() => setAviso(null), 2600);
  };

  const novaPergunta = () => {
    setFase('escolher');
    setEscolhida(null);
    setUniversitarios(null);
    setPlacas(null);
  };

  const reiniciar = useCallback(() => {
    limparTimers();
    setEstado(novoJogo(banco, usadasNaSessao));
    novaPergunta();
    setAjudaAberta(null);
    setPerguntarParar(false);
    setMostrarFim(false);
    setAviso(null);
  }, []);

  /* ----------------------------- Responder ----------------------------- */
  const escolher = (i: number) => {
    if (!podeAgir || estado.eliminadas.includes(i)) return;
    setEscolhida(i);
    setFase('confirmar');
  };

  const confirmar = () => {
    if (escolhida == null || fase !== 'confirmar') return;
    const r = responder(estado, escolhida, banco, usadasNaSessao);
    if (!r) return;
    setFase('suspense');
    depois(SUSPENSE_MS, () => {
      if (r.acertou) {
        setFase('acertou');
        festa(!!r.estado.fim);
        depois(COMEMORACAO_MS, () => {
          setEstado(r.estado);
          if (r.estado.fim) setMostrarFim(true);
          else novaPergunta();
        });
      } else {
        setFase('errou');
        depois(REVELA_ERRO_MS, () => {
          setEstado(r.estado);
          setMostrarFim(true);
        });
      }
    });
  };

  const pensarMais = () => {
    setEscolhida(null);
    setFase('escolher');
  };

  // Teclas 1 a 4 escolhem a alternativa.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (ajudaAberta || perguntarParar || mostrarFim) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) escolher(n - 1);
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });

  /* ----------------------------- Parar ----------------------------- */
  const confirmarParar = () => {
    setPerguntarParar(false);
    const p = parar(estado);
    if (!p) return;
    limparTimers();
    setEstado(p);
    setMostrarFim(true);
    if (p.fim && p.fim.premio > 0) festa(false);
  };

  /* ----------------------------- Ajudas ----------------------------- */
  const fazerPulo = () => {
    if (!podeAgir) return;
    const p = pular(estado, banco, usadasNaSessao);
    if (!p) return;
    setEstado(p);
    novaPergunta();
    avisar(
      p.pulos === 0
        ? 'Pergunta trocada! Acabaram os pulos.'
        : `Pergunta trocada! ${p.pulos === 1 ? 'Resta 1 pulo' : `Restam ${p.pulos} pulos`}.`,
    );
  };

  const abrirAjuda = (ajuda: Ajuda) => {
    if (!podeAgir || !podeUsar(estado, ajuda)) return;
    setEscolhida(null);
    setFase('escolher');
    if (ajuda === 'cartas') {
      const naipes = embaralhar<Naipe>(['copas', 'ouros', 'paus', 'espadas']);
      setCartas(embaralharCartas().map((valor, i) => ({ valor, naipe: naipes[i] })));
      setCartaVirada(null);
    } else {
      const marcado = usarAjuda(estado, ajuda);
      if (!marcado) return;
      setEstado(marcado);
      if (ajuda === 'universitarios') setUniversitarios(respostasUniversitarios(pergunta, estado.eliminadas));
      else setPlacas(porcentagensPlacas(pergunta, estado.eliminadas));
    }
    setAjudaAberta(ajuda);
  };

  const virarCarta = (i: number) => {
    if (cartaVirada != null) return;
    setCartaVirada(i);
  };

  const fecharCartas = () => {
    if (cartaVirada != null) {
      const usado = usarCartas(estado, cartas[cartaVirada].valor);
      if (usado) setEstado(usado);
    }
    setAjudaAberta(null);
  };

  /* ----------------------------- Mensagens ----------------------------- */
  let mensagem: string;
  let tom: TomStatus = 'jogador';
  if (fim) {
    mensagem = fim.motivo === 'milhao' ? 'AMARILDO, VOCÊ É MILIONÁRIO!' : `Você leva ${formatarReais(fim.premio)}`;
    tom = fim.motivo === 'errou' ? 'neutro' : 'acerto';
  } else if (aviso) {
    mensagem = aviso;
    tom = 'aviso';
  } else if (fase === 'confirmar') mensagem = 'Está certo disso?';
  else if (fase === 'suspense') {
    mensagem = 'Será que está certo…?';
    tom = 'bot';
  } else if (fase === 'acertou') {
    mensagem = `Certa resposta! Você ganhou ${formatarReais(v.acertar)}!`;
    tom = 'acerto';
  } else if (fase === 'errou') {
    mensagem = `Que pena! A resposta certa era a ${pergunta.correta + 1}.`;
    tom = 'neutro';
  } else if (milhao) mensagem = 'Pergunta do milhão! Escolha com calma.';
  else mensagem = `Pergunta ${indice + 1} de ${TOTAL_PERGUNTAS}: escolha uma alternativa`;

  const classeAlternativa = (i: number) => {
    const c = [styles.alternativa];
    if (estado.eliminadas.includes(i)) c.push(styles.eliminada);
    if ((fase === 'acertou' || fase === 'errou') && i === pergunta.correta) c.push(styles.certa);
    else if (fase === 'errou' && i === escolhida) c.push(styles.errada);
    else if (i === escolhida) c.push(fase === 'suspense' ? styles.suspense : styles.escolhida);
    return c.join(' ');
  };

  const dicaUniversitarios = (i: number) => universitarios?.filter((r) => r === i).length ?? 0;

  /* ----------------------------- Fim ----------------------------- */
  const premioFinal = fim?.premio ?? 0;
  const certaTexto = `${pergunta.correta + 1}) ${pergunta.alternativas[pergunta.correta]}`;
  let tituloFim = '';
  let fraseFim = '';
  if (fim?.motivo === 'milhao') {
    tituloFim = 'AMARILDO, VOCÊ É MILIONÁRIO!';
    fraseFim = 'Você acertou as 16 perguntas. Que cabeça boa!';
  } else if (fim?.motivo === 'parou') {
    tituloFim = premioFinal > 0 ? 'Muito bem, Amarildo!' : 'Tudo bem, Amarildo!';
    fraseFim =
      premioFinal > 0 ? 'Você parou na hora certa e leva o prêmio para casa!' : 'Você parou antes de começar. Bora tentar de novo?';
  } else if (fim?.motivo === 'errou') {
    tituloFim = 'Não foi dessa vez!';
    fraseFim =
      premioFinal > 0
        ? `A resposta certa era: ${certaTexto}. Mas você leva o prêmio para casa!`
        : `A resposta certa era: ${certaTexto}. Bora a revanche?`;
  }

  return (
    <GameShell titulo="Show do Milhão" aoNovaPartida={reiniciar} emAndamento={!fim} status={<StatusBar mensagem={mensagem} tom={tom} />}>
      <div className={styles.palco}>
        <div className={`${styles.feixe} ${styles.feixe1}`} aria-hidden="true" />
        <div className={`${styles.feixe} ${styles.feixe2}`} aria-hidden="true" />
        <div className={`${styles.feixe} ${styles.feixe3}`} aria-hidden="true" />

        <div className={styles.layout}>
          {/* ----------- Coluna principal ----------- */}
          <div className={styles.principal}>
            <h2 className={styles.titulo}>SHOW DO MILHÃO</h2>

            <AnimatePresence mode="wait">
              <motion.div
                key={pergunta.id}
                className={styles.blocoPergunta}
                initial={reduzir ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className={styles.pergunta}>
                  <span className={styles.numeroPergunta}>{milhao ? 'Pergunta do milhão' : `Pergunta ${indice + 1}`}</span>
                  <p>{pergunta.pergunta}</p>
                </div>

                <div className={styles.alternativas}>
                  {pergunta.alternativas.map((alt, i) => {
                    const eliminada = estado.eliminadas.includes(i);
                    const nUniv = dicaUniversitarios(i);
                    return (
                      <motion.button
                        key={i}
                        type="button"
                        className={classeAlternativa(i)}
                        onClick={() => escolher(i)}
                        disabled={eliminada || !podeAgir}
                        initial={reduzir ? false : { opacity: 0, x: -30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.15 + i * 0.08, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        aria-label={`Alternativa ${i + 1}: ${alt}${eliminada ? ' (eliminada)' : ''}`}
                      >
                        <span className={styles.numero}>{i + 1}</span>
                        <span className={styles.textoAlt}>{alt}</span>
                        <span className={styles.dicas}>
                          {nUniv > 0 && (
                            <span className={styles.dica}>
                              {nUniv} {nUniv === 1 ? 'universitário' : 'universitários'}
                            </span>
                          )}
                          {placas && !eliminada && <span className={styles.dica}>{placas[i]}%</span>}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* ----------- Faixa de baixo: ajudas, valores e parar ----------- */}
            <div className={styles.rodape}>
              <AnimatePresence mode="wait" initial={false}>
                {fase === 'confirmar' ? (
                  <motion.div
                    key="confirmar"
                    className={styles.confirmar}
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.25 }}
                  >
                    <span className={styles.certeza}>Está certo disso?</span>
                    <BigButton variante="destaque" tamanho="normal" onClick={confirmar}>
                      Sim, tenho certeza!
                    </BigButton>
                    <BigButton variante="neutra" tamanho="normal" onClick={pensarMais}>
                      Não, quero pensar mais
                    </BigButton>
                  </motion.div>
                ) : (
                  <motion.div
                    key="ajudas"
                    className={styles.ajudasEValores}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className={`${styles.ajudas} ${bloqueadas && milhao ? styles.ajudasMilhao : ''}`}>
                      <button
                        type="button"
                        className={styles.ajuda}
                        onClick={fazerPulo}
                        disabled={!podeAgir || !podePular(estado)}
                        aria-label={`Pular: ${estado.pulos} restantes`}
                      >
                        <IconeAjuda tipo="pular" />
                        <span>Pular</span>
                        <span className={styles.pulos}>
                          {Array.from({ length: 3 }, (_, i) => (
                            <i key={i} className={i < estado.pulos ? styles.puloCheio : styles.puloVazio} />
                          ))}
                        </span>
                      </button>
                      {(
                        [
                          ['cartas', 'Cartas'],
                          ['universitarios', 'Universitários'],
                          ['placas', 'Placas'],
                        ] as const
                      ).map(([id, nome]) => (
                        <button
                          key={id}
                          type="button"
                          className={`${styles.ajuda} ${estado.usadas[id] ? styles.ajudaUsada : ''}`}
                          onClick={() => abrirAjuda(id)}
                          disabled={!podeAgir || !podeUsar(estado, id)}
                        >
                          <IconeAjuda tipo={id} />
                          <span>{nome}</span>
                        </button>
                      ))}
                      {milhao && !fim && <span className={styles.semAjuda}>Na pergunta do milhão não vale ajuda</span>}
                    </div>

                    <div className={styles.valores}>
                      <div className={`${styles.valor} ${styles.valorErrar}`}>
                        <span>Errar</span>
                        <strong>{formatarReais(v.errar)}</strong>
                      </div>
                      <div className={`${styles.valor} ${styles.valorParar}`}>
                        <span>Parar</span>
                        <strong>{formatarReais(v.parar)}</strong>
                      </div>
                      <div className={`${styles.valor} ${styles.valorAcertar}`}>
                        <span>Acertar</span>
                        <strong>{formatarReais(v.acertar)}</strong>
                      </div>
                    </div>

                    <button type="button" className={styles.parar} onClick={() => setPerguntarParar(true)} disabled={!podeAgir}>
                      <span className={styles.pararTexto}>PARAR</span>
                      <span className={styles.pararValor}>{formatarReais(v.parar)}</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* ----------- Escada de prêmios ----------- */}
          <ol className={styles.escada} aria-label="Escada de prêmios">
            {PREMIOS.map((premio, i) => ({ premio, i }))
              .reverse()
              .map(({ premio, i }) => {
                const atual = i === indice && !fim;
                const passou = i < indice || (fim?.motivo === 'milhao' && i === indice);
                return (
                  <li
                    key={i}
                    className={[
                      styles.degrau,
                      i === 15 ? styles.degrauMilhao : i >= 10 ? styles.degrauDificil : i >= 5 ? styles.degrauMedio : '',
                      atual ? styles.degrauAtual : '',
                      passou ? styles.degrauPassou : '',
                    ].join(' ')}
                    aria-current={atual ? 'step' : undefined}
                  >
                    <span className={styles.degrauNumero}>{i + 1}</span>
                    <span className={styles.degrauValor}>{formatarReais(premio)}</span>
                    {passou && <span className={styles.degrauCheck}>✓</span>}
                  </li>
                );
              })}
          </ol>
        </div>
      </div>

      {/* ----------- Cartas ----------- */}
      <Modal
        aberto={ajudaAberta === 'cartas'}
        titulo={cartaVirada == null ? 'Escolha uma carta' : TEXTO_CARTA[cartas[cartaVirada].valor]}
        largura={820}
        acoes={
          cartaVirada == null ? (
            <BigButton variante="neutra" tamanho="grande" onClick={() => setAjudaAberta(null)}>
              Voltar sem usar
            </BigButton>
          ) : (
            <BigButton variante="destaque" tamanho="grande" onClick={fecharCartas} data-autofoco>
              Continuar
            </BigButton>
          )
        }
      >
        <p className={styles.explicacao}>Rei tira 0 · Ás tira 1 · Dois tira 2 · Três tira 3 alternativas erradas.</p>
        <div className={styles.cartas}>
          {cartas.map((c, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: cartaVirada != null && cartaVirada !== i ? 0.55 : 1, y: 0 }}
              transition={{ delay: i * 0.08, duration: 0.3 }}
            >
              <PlayingCard
                valor={c.valor}
                naipe={c.naipe}
                virada={cartaVirada !== i}
                selecionada={cartaVirada === i}
                tamanho="media"
                onClick={cartaVirada == null ? () => virarCarta(i) : undefined}
                aria-label={cartaVirada === i ? NOME_CARTA[c.valor] : `Carta ${i + 1}, virada para baixo`}
              />
            </motion.div>
          ))}
        </div>
      </Modal>

      {/* ----------- Universitários ----------- */}
      <Modal
        aberto={ajudaAberta === 'universitarios'}
        titulo="Os universitários acham que é…"
        largura={900}
        acoes={
          <BigButton variante="destaque" tamanho="grande" onClick={() => setAjudaAberta(null)} data-autofoco>
            Obrigado!
          </BigButton>
        }
      >
        <div className={styles.universitarios}>
          {universitarios?.map((r, i) => (
            <div key={i} className={styles.universitario}>
              <motion.div
                className={styles.balaoUniv}
                initial={{ opacity: 0, scale: 0.6, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ delay: 0.5 + i * 0.7, duration: 0.35, ease: [0.34, 1.56, 0.64, 1] }}
              >
                Eu acho que é a <strong>{r + 1}</strong>
                <small>{pergunta.alternativas[r]}</small>
              </motion.div>
              <Estudante cor={UNIVERSITARIOS[i].cor} cabelo={UNIVERSITARIOS[i].cabelo} />
              <span className={styles.nomeUniv}>{UNIVERSITARIOS[i].nome}</span>
            </div>
          ))}
        </div>
      </Modal>

      {/* ----------- Placas ----------- */}
      <Modal
        aberto={ajudaAberta === 'placas'}
        titulo="A plateia levantou as placas!"
        largura={900}
        acoes={
          <BigButton variante="destaque" tamanho="grande" onClick={() => setAjudaAberta(null)} data-autofoco>
            Obrigado!
          </BigButton>
        }
      >
        {placas && (
          <>
            <div className={styles.plateia}>
              {embaralhar(
                placas.flatMap((pct, i) => Array.from({ length: Math.round(pct / 10) }, () => i + 1)),
                () => 0.37,
              )
                .slice(0, 12)
                .map((n, k) => (
                  <Pessoa key={k} numero={n} cor={['#ED7933', '#0063C8', '#1E8449', '#C93C3C'][k % 4]} atraso={0.1 + k * 0.06} />
                ))}
            </div>
            <div className={styles.grafico}>
              {placas.map((pct, i) => (
                <div key={i} className={styles.colunaGrafico}>
                  <span className={styles.pct}>{pct}%</span>
                  <div className={styles.trilho}>
                    <motion.div
                      className={styles.barraGrafico}
                      initial={{ height: 0 }}
                      animate={{ height: `${pct}%` }}
                      transition={{ delay: 0.9 + i * 0.12, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                  <span className={styles.rotuloGrafico}>{i + 1}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </Modal>

      <ConfirmDialog
        aberto={perguntarParar}
        titulo="Quer parar?"
        mensagem={`Você para agora e leva ${formatarReais(v.parar)} para casa.`}
        textoConfirmar="Sim, quero parar"
        textoCancelar="Continuar jogando"
        varianteConfirmar="destaque"
        aoConfirmar={confirmarParar}
        aoCancelar={() => setPerguntarParar(false)}
      />

      {/* ----------- Fim de jogo ----------- */}
      <Modal
        aberto={mostrarFim && !!fim}
        titulo={<span className={fim?.motivo === 'milhao' ? styles.tituloMilionario : undefined}>{tituloFim}</span>}
        largura={820}
        acoes={
          <>
            <BigButton variante="destaque" tamanho="grande" onClick={reiniciar} data-autofoco>
              Jogar de novo
            </BigButton>
            <BigButton variante="primaria" tamanho="grande" onClick={() => navigate('/')}>
              Voltar ao início
            </BigButton>
          </>
        }
      >
        <div className={styles.fim}>
          {quantidadeDeOuro(premioFinal) > 0 && <BarrasDeOuro quantidade={quantidadeDeOuro(premioFinal)} />}
          <motion.strong
            className={styles.premioFinal}
            initial={reduzir ? false : { scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
          >
            {formatarReais(premioFinal)}
          </motion.strong>
          <p className={styles.fraseFim}>{fraseFim}</p>
        </div>
      </Modal>
    </GameShell>
  );
}

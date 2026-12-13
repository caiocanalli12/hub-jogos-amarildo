import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import confetti from 'canvas-confetti';
import { GameShell } from '../../components/GameShell';
import { BigButton } from '../../components/BigButton';
import { StatusBar, type TomStatus } from '../../components/StatusBar';
import { Modal } from '../../components/Modal';
import {
  RODADAS,
  TOTAL_MALETAS,
  VALORES,
  abrirMaleta,
  decidirTroca,
  ehValorAlto,
  escolherMinha,
  faltamNaRodada,
  formatarReais,
  naoTopar,
  novoJogo,
  outraMaleta,
  podeAbrir,
  simularContinuacao,
  topar,
  valorDa,
  type Estado,
} from './logic';
import styles from './TopaOuNaoTopa.module.css';

const REVELA_MS = 750;
const ESPERA_BANCA_MS = 1100;
const TOCANDO_MS = 1600;

const CORES_CONFETE = ['#2828BC', '#0063C8', '#C0D6FA', '#ED7933', '#F7F1E3'];

function festa() {
  const base = { colors: CORES_CONFETE, zIndex: 2000, disableForReducedMotion: true } as const;
  confetti({ ...base, particleCount: 160, spread: 110, startVelocity: 48, origin: { y: 0.6 } });
  window.setTimeout(() => {
    confetti({ ...base, particleCount: 60, angle: 60, spread: 70, origin: { x: 0, y: 0.7 } });
    confetti({ ...base, particleCount: 60, angle: 120, spread: 70, origin: { x: 1, y: 0.7 } });
  }, 350);
}

/* ----------------------------- Maleta ----------------------------- */
interface MaletaProps {
  numero: number;
  valor?: number;
  aberta?: boolean;
  grande?: boolean;
  clicavel?: boolean;
  destaque?: boolean;
  /** Liga a animação de "voar" do grid até o pedestal. */
  voar?: boolean;
  onClick?: () => void;
}

function Maleta({ numero, valor, aberta = false, grande = false, clicavel = false, destaque = false, voar = false, onClick }: MaletaProps) {
  const reduzir = useReducedMotion();
  const alto = valor != null && ehValorAlto(valor);
  return (
    <motion.button
      type="button"
      layoutId={voar ? `maleta-${numero}` : undefined}
      className={[
        styles.maleta,
        grande ? styles.maletaGrande : '',
        aberta ? styles.maletaAberta : '',
        destaque ? styles.maletaDestaque : '',
      ].join(' ')}
      onClick={onClick}
      disabled={!clicavel}
      aria-label={aberta && valor != null ? `Maleta ${numero}, aberta: ${formatarReais(valor)}` : `Maleta ${numero}`}
      whileHover={clicavel && !reduzir ? { y: -5 } : undefined}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
    >
      <span className={styles.alca} aria-hidden="true" />
      <span className={styles.corpo}>
        <motion.span
          className={styles.tampa}
          initial={false}
          animate={aberta ? { rotateX: 70, y: '-55%', opacity: 0.85 } : { rotateX: 0, y: '0%', opacity: 1 }}
          transition={{ duration: reduzir ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
        />
        <AnimatePresence initial={false}>
          {aberta && valor != null ? (
            <motion.span
              key="valor"
              className={`${styles.valorMaleta} ${alto ? styles.valorAlto : styles.valorBaixo}`}
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: reduzir ? 0 : 0.2, duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
            >
              {formatarReais(valor)}
            </motion.span>
          ) : (
            <span key="numero" className={styles.placa}>
              {numero}
            </span>
          )}
        </AnimatePresence>
      </span>
    </motion.button>
  );
}

/* ----------------------------- Telefone da Banca ----------------------------- */
function Telefone({ tocando }: { tocando: boolean }) {
  const reduzir = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 160 130"
      className={styles.telefone}
      aria-hidden="true"
      animate={tocando && !reduzir ? { rotate: [0, -9, 9, -9, 9, -6, 6, 0] } : { rotate: 0 }}
      transition={tocando ? { duration: 0.9, repeat: Infinity, repeatDelay: 0.25 } : { duration: 0.2 }}
    >
      {/* corpo */}
      <path
        d="M30 70 Q 34 52 56 50 L 104 50 Q 126 52 130 70 L 142 116 Q 143 124 134 124 L 26 124 Q 17 124 18 116 Z"
        fill="#C93C3C"
        stroke="#14164A"
        strokeWidth="5"
      />
      <circle cx="80" cy="90" r="22" fill="#FFFDF8" stroke="#14164A" strokeWidth="4" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <circle key={i} cx={80 + Math.cos(a) * 14} cy={90 + Math.sin(a) * 14} r="3.6" fill="#14164A" />;
      })}
      <circle cx="80" cy="90" r="5" fill="#ED7933" />
      {/* gancho e fone */}
      <motion.g animate={tocando && !reduzir ? { y: [0, -6, 0] } : { y: 0 }} transition={{ duration: 0.3, repeat: tocando ? Infinity : 0 }}>
        <path
          d="M14 34 Q 10 18 30 16 L 130 16 Q 150 18 146 34 L 138 44 Q 132 48 126 42 L 120 32 L 40 32 L 34 42 Q 28 48 22 44 Z"
          fill="#C93C3C"
          stroke="#14164A"
          strokeWidth="5"
          strokeLinejoin="round"
        />
      </motion.g>
      {tocando && (
        <g stroke="#ED7933" strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M6 70 q -6 -10 0 -20" />
          <path d="M154 70 q 6 -10 0 -20" />
        </g>
      )}
    </motion.svg>
  );
}

/* ----------------------------- Painel de valores ----------------------------- */
function PainelValores({ valores, revelados, lado }: { valores: readonly number[]; revelados: Set<number>; lado: 'baixo' | 'alto' }) {
  return (
    <ul
      className={`${styles.painel} ${lado === 'alto' ? styles.painelAlto : styles.painelBaixo}`}
      aria-label={lado === 'alto' ? 'Valores maiores' : 'Valores menores'}
    >
      {valores.map((v) => {
        const saiu = revelados.has(v);
        return (
          <li key={v} className={`${styles.linhaValor} ${saiu ? styles.linhaSaiu : ''}`}>
            <span>{formatarReais(v)}</span>
            <motion.i
              className={styles.risco}
              initial={false}
              animate={{ scaleX: saiu ? 1 : 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              aria-hidden="true"
            />
          </li>
        );
      })}
    </ul>
  );
}

/* ============================================================================ */

export default function TopaOuNaoTopa() {
  const navigate = useNavigate();
  const reduzir = useReducedMotion();
  const [estado, setEstado] = useState<Estado>(() => novoJogo());
  const [revelando, setRevelando] = useState<number | null>(null);
  const [bancaAberta, setBancaAberta] = useState(false);
  const [tocando, setTocando] = useState(false);
  const [mostrarFim, setMostrarFim] = useState(false);
  const [passoFim, setPassoFim] = useState(0);
  const timers = useRef<number[]>([]);

  const { fase, minha, abertas, fim } = estado;

  const depois = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  const limparTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => () => limparTimers(), []);

  const reiniciar = useCallback(() => {
    limparTimers();
    setEstado(novoJogo());
    setRevelando(null);
    setBancaAberta(false);
    setTocando(false);
    setMostrarFim(false);
    setPassoFim(0);
  }, []);

  const revelados = useMemo(() => new Set(abertas.map((n) => valorDa(estado, n))), [abertas, estado]);
  // Na final, os valores das duas últimas maletas também aparecem riscados.
  const reveladosPainel = useMemo(() => {
    if (!fim || !mostrarFim) return revelados;
    return new Set(VALORES);
  }, [fim, mostrarFim, revelados]);

  /* ----------------------------- Ações ----------------------------- */
  const abrirFim = () => {
    setPassoFim(0);
    setMostrarFim(true);
    depois(1300, () => setPassoFim(1));
    depois(2400, () => setPassoFim(2));
  };

  const clicarMaleta = (n: number) => {
    if (revelando != null) return;
    if (fase === 'escolher') {
      const e = escolherMinha(estado, n);
      if (e) setEstado(e);
      return;
    }
    const e = abrirMaleta(estado, n);
    if (!e) return;
    setEstado(e);
    setRevelando(n);
    depois(REVELA_MS, () => setRevelando(null));
    if (e.fase === 'proposta') {
      depois(ESPERA_BANCA_MS, () => {
        setBancaAberta(true);
        setTocando(true);
        depois(TOCANDO_MS, () => setTocando(false));
      });
    }
  };

  const fazerTopo = () => {
    const e = topar(estado);
    if (!e) return;
    setBancaAberta(false);
    setEstado(e);
    festa();
    abrirFim();
  };

  const fazerNaoTopo = () => {
    const e = naoTopar(estado);
    if (!e) return;
    setBancaAberta(false);
    setEstado(e);
  };

  const escolherTroca = (trocar: boolean) => {
    const e = decidirTroca(estado, trocar);
    if (!e || !e.fim) return;
    setEstado(e);
    const f = e.fim;
    if (f.tipo !== 'topou' && f.premio >= Math.max(f.valorDaMinha, f.valorDaOutra)) depois(1300, festa);
    abrirFim();
  };

  /* ----------------------------- Mensagem fixa ----------------------------- */
  const faltam = faltamNaRodada(estado);
  let mensagem: string;
  let tom: TomStatus = 'jogador';
  if (fase === 'escolher') mensagem = 'Escolha a SUA maleta: clique numa delas';
  else if (fase === 'abrir') mensagem = faltam === 1 ? 'Abra mais 1 maleta' : `Abra mais ${faltam} maletas`;
  else if (fase === 'proposta') {
    mensagem = 'A Banca está ligando!';
    tom = 'aviso';
  } else if (fase === 'troca') {
    mensagem = 'Última decisão: ficar com a sua maleta ou trocar?';
    tom = 'aviso';
  } else {
    mensagem = `Você leva ${formatarReais(fim?.premio ?? 0)}`;
    tom = 'acerto';
  }

  const outra = outraMaleta(estado);
  const simulacao = useMemo(() => (fim?.tipo === 'topou' ? simularContinuacao(estado) : null), [fim, estado]);

  /* ----------------------------- Fim ----------------------------- */
  let tituloFim = '';
  let fraseFim = '';
  if (fim) {
    const ganhouDaBanca =
      fim.tipo === 'topou' ? fim.premio >= fim.valorDaMinha : fim.premio >= Math.max(fim.valorDaMinha, fim.valorDaOutra);
    tituloFim =
      fim.tipo === 'topou' ? 'Você topou, Amarildo!' : ganhouDaBanca ? 'Você venceu, Amarildo!' : 'Não foi dessa vez! Bora a revanche?';
    if (fim.tipo === 'topou')
      fraseFim = ganhouDaBanca ? 'Você foi mais esperto que a Banca!' : 'A sua maleta tinha mais, mas o prêmio é seu!';
    else if (fim.tipo === 'ficou')
      fraseFim = ganhouDaBanca ? 'Ficou com a sua e acertou em cheio!' : 'Ficou com a sua maleta. O prêmio é seu!';
    else fraseFim = ganhouDaBanca ? 'Trocou e acertou em cheio!' : 'Trocou de maleta. O prêmio é seu!';
  }

  const rodadaTexto = fase === 'escolher' ? '' : `Rodada ${Math.min(estado.rodada + 1, RODADAS.length)} de ${RODADAS.length}`;

  return (
    <GameShell
      titulo="Topa ou Não Topa"
      aoNovaPartida={reiniciar}
      emAndamento={minha != null && !fim}
      status={<StatusBar mensagem={mensagem} tom={tom} />}
    >
      <div className={styles.estudio}>
        <div className={`${styles.luz} ${styles.luz1}`} aria-hidden="true" />
        <div className={`${styles.luz} ${styles.luz2}`} aria-hidden="true" />

        <LayoutGroup>
          <div className={styles.layout}>
            <PainelValores valores={VALORES.slice(0, 13)} revelados={reveladosPainel} lado="baixo" />

            <div className={styles.centro}>
              <div className={styles.grade}>
                {Array.from({ length: TOTAL_MALETAS }, (_, i) => i + 1).map((n) => {
                  if (n === minha) return <div key={n} className={styles.vaga} aria-hidden="true" />;
                  const aberta = abertas.includes(n);
                  const clicavel = !fim && revelando == null && (fase === 'escolher' || podeAbrir(estado, n));
                  return (
                    <motion.div
                      key={n}
                      className={styles.celula}
                      initial={reduzir ? false : { opacity: 0, y: 20 }}
                      animate={{ opacity: aberta && revelando !== n ? 0.42 : 1, y: 0 }}
                      transition={{ delay: aberta ? 0 : Math.min(n * 0.02, 0.5), duration: 0.35 }}
                    >
                      <Maleta
                        numero={n}
                        valor={valorDa(estado, n)}
                        aberta={aberta}
                        clicavel={clicavel}
                        voar
                        onClick={() => clicarMaleta(n)}
                      />
                    </motion.div>
                  );
                })}
              </div>

              <div className={styles.base}>
                <div className={styles.info}>
                  {rodadaTexto && <span className={styles.rodada}>{rodadaTexto}</span>}
                  {estado.recusadas.length > 0 && (
                    <span className={styles.recusadas}>
                      Última proposta: <strong>{formatarReais(estado.recusadas[estado.recusadas.length - 1])}</strong>
                    </span>
                  )}
                </div>

                <div className={styles.pedestal}>
                  <span className={styles.rotuloPedestal}>Sua maleta</span>
                  <div className={styles.lugar}>
                    {minha != null ? (
                      <Maleta
                        numero={minha}
                        valor={valorDa(estado, minha)}
                        aberta={!!fim && mostrarFim && passoFim >= 1}
                        grande
                        destaque
                        voar
                      />
                    ) : (
                      <span className={styles.lugarVazio}>?</span>
                    )}
                  </div>
                  <div className={styles.coluna} aria-hidden="true" />
                </div>

                <div className={styles.info} />
              </div>
            </div>

            <PainelValores valores={VALORES.slice(13)} revelados={reveladosPainel} lado="alto" />
          </div>
        </LayoutGroup>
      </div>

      {/* ----------- A Banca ----------- */}
      <Modal
        aberto={bancaAberta && fase === 'proposta'}
        titulo={tocando ? 'Trim, trim… A Banca está ligando!' : 'A proposta da Banca'}
        largura={760}
      >
        <div className={styles.banca}>
          <Telefone tocando={tocando} />
          <AnimatePresence>
            {!tocando && estado.proposta != null && (
              <motion.div
                className={styles.proposta}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
              >
                <span>A Banca oferece</span>
                <strong>{formatarReais(estado.proposta)}</strong>
                <span>pela sua maleta. Topa?</span>
              </motion.div>
            )}
          </AnimatePresence>
          {!tocando && (
            <motion.div
              className={styles.botoesBanca}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.3 }}
            >
              <button type="button" className={`${styles.botaoGigante} ${styles.topo}`} onClick={fazerTopo} data-autofoco>
                TOPO!
              </button>
              <button type="button" className={`${styles.botaoGigante} ${styles.naoTopo}`} onClick={fazerNaoTopo}>
                NÃO TOPO!
              </button>
            </motion.div>
          )}
        </div>
      </Modal>

      {/* ----------- Ficar ou trocar ----------- */}
      <Modal aberto={fase === 'troca'} titulo="Quer ficar com a sua maleta ou trocar pela outra?" largura={760}>
        {minha != null && outra != null && (
          <div className={styles.troca}>
            <div className={styles.opcaoTroca}>
              <span className={styles.rotuloTroca}>A sua</span>
              <Maleta numero={minha} grande destaque />
              <BigButton variante="primaria" tamanho="grande" onClick={() => escolherTroca(false)} data-autofoco>
                Fico com a minha
              </BigButton>
            </div>
            <span className={styles.ou}>ou</span>
            <div className={styles.opcaoTroca}>
              <span className={styles.rotuloTroca}>A outra</span>
              <Maleta numero={outra} grande />
              <BigButton variante="destaque" tamanho="grande" onClick={() => escolherTroca(true)}>
                Quero trocar
              </BigButton>
            </div>
          </div>
        )}
      </Modal>

      {/* ----------- Fim ----------- */}
      <Modal
        aberto={mostrarFim && !!fim}
        titulo={tituloFim}
        largura={780}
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
        {fim && (
          <div className={styles.fim}>
            <span className={styles.leva}>{fim.tipo === 'topou' ? 'Você topou e leva' : 'Você leva'}</span>
            <motion.strong
              className={styles.premio}
              initial={reduzir ? false : { scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.15, duration: 0.45, ease: [0.34, 1.56, 0.64, 1] }}
            >
              {formatarReais(fim.premio)}
            </motion.strong>

            {fim.tipo === 'topou' ? (
              <>
                {passoFim >= 1 && (
                  <motion.p className={styles.revela} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                    Na sua maleta tinha:{' '}
                    <strong className={ehValorAlto(fim.valorDaMinha) ? styles.txtAlto : styles.txtBaixo}>
                      {formatarReais(fim.valorDaMinha)}
                    </strong>
                  </motion.p>
                )}
                {passoFim >= 2 && simulacao && (
                  <motion.p className={styles.simulacao} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                    Se você tivesse continuado…{' '}
                    {simulacao.tipo === 'proposta'
                      ? `a próxima proposta seria de ${formatarReais(simulacao.valor)}.`
                      : `e ficado com a sua maleta, levaria ${formatarReais(simulacao.valor)}.`}
                  </motion.p>
                )}
              </>
            ) : (
              passoFim >= 1 && (
                <motion.div className={styles.duas} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <div className={styles.abertaFinal}>
                    <span>Sua maleta (nº {minha})</span>
                    <strong className={ehValorAlto(fim.valorDaMinha) ? styles.txtAlto : styles.txtBaixo}>
                      {formatarReais(fim.valorDaMinha)}
                    </strong>
                  </div>
                  <div className={styles.abertaFinal}>
                    <span>A outra (nº {fim.outra})</span>
                    <strong className={ehValorAlto(fim.valorDaOutra) ? styles.txtAlto : styles.txtBaixo}>
                      {formatarReais(fim.valorDaOutra)}
                    </strong>
                  </div>
                </motion.div>
              )
            )}
            {passoFim >= 2 && (
              <motion.p className={styles.frase} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {fraseFim}
              </motion.p>
            )}
          </div>
        )}
      </Modal>
    </GameShell>
  );
}

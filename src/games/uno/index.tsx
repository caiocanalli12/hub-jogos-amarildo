import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { GameShell } from '../../components/GameShell';
import { BigButton } from '../../components/BigButton';
import { FeltTable } from '../../components/FeltTable';
import { StatusBar, type TomStatus } from '../../components/StatusBar';
import { ResultOverlay } from '../../components/ResultOverlay';
import { Modal } from '../../components/Modal';
import { Retrato } from '../../components/Retrato';
import { SpeechBubble } from '../../components/SpeechBubble';
import { useClickOrDrag } from '../../hooks/useClickOrDrag';
import { useBotTurn } from '../../hooks/useBotTurn';
import { decidirAcao } from './ai';
import {
  CORES,
  NOME_COR,
  cartasJogaveis,
  comprar,
  dizerUno,
  ehCoringa,
  esqueceuUno,
  jogar,
  multarUno,
  novaPartida,
  passar,
  podeComprar,
  podeDizerUno,
  podeJogar,
  topo,
  type Carta,
  type Cor,
  type Estado,
  type Lado,
} from './logic';
import { COR_HEX, UnoCard, nomeDaCarta } from './UnoCard';
import styles from './Uno.module.css';

type Fala = { texto: string; tipo: 'normal' | 'grito' } | null;
type Efeito = { tipo: 'pular' | 'inverter'; chave: number } | null;

const ALTURA_MAO = 'clamp(130px, 24vh, 250px)';
const ALTURA_MESA = 'clamp(110px, 19vh, 210px)';
const ALTURA_CAIO = 'clamp(58px, 9vh, 96px)';

/** Leque: quanto cada carta se sobrepõe e gira, conforme o tamanho da mão. */
function leque(i: number, n: number): CSSProperties {
  const sobreposicao = n <= 1 ? 0 : Math.min(0.8, Math.max(-0.08, 1 - 6.8 / (n - 1)));
  const meio = (n - 1) / 2;
  const passo = Math.min(3, 30 / Math.max(n, 1));
  const desvio = i - meio;
  // Curva do leque: no máximo ~22px de queda nas pontas, para nada sair da mesa.
  const queda = meio > 0 ? 22 * (desvio / meio) ** 2 : 0;
  return {
    marginLeft: i === 0 ? 0 : `calc(var(--altura-uno) * 5 / 7 * ${-sobreposicao})`,
    transform: `translateY(${queda.toFixed(1)}px) rotate(${desvio * passo}deg)`,
  };
}

const ORDEM_TIPO = { numero: 0, pular: 1, inverter: 2, mais2: 3, coringa: 4, mais4: 5 } as const;

/** Mão arrumada por cor e número: fica mais fácil achar a carta. */
function arrumar(mao: Carta[]): Carta[] {
  const cor = (c: Carta) => (c.cor ? CORES.indexOf(c.cor) : CORES.length);
  return [...mao].sort((a, b) => cor(a) - cor(b) || ORDEM_TIPO[a.tipo] - ORDEM_TIPO[b.tipo] || (a.numero ?? 0) - (b.numero ?? 0));
}

/** Pequena rotação fixa de cada carta da pilha (para parecer jogada à mão). */
function giroDaPilha(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return (Math.abs(h) % 17) - 8;
}

function IconeEfeito({ tipo }: { tipo: 'pular' | 'inverter' }) {
  return (
    <svg viewBox="-1.2 -1.2 2.4 2.4" width="100%" height="100%" aria-hidden="true">
      <circle r="1.12" fill="#FFFDF8" stroke="#14164A" strokeWidth="0.08" />
      {tipo === 'pular' ? (
        <g stroke="#ED7933" strokeWidth="0.22" fill="none" strokeLinecap="round">
          <circle r="0.7" />
          <line x1="-0.5" y1="0.5" x2="0.5" y2="-0.5" />
        </g>
      ) : (
        <g fill="#ED7933" stroke="#14164A" strokeWidth="0.06" strokeLinejoin="round">
          <path d="M -0.75 -0.5 L 0.3 -0.5 L 0.3 -0.78 L 0.82 -0.3 L 0.3 0.18 L 0.3 -0.1 L -0.75 -0.1 Z" />
          <path d="M 0.75 0.5 L -0.3 0.5 L -0.3 0.78 L -0.82 0.3 L -0.3 -0.18 L -0.3 0.1 L 0.75 0.1 Z" />
        </g>
      )}
    </svg>
  );
}

export default function Uno() {
  const [estado, setEstado] = useState<Estado>(() => novaPartida());
  const [corPendente, setCorPendente] = useState<string | null>(null);
  const [fala, setFala] = useState<Fala>(null);
  const [efeito, setEfeito] = useState<Efeito>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [mostrarFim, setMostrarFim] = useState(false);
  const [tremores, setTremores] = useState<Record<string, number>>({});
  const [inicio, setInicio] = useState(0);
  const timerFala = useRef(0);
  const timerAviso = useRef(0);
  const timerEfeito = useRef(0);
  /** Quem jogou cada carta da pilha (para a carta voar do lado certo). */
  const quemJogou = useRef(new Map<string, Lado>());

  const vencedor = estado.vencedor;
  const minhaVez = estado.vez === 'jogador' && !vencedor;

  const falar = (texto: string, tipo: 'normal' | 'grito' = 'normal', ms = 1800) => {
    window.clearTimeout(timerFala.current);
    setFala({ texto, tipo });
    timerFala.current = window.setTimeout(() => setFala(null), ms);
  };
  const avisar = (texto: string, ms = 2600) => {
    window.clearTimeout(timerAviso.current);
    setAviso(texto);
    timerAviso.current = window.setTimeout(() => setAviso(null), ms);
  };
  useEffect(
    () => () => {
      window.clearTimeout(timerFala.current);
      window.clearTimeout(timerAviso.current);
      window.clearTimeout(timerEfeito.current);
    },
    [],
  );

  const reiniciar = useCallback(() => {
    quemJogou.current.clear();
    setEstado(novaPartida());
    setCorPendente(null);
    setFala(null);
    setEfeito(null);
    setAviso(null);
    setMostrarFim(false);
    setInicio((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!vencedor) return;
    const t = window.setTimeout(() => setMostrarFim(true), 1100);
    return () => window.clearTimeout(t);
  }, [vencedor]);

  // Monte acabou: avisa que a pilha virou um novo monte.
  const reembaralhosAntes = useRef(0);
  useEffect(() => {
    if (estado.reembaralhos > reembaralhosAntes.current) avisar('O monte acabou: a pilha foi embaralhada e virou um novo monte.', 3200);
    reembaralhosAntes.current = estado.reembaralhos;
  }, [estado.reembaralhos]);

  /** Aplica uma jogada e mostra os efeitos (ícone girando, UNO do Caio…). */
  const aplicarJogada = (antes: Estado, lado: Lado, cartaId: string, cor?: Cor): boolean => {
    const carta = antes.maos[lado].find((c) => c.id === cartaId);
    let novo = jogar(antes, lado, cartaId, cor);
    if (!novo || !carta) return false;
    quemJogou.current.set(carta.id, lado);
    if ((carta.tipo === 'pular' || carta.tipo === 'inverter') && !novo.vencedor) {
      window.clearTimeout(timerEfeito.current);
      setEfeito({ tipo: carta.tipo, chave: Date.now() });
      timerEfeito.current = window.setTimeout(() => setEfeito(null), 1000);
    }
    if (lado === 'caio') {
      if (novo.maos.caio.length === 1) {
        novo = dizerUno(novo, 'caio') ?? novo;
        falar('UNO!', 'grito', 2200);
      } else if (ehCoringa(carta) && cor) {
        falar(`Escolho ${NOME_COR[cor].toLowerCase()}!`);
      } else if (carta.tipo === 'pular' || carta.tipo === 'inverter') {
        falar('Jogo de novo!');
      }
    }
    setEstado(novo);
    return true;
  };

  /* ----------------------------- Bot Caio ----------------------------- */
  // Se o Amarildo ficou com 1 carta sem dizer UNO, o Caio espera ~2s antes de começar.
  const janelaUno = esqueceuUno(estado, 'jogador');
  const { pensando } = useBotTurn({
    ativo: estado.vez === 'caio' && !vencedor,
    chave: estado,
    atrasoMin: janelaUno ? 1900 : undefined,
    atrasoMax: janelaUno ? 2300 : undefined,
    jogar: () => {
      if (esqueceuUno(estado, 'jogador')) {
        const m = multarUno(estado, 'jogador');
        if (m) {
          falar('Você esqueceu de dizer UNO! Compra 2 😄', 'normal', 3200);
          setEstado(m.estado);
          return;
        }
      }
      const acao = decidirAcao(estado);
      if (!acao) return;
      if (acao.tipo === 'jogar') aplicarJogada(estado, 'caio', acao.cartaId, acao.cor);
      else if (acao.tipo === 'passar') {
        falar('Passo a vez.');
        setEstado(passar(estado, 'caio') ?? estado);
      } else {
        const r = comprar(estado, 'caio');
        if (!r) return;
        if (r.pagouAcumulo) falar(`Ai! Comprei ${r.cartas.length}.`);
        setEstado(r.estado);
      }
    },
  });

  /* ----------------------------- Amarildo ----------------------------- */
  const tremer = (id: string) => setTremores((t) => ({ ...t, [id]: (t[id] ?? 0) + 1 }));

  const jogarMinha = (cartaId: string) => {
    if (!minhaVez || corPendente) return;
    const carta = estado.maos.jogador.find((c) => c.id === cartaId);
    if (!carta) return;
    if (!podeJogar(estado, 'jogador', cartaId)) {
      tremer(`m${cartaId}`);
      if (estado.comprada) avisar('Agora só dá para jogar a carta que você comprou.');
      else if (estado.acumulado > 0)
        avisar(
          estado.tipoAcumulo === 'mais4'
            ? `Só um +4 responde. Ou compre ${estado.acumulado}.`
            : `Só +2 ou +4 respondem. Ou compre ${estado.acumulado}.`,
        );
      else avisar(`Essa não serve. Jogue ${NOME_COR[estado.corAtual].toLowerCase()}, o mesmo número ou símbolo.`);
      return;
    }
    if (ehCoringa(carta)) {
      setCorPendente(cartaId);
      return;
    }
    aplicarJogada(estado, 'jogador', cartaId);
  };

  const escolherCor = (cor: Cor) => {
    if (!corPendente) return;
    const id = corPendente;
    setCorPendente(null);
    aplicarJogada(estado, 'jogador', id, cor);
  };

  const comprarMinha = () => {
    if (!minhaVez || corPendente) return;
    if (!podeComprar(estado, 'jogador')) {
      if (!estado.comprada) avisar('Você tem carta que serve! Ela está brilhando.');
      return;
    }
    cd.cancelar();
    const r = comprar(estado, 'jogador');
    if (!r) return;
    if (r.pagouAcumulo) avisar(`Você comprou ${r.cartas.length} cartas.`);
    else if (!r.estado.comprada) avisar('A carta comprada não serve. Vez do Caio.');
    setEstado(r.estado);
  };

  const passarMinha = () => {
    const p = passar(estado, 'jogador');
    if (p) setEstado(p);
  };

  const unoMinha = () => {
    const d = dizerUno(estado, 'jogador');
    if (d) setEstado(d);
  };

  const cd = useClickOrDrag({
    desativado: !minhaVez || !!corPendente,
    destinosValidos: (o) => (podeJogar(estado, 'jogador', o.slice(1)) ? ['pilha'] : []),
    aoMover: (o) => jogarMinha(o.slice(1)),
    aoInvalido: (o) => jogarMinha(o.slice(1)),
    aoClicarSelecionado: (o) => jogarMinha(o.slice(1)),
  });

  /* ----------------------------- Mensagens ----------------------------- */
  const jogaveis = minhaVez ? new Set(cartasJogaveis(estado, 'jogador').map((c) => c.id)) : new Set<string>();
  const posoComprar = podeComprar(estado, 'jogador');
  const compradaMinha = estado.comprada?.lado === 'jogador' ? estado.comprada.cartaId : null;
  const unoPulsando = podeDizerUno(estado, 'jogador');

  let mensagem: string;
  let tom: TomStatus = 'neutro';
  if (vencedor) {
    mensagem = vencedor === 'jogador' ? 'Você venceu, Amarildo!' : 'Não foi dessa vez! Bora a revanche?';
    tom = vencedor === 'jogador' ? 'acerto' : 'neutro';
  } else if (aviso) {
    mensagem = aviso;
    tom = 'aviso';
  } else if (corPendente) {
    mensagem = 'Escolha uma cor';
    tom = 'jogador';
  } else if (minhaVez) {
    tom = 'jogador';
    if (compradaMinha) mensagem = 'A carta comprada serve! Jogue ou passe a vez';
    else if (estado.acumulado > 0)
      mensagem =
        jogaveis.size > 0
          ? `+${estado.acumulado} acumulado! Responda com ${estado.tipoAcumulo === 'mais4' ? '+4' : '+2 ou +4'} ou compre`
          : `+${estado.acumulado} acumulado! Clique no monte para comprar`;
    else if (jogaveis.size === 0) mensagem = 'Nenhuma carta serve: clique no monte para comprar';
    else if (unoPulsando && estado.maos.jogador.length === 2) mensagem = 'Sua vez! Não esqueça de apertar UNO!';
    else mensagem = 'Sua vez!';
  } else {
    mensagem = janelaUno ? 'Aperte UNO! depressa!' : 'Vez do Caio';
    tom = janelaUno ? 'aviso' : 'bot';
  }

  const balao: { texto: string; tipo: 'normal' | 'grito' | 'pensando' } | null =
    fala ?? (pensando && !janelaUno ? { texto: 'Caio está pensando…', tipo: 'pensando' } : null);

  const pilha = estado.descarte.slice(-4);
  const cartaTopo = topo(estado);
  const n = estado.maos.jogador.length;

  return (
    <GameShell titulo="Uno" aoNovaPartida={reiniciar} emAndamento={!vencedor} status={<StatusBar mensagem={mensagem} tom={tom} />}>
      <FeltTable compacta>
        <div className={styles.mesa}>
          {/* ----------- Caio em cima ----------- */}
          <div className={styles.linhaCaio}>
            <div className={styles.retrato}>
              <Retrato quem="caio" tamanho={76} ativo={estado.vez === 'caio' && !vencedor} />
            </div>
            <div className={styles.caio}>
              <div className={styles.maoCaio} aria-label={`O Caio tem ${estado.maos.caio.length} cartas`}>
                {estado.maos.caio.map((c, i) => (
                  <motion.div
                    key={c.id}
                    className={styles.cartaCaio}
                    style={{ marginLeft: i === 0 ? 0 : `calc(${ALTURA_CAIO} * 5 / 7 * ${estado.maos.caio.length > 10 ? -0.7 : -0.5})` }}
                    initial={{ opacity: 0, y: 60, scale: 0.8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <UnoCard carta={null} altura={ALTURA_CAIO} />
                  </motion.div>
                ))}
              </div>
              <span className={styles.contagem}>
                {estado.maos.caio.length} {estado.maos.caio.length === 1 ? 'carta' : 'cartas'}
              </span>
              <div className={`${styles.balao} ${balao?.tipo === 'grito' ? styles.balaoGrande : ''}`}>
                <SpeechBubble texto={balao?.texto} tipo={balao?.tipo} lado="esquerda" />
              </div>
            </div>
          </div>

          {/* ----------- Centro: monte, pilha, cor e UNO ----------- */}
          <div className={styles.centro}>
            <div className={styles.ladoMonte}>
              <button
                type="button"
                className={`${styles.monte} ${minhaVez && posoComprar ? styles.monteAtivo : ''}`}
                onClick={comprarMinha}
                disabled={!minhaVez}
                aria-label={estado.acumulado > 0 ? `Comprar ${estado.acumulado} cartas do monte` : 'Comprar uma carta do monte'}
              >
                <UnoCard carta={null} altura={ALTURA_MESA} className={styles.monteFundo} />
                <UnoCard carta={null} altura={ALTURA_MESA} />
              </button>
              <span className={styles.rotulo}>
                {minhaVez && posoComprar ? (estado.acumulado > 0 ? `Comprar ${estado.acumulado}` : 'Comprar') : 'Monte'}
              </span>
            </div>

            <div className={styles.ladoPilha}>
              <AnimatePresence>
                {estado.acumulado > 0 && (
                  <motion.div
                    key={estado.acumulado}
                    className={styles.acumulado}
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: [0.5, 1.15, 1] }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.4 }}
                  >
                    +{estado.acumulado} acumulado!
                  </motion.div>
                )}
              </AnimatePresence>
              <div
                {...cd.propsDestino('pilha')}
                className={`${styles.pilha} ${cd.selecionado && cd.ehDestinoValido('pilha') ? styles.pilhaAtiva : ''}`}
                aria-label={`Pilha: ${nomeDaCarta(cartaTopo)}`}
                style={{ ['--altura-uno' as string]: ALTURA_MESA } as CSSProperties}
              >
                {pilha.map((c, i) => {
                  const ehTopo = i === pilha.length - 1;
                  const quem = quemJogou.current.get(c.id);
                  return (
                    <motion.div
                      key={c.id}
                      className={styles.cartaPilha}
                      style={{ rotate: giroDaPilha(c.id) }}
                      initial={ehTopo && quem ? { opacity: 0, y: quem === 'jogador' ? 260 : -240, scale: 1.1 } : false}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <UnoCard carta={c} altura={ALTURA_MESA} />
                    </motion.div>
                  );
                })}
              </div>
            </div>

            <div className={styles.ladoCor}>
              <span className={styles.rotuloCor}>Cor da vez</span>
              <motion.span
                key={estado.corAtual + cartaTopo.id}
                className={`${styles.corBola} ${ehCoringa(cartaTopo) ? styles.corEscolhida : ''}`}
                style={{ background: COR_HEX[estado.corAtual] }}
                initial={{ scale: 0.6 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
              />
              <strong className={styles.corNome}>{NOME_COR[estado.corAtual]}</strong>
            </div>

            <div className={styles.ladoAcoes}>
              {compradaMinha && minhaVez ? (
                <div className={styles.decisao}>
                  <BigButton variante="destaque" tamanho="grande" onClick={() => jogarMinha(compradaMinha)}>
                    Jogar esta carta
                  </BigButton>
                  <BigButton variante="neutra" tamanho="grande" onClick={passarMinha}>
                    Passar a vez
                  </BigButton>
                </div>
              ) : (
                <button
                  type="button"
                  className={`${styles.uno} ${unoPulsando ? styles.unoPulsando : ''} ${estado.unoDito.jogador ? styles.unoDito : ''}`}
                  onClick={unoMinha}
                  disabled={!unoPulsando}
                  data-origem="uno"
                >
                  {estado.unoDito.jogador ? 'UNO! ✓' : 'UNO!'}
                </button>
              )}
            </div>

            {/* Pular / Inverter: ícone grande girando no centro */}
            <AnimatePresence>
              {efeito && (
                <motion.div
                  key={efeito.chave}
                  className={styles.efeito}
                  initial={{ opacity: 0, scale: 0.4, rotate: -180 }}
                  animate={{ opacity: 1, scale: 1, rotate: 180 }}
                  exit={{ opacity: 0, scale: 1.2 }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  aria-hidden="true"
                >
                  <IconeEfeito tipo={efeito.tipo} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ----------- Mão do Amarildo, em leque ----------- */}
          <div className={styles.linhaJogador}>
            <div className={styles.retrato}>
              <Retrato quem="amarildo" tamanho={76} ativo={minhaVez} />
            </div>
            <div className={styles.maoJogador} style={{ ['--altura-uno' as string]: ALTURA_MAO } as CSSProperties} key={inicio}>
              {arrumar(estado.maos.jogador).map((c: Carta, i) => {
                const id = `m${c.id}`;
                const origem = minhaVez ? cd.propsOrigem(id) : null;
                const { style: estiloArrasto, ...props } = origem ?? { style: undefined };
                const estiloLeque = leque(i, n);
                return (
                  <div
                    key={c.id}
                    className={styles.lugarMao}
                    style={{ marginLeft: estiloLeque.marginLeft, zIndex: cd.ehSelecionado(id) ? 50 : i }}
                  >
                    <div {...props} style={estiloArrasto ?? { transform: estiloLeque.transform }} className={styles.giroMao}>
                      <motion.div
                        initial={{ opacity: 0, y: -220, scale: 0.7 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <UnoCard
                          carta={c}
                          altura={ALTURA_MAO}
                          selecionada={cd.ehSelecionado(id) || compradaMinha === c.id}
                          jogavel={jogaveis.has(c.id)}
                          apagada={minhaVez && !jogaveis.has(c.id)}
                          balancar={(cd.balanco(id) ?? 0) + (tremores[id] ?? 0)}
                        />
                      </motion.div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </FeltTable>

      {/* Coringa: escolher a cor */}
      <Modal aberto={!!corPendente} titulo="Escolha a cor" largura={720} aoFechar={() => setCorPendente(null)}>
        <div className={styles.cores}>
          {CORES.map((cor, i) => (
            <button
              key={cor}
              type="button"
              className={`${styles.botaoCor} ${styles[`cor_${cor}`]}`}
              style={{ background: COR_HEX[cor] }}
              onClick={() => escolherCor(cor)}
              {...(i === 0 ? { 'data-autofoco': true } : {})}
            >
              {NOME_COR[cor]}
            </button>
          ))}
        </div>
      </Modal>

      <ResultOverlay
        resultado={mostrarFim && vencedor ? (vencedor === 'jogador' ? 'vitoria' : 'derrota') : null}
        detalhe={
          vencedor === 'jogador'
            ? `O Caio ficou com ${estado.maos.caio.length} ${estado.maos.caio.length === 1 ? 'carta' : 'cartas'}.`
            : `Você ficou com ${estado.maos.jogador.length} ${estado.maos.jogador.length === 1 ? 'carta' : 'cartas'}.`
        }
        aoJogarDeNovo={reiniciar}
      />
    </GameShell>
  );
}

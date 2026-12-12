import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { GameShell } from '../../components/GameShell';
import { BigButton } from '../../components/BigButton';
import { FeltTable } from '../../components/FeltTable';
import { StatusBar, type TomStatus } from '../../components/StatusBar';
import { ResultOverlay } from '../../components/ResultOverlay';
import { Retrato } from '../../components/Retrato';
import { SpeechBubble } from '../../components/SpeechBubble';
import { useClickOrDrag } from '../../hooks/useClickOrDrag';
import { useBotTurn } from '../../hooks/useBotTurn';
import { decidirAcao } from './ai';
import { melhorEscala } from './layout';
import {
  comprar,
  ehCarroca,
  jogar,
  lancesLegais,
  novaPartida,
  passar,
  podeComprar,
  podePassar,
  type Estado,
  type Lado,
  type Peca,
  type Ponta,
} from './logic';
import { Pedra } from './Pedra';
import styles from './Domino.module.css';

type Fala = { texto: string; tipo: 'normal' | 'grito' } | null;

/** Maior tamanho da peça na mesa (px por unidade) e folga em volta do campo. */
const U_MAX = 52;

const ordenar = (mao: Peca[]) => [...mao].sort((x, y) => x.a - y.a || x.b - y.b);
const nomePeca = (p: Peca) => `${p.a}-${p.b}`;
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export default function Domino() {
  const [estado, setEstado] = useState<Estado>(() => novaPartida());
  const [fala, setFala] = useState<Fala>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [mostrarFim, setMostrarFim] = useState(false);
  const [tremores, setTremores] = useState<Record<string, number>>({});
  const [inicio, setInicio] = useState(0);
  const [campo, setCampo] = useState({ w: 0, h: 0 });
  const campoRef = useRef<HTMLDivElement>(null);
  const timerFala = useRef(0);
  const timerAviso = useRef(0);
  /** Quem jogou cada peça da mesa (a peça entra voando do lado certo). */
  const quemJogou = useRef(new Map<string, Lado>());

  const vencedor = estado.vencedor;
  const minhaVez = estado.vez === 'jogador' && !vencedor;

  const falar = (texto: string, tipo: 'normal' | 'grito' = 'normal', ms = 2000) => {
    window.clearTimeout(timerFala.current);
    setFala({ texto, tipo });
    timerFala.current = window.setTimeout(() => setFala(null), ms);
  };
  const avisar = (texto: string, ms = 2800) => {
    window.clearTimeout(timerAviso.current);
    setAviso(texto);
    timerAviso.current = window.setTimeout(() => setAviso(null), ms);
  };
  useEffect(
    () => () => {
      window.clearTimeout(timerFala.current);
      window.clearTimeout(timerAviso.current);
    },
    [],
  );

  const reiniciar = useCallback(() => {
    quemJogou.current.clear();
    setEstado(novaPartida());
    setFala(null);
    setAviso(null);
    setMostrarFim(false);
    setInicio((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!vencedor) return;
    const t = window.setTimeout(() => setMostrarFim(true), 1800);
    return () => window.clearTimeout(t);
  }, [vencedor]);

  // Mede o campo da mesa para a cobra dobrar nas bordas sem sair da tela.
  useEffect(() => {
    const el = campoRef.current;
    if (!el) return;
    const medir = () => setCampo({ w: el.clientWidth, h: el.clientHeight });
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { u, layout } = useMemo(
    () => melhorEscala(estado.mesa, Math.max(campo.w, 1), Math.max(campo.h, 1), Math.min(U_MAX, Math.max(campo.h, 1) / 6.4)),
    [estado.mesa, campo.w, campo.h],
  );

  /* ----------------------------- Jogadas ----------------------------- */
  const colocar = (lado: Lado, pecaId: string, ponta: Ponta): boolean => {
    const novo = jogar(estado, lado, pecaId, ponta);
    if (!novo) return false;
    quemJogou.current.set(pecaId, lado);
    setEstado(novo);
    return true;
  };

  /* ----------------------------- Bot Caio ----------------------------- */
  const { pensando } = useBotTurn({
    ativo: estado.vez === 'caio' && !vencedor,
    chave: estado,
    // Compras seguidas andam um pouco mais depressa, para não cansar a espera.
    atrasoMin: estado.compradasNaVez > 0 ? 650 : undefined,
    atrasoMax: estado.compradasNaVez > 0 ? 850 : undefined,
    jogar: () => {
      const acao = decidirAcao(estado);
      if (!acao) return;
      if (acao.tipo === 'jogar') {
        const peca = estado.maos.caio.find((p) => p.id === acao.pecaId)!;
        const primeira = estado.mesa.length === 0;
        if (!colocar('caio', acao.pecaId, acao.ponta)) return;
        if (primeira) falar(`Eu começo com o ${nomePeca(peca)}!`);
        else if (estado.maos.caio.length === 2) falar('Falta só uma peça!', 'grito', 2400);
        else if (ehCarroca(peca) && Math.random() < 0.5) falar('Carroça!');
      } else if (acao.tipo === 'comprar') {
        const r = comprar(estado, 'caio');
        if (!r) return;
        if (estado.compradasNaVez === 0) falar('Não tenho. Vou comprar…');
        setEstado(r.estado);
      } else {
        const r = passar(estado, 'caio');
        if (!r) return;
        falar('Passo a vez.');
        avisar('Caio passou', 3200);
        setEstado(r);
      }
    },
  });

  /* ----------------------------- Amarildo ----------------------------- */
  const lancesMeus = minhaVez ? lancesLegais(estado, 'jogador') : [];
  const jogaveis = new Set(lancesMeus.map((l) => l.pecaId));
  const pontasDe = (pecaId: string): Ponta[] => lancesMeus.filter((l) => l.pecaId === pecaId).map((l) => l.ponta);

  const cd = useClickOrDrag({
    desativado: !minhaVez,
    podeSelecionar: (o) => jogaveis.has(o.slice(1)),
    destinosValidos: (o) => {
      const pts = pontasDe(o.slice(1));
      if (estado.mesa.length === 0) return pts.length ? ['mesa'] : [];
      // Só uma ponta serve: um clique na mesa já basta.
      return pts.length === 1 ? [...pts, 'mesa'] : pts;
    },
    aoMover: (o, d) => {
      const pecaId = o.slice(1);
      const ponta = d === 'mesa' ? pontasDe(pecaId)[0] : (d as Ponta);
      if (ponta) colocar('jogador', pecaId, ponta);
    },
    aoInvalido: (o) => {
      if (estado.mesa.length > 0 && pontasDe(o.slice(1)).length > 1)
        avisar('Essa peça encaixa nas duas pontas. Clique na ponta que você quer.');
      else avisar('Essa peça não encaixa aí. Use uma ponta com brilho verde.');
    },
  });

  const tremer = (id: string) => setTremores((t) => ({ ...t, [id]: (t[id] ?? 0) + 1 }));

  const tocarPecaApagada = (p: Peca) => {
    tremer(`m${p.id}`);
    avisar(
      jogaveis.size > 0
        ? 'Essa peça não encaixa. Escolha uma das peças levantadas.'
        : estado.monte.length > 0
          ? 'Nenhuma peça encaixa. Clique no monte para comprar.'
          : 'Nenhuma peça encaixa. Passe a vez.',
    );
  };

  const comprarMinha = () => {
    if (!minhaVez) return;
    if (!podeComprar(estado, 'jogador')) {
      if (jogaveis.size > 0) avisar('Você tem peça que encaixa! Ela está levantada.');
      else if (estado.monte.length === 0) avisar('O monte acabou. Passe a vez.');
      return;
    }
    cd.cancelar();
    const r = comprar(estado, 'jogador');
    if (!r) return;
    const serve = lancesLegais(r.estado, 'jogador').some((l) => l.pecaId === r.peca.id);
    if (!r.estado.vencedor) avisar(serve ? `Você comprou o ${nomePeca(r.peca)}. Ele encaixa!` : `Você comprou o ${nomePeca(r.peca)}.`);
    setEstado(r.estado);
  };

  const passarMinha = () => {
    const r = passar(estado, 'jogador');
    if (r) {
      cd.cancelar();
      setEstado(r);
    }
  };

  /* ----------------------------- Mensagens ----------------------------- */
  const podeComprarAgora = minhaVez && podeComprar(estado, 'jogador');
  const podePassarAgora = minhaVez && podePassar(estado, 'jogador');
  const abertaVazia = estado.mesa.length === 0;
  const pecaInicial = estado.maos[estado.comeca.lado].find((p) => p.id === estado.comeca.pecaId);

  let mensagem: string;
  let tom: TomStatus = 'neutro';
  if (vencedor) {
    const trancado = estado.motivo === 'trancado';
    if (vencedor === 'empate') mensagem = 'Jogo trancado: empate!';
    else if (vencedor === 'jogador')
      mensagem = trancado ? 'Jogo trancado! Você tem menos pontos: você venceu, Amarildo!' : 'Você bateu! Você venceu, Amarildo!';
    else
      mensagem = trancado
        ? 'Jogo trancado! O Caio tem menos pontos. Bora a revanche?'
        : 'O Caio bateu. Não foi dessa vez! Bora a revanche?';
    tom = vencedor === 'jogador' ? 'acerto' : 'neutro';
  } else if (aviso) {
    mensagem = aviso;
    tom = 'aviso';
  } else if (minhaVez) {
    tom = 'jogador';
    if (abertaVazia && pecaInicial) {
      mensagem = `Você começa com ${ehCarroca(pecaInicial) ? 'a maior carroça' : 'a peça mais pesada'}: ${nomePeca(pecaInicial)}! Clique nela e depois na mesa`;
    } else if (cd.selecionado) {
      mensagem =
        pontasDe(cd.selecionado.slice(1)).length > 1
          ? 'Essa peça encaixa nas duas pontas: escolha uma'
          : 'Clique na ponta com brilho verde (ou na mesa)';
    } else if (podePassarAgora) mensagem = 'Nenhuma peça encaixa e o monte acabou: passe a vez';
    else if (podeComprarAgora) mensagem = 'Nenhuma peça encaixa: clique no monte para comprar';
    else mensagem = 'Sua vez!';
  } else {
    mensagem = abertaVazia ? `O Caio começa com ${pecaInicial ? nomePeca(pecaInicial) : 'a maior peça'}` : 'Vez do Caio';
    tom = 'bot';
  }

  const balao: { texto: string; tipo: 'normal' | 'grito' | 'pensando' } | null =
    fala ?? (pensando ? { texto: estado.compradasNaVez > 0 ? 'Caio está comprando…' : 'Caio está pensando…', tipo: 'pensando' } : null);

  const maoCaio = estado.maos.caio;
  const maoJogador = ordenar(estado.maos.jogador);
  const n = maoJogador.length;
  const selecionadoId = cd.selecionado?.slice(1) ?? null;
  const pontasValidas = selecionadoId ? pontasDe(selecionadoId) : [];
  const mesaValida = !!selecionadoId && cd.ehDestinoValido('mesa');

  const posicao = (cx: number, cy: number) => ({ left: cx * u, top: cy * u });

  return (
    <GameShell titulo="Dominó" aoNovaPartida={reiniciar} emAndamento={!vencedor} status={<StatusBar mensagem={mensagem} tom={tom} />}>
      <FeltTable compacta>
        <div className={styles.tela}>
          {/* ----------- Caio em cima: mão de costas e monte ----------- */}
          <div className={styles.linhaCaio}>
            <div className={styles.retrato}>
              <Retrato quem="caio" tamanho={76} ativo={estado.vez === 'caio' && !vencedor} />
            </div>

            <div className={styles.caio}>
              <div className={styles.maoCaio} aria-label={`O Caio tem ${plural(maoCaio.length, 'peça', 'peças')}`}>
                <AnimatePresence initial={false}>
                  {maoCaio.map((p, i) => (
                    <motion.div
                      key={`${p.id}-${vencedor ? 'aberta' : 'fechada'}`}
                      className={styles.pedraCaio}
                      style={{ marginLeft: i === 0 ? 0 : maoCaio.length > 11 ? 'calc(var(--u-caio) * -0.35)' : 6 }}
                      initial={vencedor ? { rotateY: 90, opacity: 0 } : { opacity: 0, y: -30, scale: 0.8 }}
                      animate={{ rotateY: 0, opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 40, scale: 0.8 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1], delay: vencedor ? i * 0.06 : 0 }}
                    >
                      <Pedra a={p.a} b={p.b} vertical verso={!vencedor} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
              <span className={styles.contagem}>
                {vencedor && estado.somas
                  ? `Caio: ${plural(estado.somas.caio, 'ponto', 'pontos')}`
                  : `Caio: ${plural(maoCaio.length, 'peça', 'peças')}`}
              </span>
              <div className={`${styles.balao} ${balao?.tipo === 'grito' ? styles.balaoGrande : ''}`}>
                <SpeechBubble texto={balao?.texto} tipo={balao?.tipo} lado="esquerda" />
              </div>
            </div>

            <div className={styles.ladoMonte}>
              <button
                type="button"
                className={`${styles.monte} ${podeComprarAgora ? styles.monteAtivo : ''}`}
                onClick={comprarMinha}
                disabled={!minhaVez}
                aria-label={`Monte: ${plural(estado.monte.length, 'peça', 'peças')}. Comprar uma peça.`}
              >
                {estado.monte.length === 0 ? (
                  <span className={styles.monteVazio} />
                ) : (
                  <>
                    {estado.monte.length > 2 && <Pedra vertical verso className={`${styles.monteBase} ${styles.monte3}`} />}
                    {estado.monte.length > 1 && <Pedra vertical verso className={`${styles.monteBase} ${styles.monte2}`} />}
                    <Pedra vertical verso className={`${styles.monteBase} ${styles.monte1}`} />
                  </>
                )}
              </button>
              <span className={styles.rotuloMonte}>
                {estado.monte.length === 0 ? 'Monte vazio' : `Monte: ${plural(estado.monte.length, 'peça', 'peças')}`}
              </span>
            </div>
          </div>

          {/* ----------- Mesa: a cobra de peças ----------- */}
          <div {...cd.propsDestino('mesa')} className={`${styles.mesa} ${mesaValida ? styles.mesaValida : ''}`} aria-label="Mesa do dominó">
            <div ref={campoRef} className={styles.campo} style={{ ['--u' as string]: `${u}px` } as CSSProperties}>
              {abertaVazia && pecaInicial && (
                <div
                  className={`${styles.vaga} ${pecaInicial.a === pecaInicial.b ? styles.vagaEmPe : ''} ${mesaValida ? styles.vagaValida : ''}`}
                >
                  {minhaVez ? 'Aqui' : ''}
                </div>
              )}

              {layout.pecas.map((p) => {
                const quem = quemJogou.current.get(p.id);
                const alvo = posicao(p.cx, p.cy);
                return (
                  <motion.div
                    key={p.id}
                    className={styles.pecaMesa}
                    style={{ width: 2 * u, height: u, marginLeft: -u, marginTop: -u / 2, rotate: p.giro }}
                    initial={quem ? { ...alvo, top: alvo.top + (quem === 'jogador' ? 220 : -220), opacity: 0, scale: 1.25 } : false}
                    animate={{ ...alvo, opacity: 1, scale: 1 }}
                    transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Pedra a={p.a} b={p.b} />
                  </motion.div>
                );
              })}

              {/* As duas pontas abertas, com o número em evidência */}
              {(['esq', 'dir'] as const).map((lado) => {
                const ponta = layout.pontas[lado];
                if (!ponta) return null;
                const valida = pontasValidas.includes(lado);
                const props = cd.propsDestino(lado);
                return (
                  <motion.div
                    key={lado}
                    {...props}
                    className={`${styles.ponta} ${valida ? styles.pontaValida : ''}`}
                    style={{ width: u, height: u, marginLeft: -u / 2, marginTop: -u / 2, fontSize: u * 0.62 }}
                    animate={posicao(ponta.cx, ponta.cy)}
                    transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                    aria-label={`Ponta ${lado === 'esq' ? 'da esquerda' : 'da direita'}: número ${ponta.valor}`}
                  >
                    {ponta.valor}
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* ----------- Mão do Amarildo ----------- */}
          <div className={styles.linhaJogador}>
            <div className={styles.retrato}>
              <Retrato quem="amarildo" tamanho={76} ativo={minhaVez} />
            </div>

            <div className={styles.maoJogador} key={inicio}>
              {maoJogador.map((p, i) => {
                const id = `m${p.id}`;
                const podeJogar = jogaveis.has(p.id);
                const origem = minhaVez && podeJogar ? cd.propsOrigem(id) : null;
                const { style: estiloArrasto, ...props } = origem ?? { style: undefined };
                const escolhida = cd.ehSelecionado(id);
                const apagada = minhaVez && !podeJogar;
                const balanco = (cd.balanco(id) ?? 0) + (tremores[id] ?? 0);
                return (
                  <div
                    key={p.id}
                    className={styles.lugarMao}
                    style={{ marginLeft: i === 0 ? 0 : n > 13 ? 'calc(var(--u-mao) * -0.3)' : 10, zIndex: escolhida ? 50 : i }}
                  >
                    <div
                      {...props}
                      style={estiloArrasto}
                      className={styles.origemMao}
                      onClick={!origem && apagada ? () => tocarPecaApagada(p) : undefined}
                      aria-label={`Peça ${p.a} e ${p.b}`}
                    >
                      <motion.div
                        initial={{ opacity: 0, y: -240, scale: 0.7 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <motion.div
                          key={balanco}
                          animate={balanco > 0 ? { x: [0, -7, 7, -5, 5, 0] } : undefined}
                          transition={{ duration: 0.4 }}
                          className={`${styles.elevacao} ${podeJogar && minhaVez ? styles.jogavel : ''} ${apagada ? styles.apagada : ''} ${escolhida ? styles.escolhida : ''}`}
                        >
                          <Pedra a={p.a} b={p.b} vertical />
                        </motion.div>
                      </motion.div>
                    </div>
                  </div>
                );
              })}
            </div>

            {podePassarAgora && (
              <div className={styles.passar}>
                <BigButton variante="destaque" tamanho="grande" onClick={passarMinha}>
                  Passar a vez
                </BigButton>
              </div>
            )}
          </div>
        </div>
      </FeltTable>

      <ResultOverlay
        resultado={mostrarFim && vencedor ? (vencedor === 'jogador' ? 'vitoria' : vencedor === 'caio' ? 'derrota' : 'empate') : null}
        detalhe={
          estado.somas
            ? estado.motivo === 'trancado'
              ? `Jogo trancado! Você: ${plural(estado.somas.jogador, 'ponto', 'pontos')} · Caio: ${plural(estado.somas.caio, 'ponto', 'pontos')}.`
              : vencedor === 'jogador'
                ? `Você bateu! O Caio ficou com ${plural(estado.somas.caio, 'ponto', 'pontos')}.`
                : `O Caio bateu. Você ficou com ${plural(estado.somas.jogador, 'ponto', 'pontos')}.`
            : undefined
        }
        aoJogarDeNovo={reiniciar}
      />
    </GameShell>
  );
}

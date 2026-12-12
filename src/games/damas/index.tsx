import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { GameShell } from '../../components/GameShell';
import { BigButton } from '../../components/BigButton';
import { FeltTable } from '../../components/FeltTable';
import { StatusBar, type TomStatus } from '../../components/StatusBar';
import { ResultOverlay } from '../../components/ResultOverlay';
import { SpeechBubble } from '../../components/SpeechBubble';
import { Retrato } from '../../components/Retrato';
import { useClickOrDrag } from '../../hooks/useClickOrDrag';
import { useBotTurn } from '../../hooks/useBotTurn';
import { useUndo } from '../../hooks/useUndo';
import { escolherLance, type Dificuldade } from './ai';
import {
  TAM,
  coluna,
  contarPecas,
  ehEscura,
  jogar,
  lancesLegais,
  linha,
  novaPartida,
  quadrosDoLance,
  type Estado,
  type Lance,
  type Peca,
  type Tabuleiro,
} from './logic';
import styles from './Damas.module.css';

/** Tempo de cada salto da animação. */
const MS_SALTO = 380;

const DIFICULDADES: { id: Dificuldade; nome: string; texto: string }[] = [
  { id: 'facil', nome: 'Fácil', texto: 'Para aquecer a cabeça.' },
  { id: 'medio', nome: 'Médio', texto: 'O Caio pensa vários lances à frente.' },
];

interface Animacao {
  quadros: Tabuleiro[];
  i: number;
  final: Estado;
  /** Lance do Amarildo cria um ponto de desfazer; a resposta do Caio entra junto. */
  modo: 'push' | 'substituir';
}

/** O Amarildo escolhendo casa por casa (capturas com caminhos diferentes). */
interface Parcial {
  lances: Lance[];
  passos: number[];
  tab: Tabuleiro;
}

function Coroa() {
  return (
    <svg viewBox="0 0 100 100" className={styles.coroa} aria-hidden="true">
      <path d="M18 70 L12 32 L34 50 L50 24 L66 50 L88 32 L82 70 Z" fill="#ED7933" stroke="#14164A" strokeWidth="6" strokeLinejoin="round" />
      <rect x="18" y="70" width="64" height="11" rx="3" fill="#ED7933" stroke="#14164A" strokeWidth="6" />
      <circle cx="50" cy="24" r="5" fill="#FFFDF8" stroke="#14164A" strokeWidth="3" />
    </svg>
  );
}

function Disco({ peca, className }: { peca: Pick<Peca, 'lado' | 'dama'>; className?: string }) {
  return (
    <div className={`${styles.disco} ${peca.lado === 'jogador' ? styles.clara : styles.escura} ${className ?? ''}`}>
      {peca.dama && <Coroa />}
    </div>
  );
}

function Bandeja({ pecas, rotulo }: { pecas: Peca[]; rotulo: string }) {
  return (
    <div className={styles.bandeja} aria-label={`${rotulo}: ${pecas.length}`}>
      <span className={styles.rotuloBandeja}>{rotulo}</span>
      <div className={styles.pecasBandeja}>
        <AnimatePresence initial={false}>
          {pecas.map((p) => (
            <motion.div
              key={p.id}
              className={styles.pecaBandeja}
              initial={{ opacity: 0, scale: 0.3, y: -16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.34, 1.56, 0.64, 1] }}
            >
              <Disco peca={p} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

const pct = (n: number) => `${(n * 100) / TAM}%`;

export default function Damas() {
  const [dificuldade, setDificuldade] = useState<Dificuldade | null>(null);
  const undo = useUndo<Estado>(novaPartida);
  const estado = undo.estado;
  const [anim, setAnim] = useState<Animacao | null>(null);
  const [parcial, setParcial] = useState<Parcial | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [tremores, setTremores] = useState<Record<string, number>>({});
  const [mostrarFim, setMostrarFim] = useState(false);
  const timerAviso = useRef(0);

  const vencedor = estado.vencedor;

  const avisar = (texto: string) => {
    window.clearTimeout(timerAviso.current);
    setAviso(texto);
    timerAviso.current = window.setTimeout(() => setAviso(null), 2600);
  };
  useEffect(() => () => window.clearTimeout(timerAviso.current), []);

  const comecar = useCallback(
    (d: Dificuldade) => {
      setDificuldade(d);
      undo.reset(novaPartida());
      setAnim(null);
      setParcial(null);
      setAviso(null);
      setMostrarFim(false);
    },
    [undo],
  );

  const voltarEscolha = useCallback(() => {
    setDificuldade(null);
    setAnim(null);
    setParcial(null);
    setMostrarFim(false);
  }, []);

  useEffect(() => {
    if (!vencedor) return;
    const t = window.setTimeout(() => setMostrarFim(true), 900);
    return () => window.clearTimeout(t);
  }, [vencedor]);

  /* ------------- Animação salto por salto ------------- */
  useEffect(() => {
    if (!anim) return;
    const t = window.setTimeout(() => {
      if (anim.i < anim.quadros.length - 1) setAnim({ ...anim, i: anim.i + 1 });
      else {
        if (anim.modo === 'push') undo.push(anim.final);
        else undo.substituir(anim.final);
        setAnim(null);
      }
    }, MS_SALTO);
    return () => window.clearTimeout(t);
  }, [anim, undo]);

  const animarLance = (lance: Lance, aPartirDe: number, modo: Animacao['modo']) => {
    const final = jogar(estado, lance);
    if (!final) return;
    setParcial(null);
    setAnim({ quadros: quadrosDoLance(estado.tabuleiro, lance).slice(aPartirDe), i: 0, final, modo });
  };

  /* ----------------------------- Bot Caio ----------------------------- */
  const { pensando } = useBotTurn({
    ativo: !!dificuldade && estado.vez === 'caio' && !vencedor && !anim,
    chave: estado,
    jogar: () => {
      if (!dificuldade) return;
      const lance = escolherLance(estado.tabuleiro, 'caio', dificuldade);
      if (lance) animarLance(lance, 0, 'substituir');
    },
  });

  /* ----------------------------- Amarildo ----------------------------- */
  const minhaVez = !!dificuldade && estado.vez === 'jogador' && !vencedor && !anim;
  const legais = minhaVez ? lancesLegais(estado.tabuleiro, 'jogador') : [];
  const obrigatoria = legais.length > 0 && legais[0].capturadas.length > 0;
  const passo = parcial?.passos.length ?? 0;
  const posParcial = parcial ? parcial.passos[parcial.passos.length - 1] : null;

  const candidatos = (deCasa: number): Lance[] =>
    parcial ? (posParcial === deCasa ? parcial.lances : []) : legais.filter((l) => l.de === deCasa);
  const proximos = (deCasa: number): number[] => [...new Set(candidatos(deCasa).map((l) => l.caminho[passo]))];

  /** Avança o lance do Amarildo até a casa `dest`. */
  const avancar = (deCasa: number, dest: number) => {
    const resto = candidatos(deCasa).filter((l) => l.caminho[passo] === dest);
    if (resto.length === 0) return;
    const caminhos = new Set(resto.map((l) => l.caminho.join('>')));
    if (caminhos.size === 1) {
      animarLance(resto[0], passo, 'push');
      return;
    }
    // Caminhos diferentes: a peça pula até aqui e o Amarildo escolhe o próximo salto.
    setParcial({ lances: resto, passos: [...(parcial?.passos ?? []), dest], tab: quadrosDoLance(estado.tabuleiro, resto[0])[passo] });
  };

  const cd = useClickOrDrag({
    desativado: !minhaVez,
    podeSelecionar: (o) => proximos(Number(o.slice(1))).length > 0,
    destinosValidos: (o) => proximos(Number(o.slice(1))).map((c) => `c${c}`),
    aoMover: (o, d) => avancar(Number(o.slice(1)), Number(d.slice(1))),
    aoInvalido: () => avisar('Essa casa não vale. Use uma das casas com ponto verde.'),
  });

  const tocarPecaParada = (casa: number) => {
    setTremores((t) => ({ ...t, [casa]: (t[casa] ?? 0) + 1 }));
    if (parcial) avisar('Continue a captura com a peça que está pulando.');
    else if (obrigatoria) avisar('Captura obrigatória! Jogue com uma peça que brilha em laranja.');
    else avisar('Essa peça não tem para onde andar.');
  };

  const desfazer = () => {
    if (anim || !undo.canUndo) return;
    cd.cancelar();
    setParcial(null);
    undo.undo();
  };

  /* ----------------------------- Escolha da dificuldade ----------------------------- */
  if (!dificuldade) {
    return (
      <GameShell titulo="Damas Italianas">
        <FeltTable>
          <div className={styles.escolha}>
            <h2 className={styles.pergunta}>Como o Caio vai jogar?</h2>
            <div className={styles.opcoes}>
              {DIFICULDADES.map((d) => (
                <button key={d.id} type="button" className={styles.opcao} onClick={() => comecar(d.id)}>
                  <Retrato quem="caio" tamanho={110} desafio={d.id === 'medio'} nomeVisivel={false} />
                  <span className={styles.opcaoNome}>{d.nome}</span>
                  <span className={styles.opcaoTexto}>{d.texto}</span>
                </button>
              ))}
            </div>
          </div>
        </FeltTable>
      </GameShell>
    );
  }

  /* ----------------------------- Tabuleiro ----------------------------- */
  const mostrado: Tabuleiro = anim ? anim.quadros[anim.i] : parcial ? parcial.tab : estado.tabuleiro;
  const pecas = mostrado.flatMap((p, casa) => (p ? [{ p, casa }] : []));
  const podemJogar = new Set(parcial ? [posParcial!] : legais.map((l) => l.de));
  const destinosDaVez = new Set(parcial ? proximos(posParcial!) : cd.selecionado ? proximos(Number(cd.selecionado.slice(1))) : []);
  const ultimoCaio = !anim && estado.ultimoLance?.lado === 'caio' ? estado.ultimoLance : null;

  let mensagem: string;
  let tom: TomStatus = 'neutro';
  if (vencedor) {
    mensagem = vencedor === 'jogador' ? 'Você venceu, Amarildo!' : vencedor === 'caio' ? 'Não foi dessa vez! Bora a revanche?' : 'Empate!';
    tom = vencedor === 'jogador' ? 'acerto' : 'neutro';
  } else if (aviso) {
    mensagem = aviso;
    tom = 'aviso';
  } else if (anim) {
    mensagem = anim.modo === 'push' ? 'Sua jogada…' : 'Vez do Caio';
    tom = anim.modo === 'push' ? 'jogador' : 'bot';
  } else if (estado.vez === 'caio') {
    mensagem = 'Vez do Caio';
    tom = 'bot';
  } else if (parcial) {
    mensagem = 'Continue capturando: clique na próxima casa com ponto verde';
    tom = 'aviso';
  } else if (obrigatoria) {
    mensagem = 'Captura obrigatória!';
    tom = 'aviso';
  } else {
    mensagem = 'Sua vez!';
    tom = 'jogador';
  }

  const nomeNivel = DIFICULDADES.find((d) => d.id === dificuldade)!.nome;
  const pecasJ = contarPecas(estado.tabuleiro, 'jogador');
  const pecasC = contarPecas(estado.tabuleiro, 'caio');

  const corpoDaPeca = (p: Peca, casa: number) => {
    const meu = p.lado === 'jogador';
    const id = `p${casa}`;
    const selecionavel = minhaVez && meu && podemJogar.has(casa);
    const props = selecionavel ? cd.propsOrigem(id) : {};
    const classes = [
      styles.pecaInterna,
      selecionavel && !cd.selecionado && !parcial ? (obrigatoria ? styles.deveCapturar : styles.podeJogar) : '',
      cd.ehSelecionado(id) || posParcial === casa ? styles.selecionada : '',
    ].join(' ');
    return (
      <div
        {...props}
        className={classes}
        onClick={!selecionavel && minhaVez && meu ? () => tocarPecaParada(casa) : undefined}
        aria-label={`${meu ? 'Sua' : 'Do Caio'} ${p.dama ? 'dama' : 'peça'}`}
      >
        <motion.div
          className={styles.balanco}
          key={`${tremores[casa] ?? 0}-${cd.balanco(id) ?? 0}`}
          animate={(cd.balanco(id) ?? 0) + (tremores[casa] ?? 0) > 0 ? { x: [0, -6, 6, -4, 4, 0] } : undefined}
          transition={{ duration: 0.4 }}
        >
          <Disco peca={p} />
        </motion.div>
      </div>
    );
  };

  return (
    <GameShell
      titulo="Damas Italianas"
      aoNovaPartida={voltarEscolha}
      emAndamento={!vencedor && undo.passos > 0}
      acoesExtras={
        <BigButton icone="↶" onClick={desfazer} disabled={!undo.canUndo || !!anim || !!vencedor}>
          Desfazer
        </BigButton>
      }
      status={<StatusBar mensagem={mensagem} tom={tom} />}
    >
      <FeltTable compacta>
        <div className={styles.layout}>
          {/* ----------- Lado esquerdo: Caio em cima, Amarildo embaixo ----------- */}
          <aside className={styles.ladoJogadores}>
            <div className={styles.blocoJogador}>
              <div className={styles.linhaRetrato}>
                <Retrato quem="caio" tamanho={76} desafio={dificuldade === 'medio'} ativo={estado.vez === 'caio' && !vencedor} />
                <Bandeja pecas={estado.capturadas.caio} rotulo="Capturou" />
              </div>
              <div className={styles.balao}>
                <SpeechBubble texto={pensando ? 'Caio está pensando…' : undefined} tipo="pensando" lado="cima" />
              </div>
            </div>
            <div className={styles.blocoJogador}>
              <div className={styles.linhaRetrato}>
                <Retrato quem="amarildo" tamanho={76} ativo={minhaVez} />
                <Bandeja pecas={estado.capturadas.jogador} rotulo="Capturou" />
              </div>
            </div>
          </aside>

          {/* ----------- Tabuleiro ----------- */}
          <div className={styles.moldura}>
            <div className={styles.tabuleiro} role="group" aria-label="Tabuleiro de damas">
              {Array.from({ length: TAM * TAM }, (_, casa) => {
                const escura = ehEscura(casa);
                const ehDestino = destinosDaVez.has(casa);
                const props = escura ? cd.propsDestino(`c${casa}`) : {};
                const marcadoCaio = ultimoCaio && (ultimoCaio.de === casa || ultimoCaio.para === casa);
                return (
                  <div
                    key={casa}
                    {...props}
                    onClick={parcial && ehDestino ? () => avancar(posParcial!, casa) : (props as { onClick?: () => void }).onClick}
                    className={[
                      styles.casa,
                      escura ? styles.escuraCasa : styles.claraCasa,
                      marcadoCaio ? styles.ultimoCaio : '',
                      ehDestino ? styles.casaDestino : '',
                    ].join(' ')}
                  >
                    {ehDestino && <span className={styles.ponto} aria-hidden="true" />}
                  </div>
                );
              })}

              <div className={styles.camadaPecas}>
                <AnimatePresence>
                  {pecas.map(({ p, casa }) => (
                    <motion.div
                      key={p.id}
                      className={styles.peca}
                      style={{ zIndex: cd.ehSelecionado(`p${casa}`) || posParcial === casa ? 5 : 2 } as CSSProperties}
                      initial={false}
                      animate={{ left: pct(coluna(casa)), top: pct(linha(casa)), opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.2, rotate: 90 }}
                      transition={{ duration: MS_SALTO / 1000 - 0.06, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {corpoDaPeca(p, casa)}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* ----------- Lado direito: placar ----------- */}
          <aside className={styles.painel}>
            <span className={styles.nivel}>Nível: {nomeNivel}</span>
            <div className={styles.contagem} aria-label={`Peças: Amarildo ${pecasJ}, Caio ${pecasC}`}>
              <span className={styles.rotuloContagem}>Peças na mesa</span>
              <div className={styles.linhaContagem}>
                <Disco peca={{ lado: 'jogador', dama: false }} className={styles.discoMini} />
                <strong>{pecasJ}</strong>
                <span>Você</span>
              </div>
              <div className={styles.linhaContagem}>
                <Disco peca={{ lado: 'caio', dama: false }} className={styles.discoMini} />
                <strong>{pecasC}</strong>
                <span>Caio</span>
              </div>
            </div>
            {estado.semProgresso >= 20 && !vencedor && (
              <p className={styles.empateAviso}>Faltam {40 - estado.semProgresso} lances sem captura para empatar.</p>
            )}
          </aside>
        </div>
      </FeltTable>

      <ResultOverlay
        resultado={mostrarFim && vencedor ? (vencedor === 'jogador' ? 'vitoria' : vencedor === 'caio' ? 'derrota' : 'empate') : null}
        tituloPersonalizado={vencedor === 'empate' ? 'Empate!' : undefined}
        detalhe={
          vencedor === 'empate'
            ? '40 lances seguidos sem captura e sem mover peça comum.'
            : `Peças no fim: Amarildo ${pecasJ} × ${pecasC} Caio`
        }
        aoJogarDeNovo={() => comecar(dificuldade)}
      />
    </GameShell>
  );
}

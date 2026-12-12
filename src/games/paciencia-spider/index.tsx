import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { GameShell } from '../../components/GameShell';
import { BigButton } from '../../components/BigButton';
import { FeltTable } from '../../components/FeltTable';
import { StatusBar } from '../../components/StatusBar';
import { ResultOverlay } from '../../components/ResultOverlay';
import { CardSlot, PlayingCard, VALORES } from '../../components/PlayingCard';
import { useClickOrDrag } from '../../hooks/useClickOrDrag';
import { useUndo } from '../../hooks/useUndo';
import {
  NUM_COLUNAS,
  TOTAL_SEQUENCIAS,
  criarAleatorio,
  deslocamentosDaColuna,
  destinosValidos,
  distribuir,
  localizar,
  melhorDestino,
  mover,
  novaPartida,
  podeDistribuir,
  sequenciaMovel,
  venceu,
  type Carta,
  type EstadoSpider,
  type ResultadoJogada,
} from './logic';
import styles from './Spider.module.css';

/* ----------------------------- Medidas da mesa ----------------------------- */

interface Mesa {
  cartaW: number;
  cartaH: number;
  /** Distância entre o começo de uma coluna e o da próxima. */
  passo: number;
  x0: number;
  /** Altura útil das colunas. */
  alturaColunas: number;
  /** Escala das cartas do estoque e das sequências completas. */
  mini: number;
  /** Linha de baixo (estoque e sequências). */
  faixaY: number;
  direita: number;
}

const ESCALA_MINI = 0.6;
const PROPORCAO = 7 / 5;

function medirMesa(w: number, h: number): Mesa {
  const vao = Math.max(8, Math.min(16, w * 0.01));
  let cartaW = (w - 9 * vao) / NUM_COLUNAS;
  let cartaH = cartaW * PROPORCAO;
  const maxH = h * 0.29;
  if (cartaH > maxH) {
    cartaH = maxH;
    cartaW = cartaH / PROPORCAO;
  }
  const passo = Math.min((w - cartaW) / 9, cartaW * 1.3);
  const x0 = (w - (9 * passo + cartaW)) / 2;
  const miniH = cartaH * ESCALA_MINI;
  const faixaY = h - miniH - 2;
  return {
    cartaW,
    cartaH,
    passo,
    x0,
    alturaColunas: faixaY - 12,
    mini: ESCALA_MINI,
    faixaY,
    direita: x0 + 9 * passo + cartaW,
  };
}

/** Posição de cada carta na mesa. */
interface Lugar {
  carta: Carta;
  x: number;
  y: number;
  escala: number;
  z: number;
  col?: number;
  idx?: number;
  /** Índice da sequência completa (para a festa da vitória). */
  pilha?: number;
}

function lugares(s: EstadoSpider, m: Mesa): Lugar[] {
  const r: Lugar[] = [];
  const miniW = m.cartaW * m.mini;
  s.colunas.forEach((col, c) => {
    const ys = deslocamentosDaColuna(col, m.cartaH, m.alturaColunas);
    col.forEach((carta, i) => r.push({ carta, x: m.x0 + c * m.passo, y: ys[i], escala: 1, z: 10 + i, col: c, idx: i }));
  });
  s.estoque.forEach((lote, k) => {
    const x = m.direita - miniW - (s.estoque.length - 1 - k) * miniW * 0.32;
    lote.forEach((carta, j) => r.push({ carta, x, y: m.faixaY, escala: m.mini, z: 200 + k * 10 + j }));
  });
  s.completas.forEach((seq, k) => {
    const x = m.x0 + k * (miniW + 8);
    // O K fica por cima.
    seq.forEach((carta, p) => r.push({ carta, x, y: m.faixaY, escala: m.mini, z: 300 + k * 13 + (12 - p), pilha: k }));
  });
  return r;
}

const idCarta = (s: string) => Number(s.slice(1));
const idColuna = (s: string) => Number(s.slice(3));

/** Na versão de desenvolvimento, ?semente=123 repete uma partida (para conferir). */
function partidaInicial(): EstadoSpider {
  const semente = import.meta.env.DEV ? Number(new URLSearchParams(window.location.search).get('semente')) : 0;
  return novaPartida(semente ? criarAleatorio(semente) : Math.random);
}

const DUR_RETIRADA = 480;

export default function PacienciaSpider() {
  const { estado, push, undo, canUndo, reset, passos } = useUndo<EstadoSpider>(partidaInicial);
  /** Estado mostrado antes da retirada de uma sequência (animação em duas fases). */
  const [intermediario, setIntermediario] = useState<EstadoSpider | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  /** id da carta → atraso (ms) da animação. */
  const [atrasos, setAtrasos] = useState<Map<number, number>>(new Map());
  const [mostrarFim, setMostrarFim] = useState(false);
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);
  const mesaRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const visivel = intermediario ?? estado;
  const fim = venceu(estado);
  const ocupado = intermediario !== null;

  const limparTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const depois = (ms: number, f: () => void) => {
    timers.current.push(window.setTimeout(f, ms));
  };
  useEffect(() => () => limparTimers(), []);

  /* ----------------------------- Medidas ----------------------------- */
  useEffect(() => {
    const el = mesaRef.current;
    if (!el) return;
    const medir = () => setArea({ w: el.clientWidth, h: el.clientHeight });
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const mesa = useMemo(() => (area ? medirMesa(area.w, area.h) : null), [area]);

  /* ----------------------------- Mensagens ----------------------------- */
  useEffect(() => {
    if (!mensagem) return;
    const t = window.setTimeout(() => setMensagem(null), 3000);
    return () => window.clearTimeout(t);
  }, [mensagem]);

  useEffect(() => {
    if (!fim) return;
    const t = window.setTimeout(() => setMostrarFim(true), 1900);
    return () => window.clearTimeout(t);
  }, [fim]);

  /* ----------------------------- Jogadas ----------------------------- */
  /** Registra a jogada; se completou sequência, mostra primeiro a carta chegando e depois a retirada. */
  const jogar = (r: ResultadoJogada, esperaAntes: number) => {
    push(r.final);
    const novas = r.final.completas.slice(r.intermediario.completas.length);
    if (novas.length === 0) return;
    setIntermediario(r.intermediario);
    depois(esperaAntes, () => {
      // Voam do Ás até o Rei, um pouquinho depois do outro.
      setAtrasos(new Map(novas.flatMap((seq) => seq.map((carta, p) => [carta.id, (12 - p) * 45] as const))));
      setIntermediario(null);
      if (r.final.completas.length < TOTAL_SEQUENCIAS) setMensagem('Sequência completa! Muito bem.');
      depois(DUR_RETIRADA + 13 * 45 + 100, () => setAtrasos(new Map()));
    });
  };

  const moverPara = (col: number, idx: number, destino: number) => {
    const r = mover(estado, col, idx, destino);
    if (!r) return;
    setMensagem(null);
    jogar(r, 420);
  };

  const cd = useClickOrDrag({
    desativado: ocupado || fim,
    podeSelecionar: (id) => {
      const l = localizar(visivel, idCarta(id));
      return l !== null && sequenciaMovel(visivel.colunas[l.col], l.idx);
    },
    destinosValidos: (id) => {
      const l = localizar(visivel, idCarta(id));
      return l ? destinosValidos(visivel, l.col, l.idx).map((d) => `col${d}`) : [];
    },
    aoMover: (origem, destino) => {
      const l = localizar(estado, idCarta(origem));
      if (l) moverPara(l.col, l.idx, idColuna(destino));
    },
    aoInvalido: () => setMensagem('Essa carta não vai aí. Tente outra coluna!'),
  });

  const duploClique = (col: number, idx: number) => {
    if (ocupado || fim) return;
    cd.cancelar();
    if (!sequenciaMovel(estado.colunas[col], idx)) return;
    const destino = melhorDestino(estado, col, idx);
    if (destino === null) setMensagem('Essa carta não tem para onde ir agora.');
    else moverPara(col, idx, destino);
  };

  const distribuirEstoque = () => {
    if (ocupado || fim) return;
    cd.cancelar();
    const situacao = podeDistribuir(estado);
    if (situacao === 'coluna-vazia') return setMensagem('Preencha as colunas vazias antes de distribuir');
    if (situacao === 'sem-estoque') return setMensagem('O estoque acabou.');
    const r = distribuir(estado);
    if (!r) return;
    setMensagem(null);
    const lote = estado.estoque[estado.estoque.length - 1];
    setAtrasos(new Map(lote.map((carta, i) => [carta.id, i * 70] as const)));
    depois(10 * 70 + 500, () => setAtrasos(new Map()));
    jogar(r, 10 * 70 + 450);
  };

  const desfazer = () => {
    if (!canUndo || fim) return;
    limparTimers();
    cd.cancelar();
    setIntermediario(null);
    setAtrasos(new Map());
    setMensagem(null);
    undo();
  };

  const nova = useCallback(() => {
    limparTimers();
    reset(novaPartida());
    setIntermediario(null);
    setAtrasos(new Map());
    setMensagem(null);
    setMostrarFim(false);
    cd.cancelar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reset]);

  /* ----------------------------- Tela ----------------------------- */
  const selecionada = cd.selecionado ? localizar(visivel, idCarta(cd.selecionado)) : null;
  const arrasto = cd.arrasto;
  const arrastada = arrasto ? localizar(visivel, idCarta(arrasto.origem)) : null;
  const restantes = visivel.estoque.length;
  const textoMensagem = mensagem ?? (fim ? 'Você venceu, Amarildo!' : 'Monte as sequências do K até o A');

  return (
    <GameShell
      titulo="Paciência Spider"
      aoNovaPartida={nova}
      emAndamento={passos > 0 && !fim}
      acoesExtras={
        <BigButton icone="↶" onClick={desfazer} disabled={!canUndo || fim}>
          Desfazer
        </BigButton>
      }
      status={
        <StatusBar
          mensagem={textoMensagem}
          tom={fim ? 'acerto' : mensagem ? 'aviso' : 'neutro'}
          esquerda={
            <span className={styles.contador}>
              Sequências: {visivel.completas.length} de {TOTAL_SEQUENCIAS}
            </span>
          }
          direita={
            <span className={styles.contador}>
              {restantes === 0 ? 'Estoque vazio' : textoRestantes(restantes)}
            </span>
          }
        />
      }
    >
      <FeltTable compacta>
        <div ref={mesaRef} className={`${styles.mesa} ${fim ? styles.vitoria : ''}`}>
          {mesa && (
            <>
              {/* Colunas (destinos) */}
              {Array.from({ length: NUM_COLUNAS }, (_, c) => (
                <div
                  key={`col${c}`}
                  {...cd.propsDestino(`col${c}`)}
                  className={styles.coluna}
                  style={{ left: mesa.x0 + c * mesa.passo, width: mesa.cartaW, height: mesa.alturaColunas }}
                  aria-label={`Coluna ${c + 1}`}
                >
                  <CardSlot tamanho={mesa.cartaH} destacada={visivel.colunas[c].length === 0 && cd.ehDestinoValido(`col${c}`)} />
                </div>
              ))}

              {/* Lugares das 8 sequências completas */}
              {Array.from({ length: TOTAL_SEQUENCIAS }, (_, k) => (
                <div
                  key={`seq${k}`}
                  className={styles.vagaMini}
                  style={{
                    left: mesa.x0 + k * (mesa.cartaW * mesa.mini + 8),
                    top: mesa.faixaY,
                    width: mesa.cartaW * mesa.mini,
                    height: mesa.cartaH * mesa.mini,
                  }}
                  aria-hidden="true"
                />
              ))}

              {/* Estoque: um montinho por distribuição; clicar distribui */}
              <button
                type="button"
                className={styles.estoque}
                onClick={distribuirEstoque}
                disabled={restantes === 0}
                aria-label={restantes ? `Distribuir cartas. ${textoRestantes(restantes)}` : 'Estoque vazio'}
                style={{
                  left: mesa.direita - mesa.cartaW * mesa.mini * (1 + 0.32 * Math.max(0, restantes - 1)),
                  top: mesa.faixaY,
                  width: mesa.cartaW * mesa.mini * (1 + 0.32 * Math.max(0, restantes - 1)),
                  height: mesa.cartaH * mesa.mini,
                }}
              >
                {restantes === 0 && <span className={styles.estoqueVazio} />}
              </button>

              {/* Cartas */}
              {lugares(visivel, mesa).map((l) => {
                const id = `c${l.carta.id}`;
                const naColuna = l.col !== undefined && l.idx !== undefined;
                const emArrasto =
                  !!arrasto && !!arrastada && naColuna && l.col === arrastada.col && l.idx! >= arrastada.idx;
                const seguindo = emArrasto && !arrasto!.voltando;
                const dx = emArrasto ? arrasto!.dx : 0;
                const dy = emArrasto ? arrasto!.dy : 0;
                const atraso = atrasos.get(l.carta.id);
                const topoDestacado =
                  naColuna && l.idx === visivel.colunas[l.col!].length - 1 && cd.ehDestinoValido(`col${l.col}`);
                const escolhida = !!selecionada && naColuna && l.col === selecionada.col && l.idx! >= selecionada.idx;

                let props: Record<string, unknown> = {};
                if (naColuna && l.carta.aberta && !fim) {
                  // eslint-disable-next-line @typescript-eslint/no-unused-vars
                  const { style: _ignorado, ...origem } = cd.propsOrigem(id);
                  props = {
                    ...origem,
                    'data-destino': `col${l.col}`,
                    onDoubleClick: () => duploClique(l.col!, l.idx!),
                  };
                } else if (naColuna) {
                  props = cd.propsDestino(`col${l.col}`);
                }

                const estilo: CSSProperties = {
                  width: mesa.cartaW,
                  height: mesa.cartaH,
                  transform: `translate(${l.x + dx}px, ${l.y + dy}px) scale(${l.escala})`,
                  zIndex: seguindo ? 1000 + (l.idx ?? 0) : atraso !== undefined ? 700 + l.z : l.z,
                  transition: seguindo
                    ? 'none'
                    : `transform ${atraso !== undefined ? DUR_RETIRADA : 300}ms cubic-bezier(0.22, 1, 0.36, 1) ${atraso ?? 0}ms`,
                  pointerEvents: seguindo || !naColuna ? 'none' : undefined,
                };

                return (
                  <div key={l.carta.id} className={styles.lugar} style={estilo}>
                    <div
                      className={fim && l.pilha !== undefined && l.carta.valor === 13 ? styles.pular : undefined}
                      style={{ animationDelay: `${(l.pilha ?? 0) * 110}ms` }}
                    >
                      <PlayingCard
                        valor={VALORES[l.carta.valor - 1]}
                        naipe="copas"
                        virada={!l.carta.aberta}
                        tamanho={mesa.cartaH}
                        selecionada={escolhida}
                        destacada={topoDestacado}
                        balancar={cd.balanco(id)}
                        {...props}
                      />
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </FeltTable>

      <ResultOverlay
        resultado={mostrarFim && fim ? 'vitoria' : null}
        detalhe="As 8 sequências estão completas!"
        aoJogarDeNovo={nova}
      />
    </GameShell>
  );
}

function textoRestantes(n: number) {
  return n === 1 ? 'Falta 1 distribuição' : `Faltam ${n} distribuições`;
}

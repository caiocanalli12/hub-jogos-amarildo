import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { GameShell } from '../../components/GameShell';
import { BigButton } from '../../components/BigButton';
import { FeltTable } from '../../components/FeltTable';
import { Modal } from '../../components/Modal';
import { ResultOverlay } from '../../components/ResultOverlay';
import { useClickOrDrag } from '../../hooks/useClickOrDrag';
import { useUndo } from '../../hooks/useUndo';
import { FOTO_RESERVA, MENSAGEM_RESERVA, NOMES_TEMA, fotoOuReserva, sortearTemaFoto, type Foto, type TemaFoto } from './foto';
import {
  ESTADO_INICIAL,
  FAIXA_VERTICAL,
  TOTAL,
  caminhoDaPeca,
  calcularLayout,
  colunaDaPeca,
  completo,
  desencaixarUltima,
  encaixar,
  estaEncaixada,
  gerarEncaixes,
  linhaDaPeca,
  pertoDoLugar,
  posicaoNaBandeja,
  posicaoNoTabuleiro,
  sortearBandeja,
  type Encaixes,
  type EstadoPuzzle,
} from './logic';
import { Peca, type Deslocamento } from './Peca';
import styles from './QuebraCabeca.module.css';

const VAO_VERTICAL = 10;
const UTM = 'utm_source=hub_de_jogos_amarildo&utm_medium=referral';

const indiceDoId = (id: string) => Number(id.slice(1));

export default function QuebraCabeca() {
  const idUnico = useId().replace(/:/g, '');
  const [tema, setTema] = useState<TemaFoto>(() => sortearTemaFoto());
  const [foto, setFoto] = useState<Foto | null>(null);
  const [encaixes, setEncaixes] = useState<Encaixes>(() => gerarEncaixes());
  /** bandeja[i] = em que casa da área de peças a peça i começa. */
  const [bandeja, setBandeja] = useState<number[]>(() => sortearBandeja());
  const { estado, push, undo, canUndo, reset } = useUndo<EstadoPuzzle>(ESTADO_INICIAL);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [verFoto, setVerFoto] = useState(false);
  const [mostrarFim, setMostrarFim] = useState(false);
  const [voos, setVoos] = useState<Record<number, Deslocamento>>({});
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);

  const areaRef = useRef<HTMLDivElement>(null);
  const tabuleiroRef = useRef<HTMLDivElement>(null);
  const token = useRef(0);
  const iniciou = useRef(false);
  const contadorVoo = useRef(0);
  const ultimoArrasto = useRef<{ origem: string; dx: number; dy: number } | null>(null);

  const carregando = foto === null;
  const fim = completo(estado);

  /* ----------------------------- Nova partida ----------------------------- */
  const nova = useCallback(async () => {
    const meu = ++token.current;
    const t = sortearTemaFoto();
    setTema(t);
    setFoto(null);
    setMostrarFim(false);
    setMensagem(null);
    setVoos({});
    reset(ESTADO_INICIAL);
    const f = await fotoOuReserva(t);
    if (meu !== token.current) return; // o jogador pediu outra partida enquanto buscava
    setEncaixes(gerarEncaixes());
    setBandeja(sortearBandeja());
    setFoto(f);
  }, [reset]);

  useEffect(() => {
    if (iniciou.current) return;
    iniciou.current = true;
    void nova();
  }, [nova]);

  /* ----------------------------- Medidas ----------------------------- */
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const medir = () => setArea({ w: Math.floor(el.clientWidth), h: Math.floor(el.clientHeight) });
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const layout = useMemo(() => (area ? calcularLayout(area.w, area.h) : null), [area]);

  const caminhos = useMemo(
    () => (layout ? Array.from({ length: TOTAL }, (_, i) => caminhoDaPeca(encaixes, i, layout.w, layout.h, layout.k)) : []),
    [layout, encaixes],
  );

  /* ----------------------------- Mensagens ----------------------------- */
  useEffect(() => {
    if (!mensagem) return;
    const t = window.setTimeout(() => setMensagem(null), 2600);
    return () => window.clearTimeout(t);
  }, [mensagem]);

  // Brilho no fim, depois a comemoração.
  useEffect(() => {
    if (!fim) return;
    const t = window.setTimeout(() => setMostrarFim(true), 1800);
    return () => window.clearTimeout(t);
  }, [fim]);

  /* ----------------------------- Jogadas ----------------------------- */
  const voar = (indice: number, de: { x: number; y: number }) =>
    setVoos((v) => ({ ...v, [indice]: { ...de, id: ++contadorVoo.current } }));

  const encaixarPeca = (indice: number) => {
    if (!layout || estaEncaixada(estado, indice)) return;
    const tray = posicaoNaBandeja(layout, bandeja[indice]);
    const arrasto = ultimoArrasto.current?.origem === `p${indice}` ? ultimoArrasto.current : null;
    voar(indice, { x: tray.x + (arrasto?.dx ?? 0), y: tray.y + (arrasto?.dy ?? 0) });
    push(encaixar(estado, indice));
    ultimoArrasto.current = null;
    setMensagem(estado.encaixadas.length + 1 === TOTAL ? null : 'Encaixou! Muito bem.');
  };

  const desfazer = () => {
    if (!layout || fim) return;
    const { indice } = desencaixarUltima(estado);
    if (indice === null) return;
    voar(indice, posicaoNoTabuleiro(layout, indice));
    undo();
    setMensagem(null);
  };

  const cd = useClickOrDrag({
    desativado: carregando || fim,
    podeSelecionar: (id) => !estaEncaixada(estado, indiceDoId(id)),
    // Só o lugar certo vale. (Não mostramos esse destino brilhando: seria entregar a resposta.)
    destinosValidos: (id) => [`c${indiceDoId(id)}`],
    aoMover: (origem) => encaixarPeca(indiceDoId(origem)),
    aoInvalido: () => setMensagem('Essa peça não vai aí. Tente outro lugar!'),
    // Soltou com o centro da peça a até 30px do lugar certo? Encaixa.
    destinoAoSoltar: (origem, ret) => {
      const caixa = tabuleiroRef.current?.getBoundingClientRect();
      if (!caixa || !layout) return null;
      const i = indiceDoId(origem);
      const alvo = { x: caixa.left + (colunaDaPeca(i) + 0.5) * layout.w, y: caixa.top + (linhaDaPeca(i) + 0.5) * layout.h };
      return pertoDoLugar({ x: ret.left + ret.width / 2, y: ret.top + ret.height / 2 }, alvo) ? `c${i}` : null;
    },
  });

  if (cd.arrasto && !cd.arrasto.voltando) ultimoArrasto.current = { origem: cd.arrasto.origem, dx: cd.arrasto.dx, dy: cd.arrasto.dy };

  /* ----------------------------- Tela ----------------------------- */
  const rotuloTema = `Tema: ${foto?.reserva ? 'Amarildo' : NOMES_TEMA[tema]}`;
  const textoMensagem = mensagem ?? (foto?.reserva ? MENSAGEM_RESERVA : null);

  const colunaAltura = layout ? layout.tabuleiroH + 2 * FAIXA_VERTICAL + 2 * VAO_VERTICAL : 0;
  const colunaEstilo =
    layout && area
      ? {
          width: layout.tabuleiroW,
          left: Math.round((area.w - layout.tabuleiroW) / 2),
          top: Math.max(0, Math.round((area.h - colunaAltura) / 2)),
        }
      : undefined;

  return (
    <GameShell
      titulo="Quebra-Cabeça"
      aoNovaPartida={nova}
      emAndamento={estado.encaixadas.length > 0 && !fim}
      acoesExtras={
        <BigButton icone="↶" onClick={desfazer} disabled={!canUndo || fim || carregando}>
          Desfazer
        </BigButton>
      }
    >
      <FeltTable compacta>
        <div ref={areaRef} className={styles.palco}>
          {carregando && (
            <div className={styles.carregando} role="status">
              <span className={styles.pilula}>{rotuloTema}</span>
              <div className={styles.cartaoCarregando}>
                <span className={styles.roda} aria-hidden="true" />
                Buscando uma foto bonita…
              </div>
            </div>
          )}

          {!carregando && layout && foto && (
            <div className={styles.coluna} style={colunaEstilo}>
              <div className={styles.faixa}>
                <span className={styles.pilula}>
                  {rotuloTema} · {estado.encaixadas.length} de {TOTAL}
                </span>
                <BigButton variante="neutra" icone="🖼️" onClick={() => setVerFoto(true)}>
                  Ver a foto
                </BigButton>
              </div>

              <div
                ref={tabuleiroRef}
                className={`${styles.tabuleiro} ${fim ? styles.completo : ''}`}
                style={{ width: layout.tabuleiroW, height: layout.tabuleiroH, margin: `${VAO_VERTICAL}px 0` }}
              >
                {/* contorno levemente marcado das peças */}
                <svg className={styles.guia} width={layout.tabuleiroW} height={layout.tabuleiroH} aria-hidden="true">
                  {caminhos.map((d, i) => (
                    <path key={i} d={d} />
                  ))}
                </svg>

                {/* lugares do tabuleiro (destinos do clique) */}
                {Array.from({ length: TOTAL }, (_, i) => (
                  <div
                    key={i}
                    {...cd.propsDestino(`c${i}`)}
                    tabIndex={-1}
                    className={styles.casa}
                    style={{
                      left: colunaDaPeca(i) * layout.w,
                      top: linhaDaPeca(i) * layout.h,
                      width: layout.w,
                      height: layout.h,
                      cursor: cd.selecionado ? 'pointer' : 'default',
                    }}
                  />
                ))}

                {caminhos.map((caminho, i) => {
                  const fixa = estaEncaixada(estado, i);
                  const pos = fixa ? posicaoNoTabuleiro(layout, i) : posicaoNaBandeja(layout, bandeja[i]);
                  const arrastando = cd.arrasto?.origem === `p${i}`;
                  return (
                    <Peca
                      key={`${i}-${foto.url}`}
                      indice={i}
                      layout={layout}
                      caminho={caminho}
                      foto={foto.url}
                      fotoPeloTopo={foto.reserva}
                      idUnico={idUnico}
                      x={pos.x}
                      y={pos.y}
                      desde={voos[i]}
                      z={fixa ? 800 : arrastando ? 1000 : cd.ehSelecionado(`p${i}`) ? 500 : 10 + bandeja[i]}
                      encaixada={fixa}
                      selecionada={cd.ehSelecionado(`p${i}`)}
                      balanco={cd.balanco(`p${i}`)}
                      completo={fim}
                      origem={fixa ? undefined : cd.propsOrigem(`p${i}`)}
                    />
                  );
                })}
                <div className={styles.brilho} aria-hidden="true" />
              </div>

              <div className={styles.faixa}>
                {textoMensagem && (
                  <p className={styles.mensagem} role="status">
                    {textoMensagem}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </FeltTable>

      <p className={styles.credito}>
        {foto && !foto.reserva && foto.autor && foto.autorUrl ? (
          <>
            Foto de{' '}
            <a href={foto.autorUrl} target="_blank" rel="noopener noreferrer">
              {foto.autor}
            </a>{' '}
            no{' '}
            <a href={`https://unsplash.com/?${UTM}`} target="_blank" rel="noopener noreferrer">
              Unsplash
            </a>
          </>
        ) : (
          ' '
        )}
      </p>

      <Modal
        aberto={verFoto}
        titulo="A foto completa"
        largura={920}
        aoFechar={() => setVerFoto(false)}
        acoes={
          <BigButton variante="primaria" tamanho="grande" onClick={() => setVerFoto(false)} data-autofoco>
            Fechar
          </BigButton>
        }
      >
        <img
          className={styles.fotoGrande}
          src={(foto ?? FOTO_RESERVA).url}
          alt={`Foto completa do quebra-cabeça, tema ${NOMES_TEMA[tema]}`}
        />
      </Modal>

      <ResultOverlay
        resultado={mostrarFim && fim ? 'vitoria' : null}
        tituloPersonalizado="Quebra-cabeça completo!"
        textoJogarDeNovo="Nova foto"
        aoJogarDeNovo={nova}
      />
    </GameShell>
  );
}

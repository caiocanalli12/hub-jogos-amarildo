import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { GameShell } from '../../components/GameShell';
import { BigButton } from '../../components/BigButton';
import { FeltTable } from '../../components/FeltTable';
import { StatusBar, type TomStatus } from '../../components/StatusBar';
import { ResultOverlay } from '../../components/ResultOverlay';
import { Modal } from '../../components/Modal';
import { Retrato } from '../../components/Retrato';
import { SpeechBubble } from '../../components/SpeechBubble';
import { IconeNaipe, PlayingCard } from '../../components/PlayingCard';
import { useClickOrDrag } from '../../hooks/useClickOrDrag';
import { useBotTurn } from '../../hooks/useBotTurn';
import { decidirAcao } from './ai';
import {
  REGRAS,
  contabilizar,
  decidirMaoDeX,
  jogadaVencedora,
  jogarCarta,
  novoJogo,
  pedir,
  podeAumentar,
  podeCobrir,
  podeJogar,
  podePedir,
  proximaMao,
  proximoPedido,
  responder,
  rodadaAtual,
  vencedorDoJogo,
  type Jogada,
  type Jogo,
  type Mao,
  type Resposta,
  type ResultadoMao,
  type Variante,
} from './logic';
import styles from './Truco.module.css';

type Fala = { texto: string; tipo: 'normal' | 'grito' } | null;

/** O Caio precisa fazer algo agora? */
function caioPrecisaAgir(m: Mao) {
  if (m.resultado) return false;
  if (m.decisao) return m.decisao === 'caio';
  if (m.pedido) return m.pedido.quem === 'jogador';
  return m.vez === 'caio';
}

function textoResumo(r: ResultadoMao): string {
  if (r.vencedor === null) return 'Empatou tudo! Ninguém pontua.';
  if (r.vencedor === 'jogador')
    return r.motivo === 'correu' ? `O Caio correu! Você ganhou +${r.pontos}` : `Você ganhou a mão! +${r.pontos}`;
  return r.motivo === 'correu' ? `Você correu. O Caio ganhou +${r.pontos}` : `O Caio ganhou a mão. +${r.pontos} para ele`;
}

export default function Truco() {
  const [variante, setVariante] = useState<Variante | null>(null);
  const [jogo, setJogo] = useState<Jogo | null>(null);
  const [pausa, setPausa] = useState(false);
  const [fala, setFala] = useState<Fala>(null);
  const [mostrarFim, setMostrarFim] = useState(false);
  const timerFala = useRef<number>(0);

  const regras = variante ? REGRAS[variante] : null;
  const mao = jogo?.mao ?? null;
  const vencedor = jogo ? vencedorDoJogo(jogo) : null;

  const comecar = useCallback((v: Variante) => {
    setVariante(v);
    setJogo(novoJogo(v));
    setPausa(false);
    setFala(null);
    setMostrarFim(false);
  }, []);

  const voltarEscolha = useCallback(() => {
    setVariante(null);
    setJogo(null);
    setFala(null);
    setMostrarFim(false);
  }, []);

  const falar = (texto: string, tipo: 'normal' | 'grito' = 'normal', ms = 1800) => {
    window.clearTimeout(timerFala.current);
    setFala({ texto, tipo });
    timerFala.current = window.setTimeout(() => setFala(null), ms);
  };
  useEffect(() => () => window.clearTimeout(timerFala.current), []);

  /* ------------- Pausa para ver a rodada que acabou de fechar ------------- */
  const fechadas = mao ? rodadaAtual(mao) : 0;
  const fechadasAntes = useRef(0);
  useEffect(() => {
    if (fechadas > fechadasAntes.current) {
      fechadasAntes.current = fechadas;
      setPausa(true);
      const t = window.setTimeout(() => setPausa(false), 1500);
      return () => window.clearTimeout(t);
    }
    fechadasAntes.current = fechadas;
    setPausa(false);
  }, [fechadas]);

  /* ------------- Fim da mão: soma os pontos depois de um instante ------------- */
  const resultado = mao?.resultado ?? null;
  const contabilizada = jogo?.contabilizada ?? false;
  useEffect(() => {
    if (!resultado || contabilizada) return;
    const t = window.setTimeout(() => setJogo((j) => (j ? contabilizar(j) : j)), 1600);
    return () => window.clearTimeout(t);
  }, [resultado, contabilizada]);

  useEffect(() => {
    if (!vencedor) return;
    const t = window.setTimeout(() => setMostrarFim(true), 1200);
    return () => window.clearTimeout(t);
  }, [vencedor]);

  const atualizarMao = (nova: Mao | null) => {
    if (nova) setJogo((j) => (j ? { ...j, mao: nova } : j));
  };

  /* ----------------------------- Bot Caio ----------------------------- */
  const { pensando } = useBotTurn({
    ativo: !!mao && !!regras && !pausa && !vencedor && caioPrecisaAgir(mao),
    chave: mao,
    jogar: () => {
      if (!jogo || !regras) return;
      const m = jogo.mao;
      const acao = decidirAcao(m, regras, jogo.placar);
      if (!acao) return;
      switch (acao.tipo) {
        case 'jogar':
          atualizarMao(jogarCarta(m, regras, 'caio', acao.cartaId, acao.coberta));
          break;
        case 'pedir':
          window.clearTimeout(timerFala.current);
          setFala(null);
          atualizarMao(pedir(m, regras, 'caio'));
          break;
        case 'responder': {
          if (acao.resposta === 'aceitar') falar('Aceito!');
          if (acao.resposta === 'correr') falar('Corro!');
          if (acao.resposta === 'aumentar') {
            window.clearTimeout(timerFala.current);
            setFala(null);
          }
          atualizarMao(responder(m, regras, 'caio', acao.resposta));
          break;
        }
        case 'decidir':
          falar(acao.escolha === 'jogar' ? 'Vou jogar!' : 'Essa eu corro!');
          atualizarMao(decidirMaoDeX(m, regras, 'caio', acao.escolha));
          break;
      }
    },
  });

  /* ----------------------------- Amarildo ----------------------------- */
  const minhaVez = !!mao && podeJogar(mao, 'jogador') && !pausa && !vencedor;

  const jogarMinha = (cartaId: string, coberta = false) => {
    if (!mao || !regras || !minhaVez) return;
    atualizarMao(jogarCarta(mao, regras, 'jogador', cartaId, coberta));
  };

  const cd = useClickOrDrag({
    desativado: !minhaVez,
    destinosValidos: () => ['mesa'],
    aoMover: (origem) => jogarMinha(origem.slice(1)),
    aoClicarSelecionado: (origem) => jogarMinha(origem.slice(1)),
  });

  const pedirTruco = () => {
    if (!mao || !regras || !podePedir(mao, regras, 'jogador') || pausa) return;
    cd.cancelar();
    atualizarMao(pedir(mao, regras, 'jogador'));
  };

  const responderCaio = (r: Resposta) => {
    if (!mao || !regras) return;
    atualizarMao(responder(mao, regras, 'jogador', r));
  };

  const decidirMinha = (escolha: 'jogar' | 'correr') => {
    if (!mao || !regras) return;
    atualizarMao(decidirMaoDeX(mao, regras, 'jogador', escolha));
  };

  /* ----------------------------- Escolha da variante ----------------------------- */
  if (!variante || !jogo || !regras || !mao) {
    return (
      <GameShell titulo="Truco">
        <FeltTable>
          <div className={styles.escolha}>
            <h2 className={styles.pergunta}>Qual truco vamos jogar?</h2>
            <div className={styles.opcoes}>
              {(['paulista', 'mineiro'] as const).map((v) => (
                <button key={v} type="button" className={styles.opcao} onClick={() => comecar(v)}>
                  <span className={styles.opcaoNome}>{REGRAS[v].nome}</span>
                  <span className={styles.opcaoTexto}>{REGRAS[v].descricao}</span>
                </button>
              ))}
            </div>
          </div>
        </FeltTable>
      </GameShell>
    );
  }

  /* ----------------------------- Mesa ----------------------------- */
  const ultima = mao.rodadas[mao.rodadas.length - 1];
  const rodadaNaMesa = ultima && (ultima.vencedor === null || pausa || mao.resultado) ? ultima : null;
  const vencedora = rodadaNaMesa ? jogadaVencedora(rodadaNaMesa) : null;
  const naMesa = (lado: 'jogador' | 'caio') => rodadaNaMesa?.jogadas.find((j) => j.lado === lado) ?? null;

  const pedidoDoCaio = mao.pedido?.quem === 'caio' ? mao.pedido : null;
  const nomePedidoCaio = pedidoDoCaio ? regras.aumentos[pedidoDoCaio.nivel].nome : '';
  const proximo = proximoPedido(mao, regras);
  const ferro = mao.tipo === 'ferro';
  const xNome = regras.maoDeX.nome;

  const balao: { texto: string; tipo: 'normal' | 'grito' | 'pensando' } | null = pedidoDoCaio
    ? { texto: `${nomePedidoCaio}!`, tipo: 'grito' }
    : pensando
      ? { texto: 'Caio está pensando…', tipo: 'pensando' }
      : fala;

  let mensagem: string;
  let tom: TomStatus = 'neutro';
  if (vencedor) {
    mensagem = vencedor === 'jogador' ? 'Você venceu, Amarildo!' : 'Não foi dessa vez! Bora a revanche?';
    tom = vencedor === 'jogador' ? 'acerto' : 'neutro';
  } else if (mao.resultado) {
    mensagem = textoResumo(mao.resultado);
    tom = mao.resultado.vencedor === 'jogador' ? 'acerto' : 'aviso';
  } else if (pedidoDoCaio) {
    mensagem = `O Caio pediu ${nomePedidoCaio}!`;
    tom = 'bot';
  } else if (mao.pedido) {
    mensagem = `Você pediu ${regras.aumentos[mao.pedido.nivel].nome}! O Caio vai responder`;
    tom = 'bot';
  } else if (mao.decisao === 'jogador') {
    mensagem = `${xNome}: você decide`;
    tom = 'jogador';
  } else if (mao.decisao === 'caio') {
    mensagem = `${xNome}: o Caio está decidindo`;
    tom = 'bot';
  } else if (pausa) {
    const v = ultima?.vencedor;
    mensagem = v === 'jogador' ? 'Você ganhou a rodada!' : v === 'caio' ? 'O Caio ganhou a rodada' : 'Rodada empatada';
  } else if (mao.vez === 'jogador') {
    mensagem = ferro ? `${regras.maoDeFerro.nome}! Jogue sem ver as cartas` : 'Sua vez!';
    tom = 'jogador';
  } else {
    mensagem = 'Vez do Caio';
    tom = 'bot';
  }

  const placar = jogo.placar;
  const resultadosRodadas = [0, 1, 2].map((i) => mao.rodadas[i]?.vencedor ?? null);
  const selecionada = cd.selecionado;

  return (
    <GameShell
      titulo={regras.nome}
      aoNovaPartida={voltarEscolha}
      emAndamento={!vencedor}
      status={<StatusBar mensagem={mensagem} tom={tom} />}
    >
      <FeltTable compacta>
        <div className={styles.layout}>
          {/* ----------- Área de jogo ----------- */}
          <div className={styles.jogo}>
            <div className={styles.linhaCaio}>
              <div className={styles.retrato}>
                <Retrato quem="caio" tamanho={76} ativo={caioPrecisaAgir(mao) && !pausa && !vencedor} />
              </div>
              <div className={styles.caio}>
                <div className={styles.maoCaio} aria-label={`O Caio tem ${mao.maos.caio.length} cartas`}>
                  {mao.maos.caio.map((c) => (
                    <PlayingCard key={c.id} valor={c.valor} naipe={c.naipe} virada tamanho="mini" />
                  ))}
                </div>
                <div className={`${styles.balao} ${balao?.tipo === 'grito' ? styles.balaoGrande : ''}`}>
                  <SpeechBubble texto={balao?.texto} tipo={balao?.tipo} lado="esquerda" />
                </div>
              </div>
            </div>

            <div {...cd.propsDestino('mesa')} className={`${styles.mesa} ${cd.selecionado ? styles.mesaAtiva : ''}`} aria-label="Mesa">
              {(['caio', 'jogador'] as const).map((lado) => {
                const j: Jogada | null = naMesa(lado);
                if (!j) return <div key={lado} className={styles.lugarMesa} />;
                return (
                  <motion.div
                    key={`${lado}-${j.carta.id}`}
                    className={styles.lugarMesa}
                    initial={{
                      opacity: 0,
                      y: lado === 'caio' ? -70 : 90,
                      scale: 0.9,
                    }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <PlayingCard
                      valor={j.carta.valor}
                      naipe={j.carta.naipe}
                      virada={j.coberta}
                      tamanho="pequena"
                      selecionada={!!vencedora && vencedora === j}
                    />
                    <span className={styles.quem}>{lado === 'caio' ? 'Caio' : 'Você'}</span>
                  </motion.div>
                );
              })}

              {mao.resultado && jogo.contabilizada && !vencedor && (
                <div className={styles.resumoFundo}>
                  <motion.div className={styles.resumo} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
                    <p>{textoResumo(mao.resultado)}</p>
                    <BigButton
                      variante="destaque"
                      tamanho="grande"
                      onClick={() => setJogo((j) => (j ? (proximaMao(j) ?? j) : j))}
                      data-autofoco
                    >
                      Próxima mão
                    </BigButton>
                  </motion.div>
                </div>
              )}
            </div>

            <div className={styles.linhaJogador}>
              <div className={styles.retrato}>
                <Retrato quem="amarildo" tamanho={76} ativo={minhaVez || !!(mao.pedido?.quem === 'caio') || mao.decisao === 'jogador'} />
              </div>
              <div className={styles.maoJogador}>
                {selecionada && podeCobrir(mao) && minhaVez && (
                  <button
                    type="button"
                    data-origem="coberta"
                    className={styles.coberta}
                    onClick={() => jogarMinha(selecionada.slice(1), true)}
                  >
                    Jogar coberta
                  </button>
                )}
                {mao.maos.jogador.map((c) => {
                  const id = `m${c.id}`;
                  return (
                    <PlayingCard
                      key={c.id}
                      valor={c.valor}
                      naipe={c.naipe}
                      virada={ferro}
                      tamanho="grande"
                      selecionada={cd.ehSelecionado(id)}
                      balancar={cd.balanco(id)}
                      {...(minhaVez ? cd.propsOrigem(id) : {})}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* ----------- Painel ----------- */}
          <aside className={styles.painel}>
            <div className={styles.placar} aria-label={`Amarildo ${placar.jogador} a ${placar.caio} Caio`}>
              <span className={styles.nome}>Amarildo</span>
              <span className={styles.nome}>Caio</span>
              <span className={styles.ponto}>{placar.jogador}</span>
              <span className={styles.ponto}>{placar.caio}</span>
              <span className={styles.vezes} aria-hidden="true">
                ×
              </span>
            </div>

            <p className={styles.vale}>
              Esta mão vale: <strong>{mao.valor}</strong>
            </p>

            <div className={styles.bolinhas} aria-label="Rodadas">
              {resultadosRodadas.map((r, i) => (
                <span key={i} className={styles.bolinhaItem}>
                  <span
                    className={`${styles.bolinha} ${r === 'jogador' ? styles.sua : r === 'caio' ? styles.doCaio : r === 'empate' ? styles.empate : ''}`}
                    aria-label={`${i + 1}ª rodada: ${r === 'jogador' ? 'sua' : r === 'caio' ? 'do Caio' : r === 'empate' ? 'empate' : 'ainda não jogada'}`}
                  />
                  {i + 1}ª
                </span>
              ))}
            </div>

            {mao.vira ? (
              <div className={styles.vira}>
                <div className={styles.viraCartas}>
                  <PlayingCard valor={mao.vira.valor} naipe="paus" virada tamanho={96} className={styles.monte} />
                  <PlayingCard valor={mao.vira.valor} naipe={mao.vira.naipe} tamanho={110} />
                </div>
                <div className={styles.viraTexto}>
                  <span className={styles.rotuloVira}>Vira</span>
                  <span>
                    Manilha: <strong>{mao.manilha}</strong>
                  </span>
                </div>
              </div>
            ) : (
              regras.manilhas.tipo === 'fixas' && (
                <div className={styles.manilhas}>
                  <span className={styles.rotuloVira}>Manilhas</span>
                  <ol>
                    {regras.manilhas.cartas.map((m) => (
                      <li key={m.nome}>
                        <strong>{m.valor}</strong> <IconeNaipe naipe={m.naipe} tamanho={20} /> {m.nome}
                      </li>
                    ))}
                  </ol>
                </div>
              )
            )}

            <BigButton
              variante="destaque"
              tamanho="grande"
              className={styles.truco}
              onClick={pedirTruco}
              disabled={!podePedir(mao, regras, 'jogador') || pausa || !!vencedor}
            >
              {(regras.aumentos[mao.proximoAumento]?.nome ?? regras.aumentos[regras.aumentos.length - 1].nome) + '!'}
            </BigButton>
          </aside>
        </div>
      </FeltTable>

      {/* O Caio pediu: aceitar, correr ou aumentar */}
      <Modal
        aberto={!!pedidoDoCaio && !mao.resultado}
        titulo={`O Caio pediu ${nomePedidoCaio}!`}
        largura={760}
        acoes={
          <>
            <BigButton variante="primaria" tamanho="grande" onClick={() => responderCaio('aceitar')} data-autofoco>
              Aceitar
            </BigButton>
            <BigButton variante="neutra" tamanho="grande" onClick={() => responderCaio('correr')}>
              Correr
            </BigButton>
            {podeAumentar(mao, regras, 'jogador') && (
              <BigButton variante="destaque" tamanho="grande" onClick={() => responderCaio('aumentar')}>
                Pedir {proximo?.nome}!
              </BigButton>
            )}
          </>
        }
      >
        {pedidoDoCaio && (
          <p className={styles.textoModal}>
            Se aceitar, a mão vale <strong>{regras.aumentos[pedidoDoCaio.nivel].valor}</strong>. Se correr, o Caio ganha{' '}
            <strong>{mao.valor}</strong>.
          </p>
        )}
      </Modal>

      {/* Mão de onze / dez */}
      <Modal
        aberto={mao.decisao === 'jogador' && !pausa}
        titulo={`${xNome}!`}
        largura={760}
        acoes={
          <>
            <BigButton variante="destaque" tamanho="grande" onClick={() => decidirMinha('jogar')} data-autofoco>
              Jogar (vale {regras.maoDeX.valorJogar})
            </BigButton>
            <BigButton variante="neutra" tamanho="grande" onClick={() => decidirMinha('correr')}>
              Correr (o Caio ganha {regras.maoDeX.pontosCorrer})
            </BigButton>
          </>
        }
      >
        <p className={styles.textoModal}>Você tem {regras.maoDeX.pontos} pontos. Veja suas cartas: quer jogar esta mão?</p>
        <div className={styles.cartasModal}>
          {mao.maos.jogador.map((c) => (
            <PlayingCard key={c.id} valor={c.valor} naipe={c.naipe} tamanho="pequena" />
          ))}
        </div>
      </Modal>

      <ResultOverlay
        resultado={mostrarFim && vencedor ? (vencedor === 'jogador' ? 'vitoria' : 'derrota') : null}
        detalhe={`Amarildo ${placar.jogador} × ${placar.caio} Caio`}
        aoJogarDeNovo={() => comecar(variante)}
      />
    </GameShell>
  );
}

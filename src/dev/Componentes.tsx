/* Página interna de conferência visual: /dev/componentes (sem link no hub). */
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BigButton } from '../components/BigButton';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { GameShell } from '../components/GameShell';
import { FeltTable } from '../components/FeltTable';
import { BotAvatar } from '../components/BotAvatar';
import { SpeechBubble } from '../components/SpeechBubble';
import { StatusBar } from '../components/StatusBar';
import { ResultOverlay, type Resultado } from '../components/ResultOverlay';
import { CardSlot, NAIPES, PlayingCard, VALORES, type Naipe, type Valor } from '../components/PlayingCard';
import { useUndo } from '../hooks/useUndo';
import { useClickOrDrag } from '../hooks/useClickOrDrag';
import { useBotTurn } from '../hooks/useBotTurn';
import { JOGOS } from '../hub/jogos';
import styles from './Componentes.module.css';

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className={styles.secao}>
      <h2 className={styles.tituloSecao}>{titulo}</h2>
      {children}
    </section>
  );
}

export default function Componentes() {
  return (
    <div className={styles.pagina}>
      <header className={styles.topo}>
        <h1 className={styles.titulo}>Componentes — conferência visual</h1>
        <Link to="/" className={styles.voltar}>
          ← Voltar ao hub
        </Link>
      </header>

      <Secao titulo="BigButton">
        <div className={styles.linha}>
          <BigButton variante="primaria">Primária</BigButton>
          <BigButton variante="secundaria">Secundária</BigButton>
          <BigButton variante="destaque">Destaque</BigButton>
          <BigButton variante="perigo">Perigo</BigButton>
          <BigButton variante="neutra">Neutra</BigButton>
          <BigButton variante="primaria" icone="↶">
            Desfazer
          </BigButton>
          <BigButton variante="primaria" disabled>
            Desativado
          </BigButton>
        </div>
        <div className={styles.linha}>
          <BigButton variante="destaque" tamanho="grande">
            Jogar de novo
          </BigButton>
          <BigButton variante="primaria" tamanho="grande">
            Voltar ao início
          </BigButton>
        </div>
      </Secao>

      <DemoModais />

      <Secao titulo="StatusBar">
        <div className={styles.coluna}>
          <StatusBar mensagem="Sua vez!" tom="jogador" esquerda="Você: 6 pontos" direita="Caio: 4 pontos" />
          <StatusBar mensagem="Vez do Caio" tom="bot" />
          <StatusBar mensagem="Escolha uma carta para começar" tom="neutro" />
          <StatusBar mensagem="Boa! Jogada certinha." tom="acerto" />
          <StatusBar mensagem="Essa carta não vai aí. Tente outra!" tom="aviso" />
        </div>
      </Secao>

      <Secao titulo="BotAvatar e SpeechBubble">
        <div className={styles.linha}>
          <BotAvatar />
          <BotAvatar ativo />
          <BotAvatar tamanho={64} />
          <SpeechBubble texto="Caio está pensando" tipo="pensando" />
          <SpeechBubble texto="Boa jogada!" lado="direita" />
          <SpeechBubble texto="TRUCO!" tipo="grito" lado="baixo" />
          <SpeechBubble texto="UNO!" tipo="grito" lado="cima" />
        </div>
      </Secao>

      <Secao titulo="FeltTable (com Caio e cartas)">
        <div style={{ height: 360, display: 'flex' }}>
          <FeltTable>
            <div className={styles.mesaDemo}>
              <div className={styles.linha}>
                <BotAvatar ativo sobre="feltro" />
                <SpeechBubble texto="Caio está pensando" tipo="pensando" />
              </div>
              <div className={styles.linha}>
                <PlayingCard valor="7" naipe="copas" tamanho="pequena" virada />
                <PlayingCard valor="A" naipe="espadas" tamanho="pequena" />
                <PlayingCard valor="Q" naipe="ouros" tamanho="pequena" selecionada />
                <PlayingCard valor="K" naipe="paus" tamanho="pequena" destacada />
                <CardSlot tamanho="pequena" rotulo="Monte" />
              </div>
            </div>
          </FeltTable>
        </div>
      </Secao>

      <DemoCartas />
      <DemoClickOrDrag />
      <DemoHooks />

      <Secao titulo="GameShell (prévia)">
        <div className={styles.moldura}>
          <GameShell
            titulo="Jogo de Exemplo"
            emAndamento
            aoNovaPartida={() => undefined}
            acoesExtras={<BigButton icone="↶">Desfazer</BigButton>}
            status={<StatusBar mensagem="Sua vez!" tom="jogador" />}
          >
            <FeltTable>
              <p className={styles.textoFeltro}>Área do jogo</p>
            </FeltTable>
          </GameShell>
        </div>
      </Secao>

      <Secao titulo="Ilustrações do hub">
        <div className={styles.grade}>
          {JOGOS.map(({ id, nome, Ilustracao }) => (
            <figure key={id} className={styles.ilustra}>
              <div style={{ height: 150 }}>
                <Ilustracao />
              </div>
              <figcaption>{nome}</figcaption>
            </figure>
          ))}
        </div>
      </Secao>
    </div>
  );
}

function DemoModais() {
  const [modal, setModal] = useState(false);
  const [confirma, setConfirma] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  return (
    <Secao titulo="Modal, ConfirmDialog e ResultOverlay">
      <div className={styles.linha}>
        <BigButton onClick={() => setModal(true)}>Abrir Modal</BigButton>
        <BigButton variante="secundaria" onClick={() => setConfirma(true)}>
          Abrir ConfirmDialog
        </BigButton>
        <BigButton variante="destaque" onClick={() => setResultado('vitoria')}>
          Vitória
        </BigButton>
        <BigButton variante="neutra" onClick={() => setResultado('derrota')}>
          Derrota
        </BigButton>
        <BigButton variante="neutra" onClick={() => setResultado('empate')}>
          Empate
        </BigButton>
      </div>
      <Modal
        aberto={modal}
        titulo="Escolha o modo"
        aoFechar={() => setModal(false)}
        acoes={
          <>
            <BigButton variante="primaria" tamanho="grande" onClick={() => setModal(false)}>
              Paulista
            </BigButton>
            <BigButton variante="secundaria" tamanho="grande" onClick={() => setModal(false)}>
              Mineiro
            </BigButton>
          </>
        }
      >
        Um modal comum, com botões grandes.
      </Modal>
      <ConfirmDialog
        aberto={confirma}
        titulo="Voltar ao início?"
        mensagem="Quer mesmo sair? A partida atual será perdida."
        textoConfirmar="Sim, sair"
        textoCancelar="Continuar jogando"
        varianteConfirmar="destaque"
        aoConfirmar={() => setConfirma(false)}
        aoCancelar={() => setConfirma(false)}
      />
      <ResultOverlay
        resultado={resultado}
        detalhe={resultado === 'vitoria' ? 'Placar: 12 a 8' : undefined}
        aoJogarDeNovo={() => setResultado(null)}
        aoVoltarInicio={() => setResultado(null)}
      />
    </Secao>
  );
}

function DemoCartas() {
  const [viradas, setViradas] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [tremor, setTremor] = useState(0);
  return (
    <>
      <Secao titulo="PlayingCard — as 52 cartas e o verso">
        <div className={styles.linha}>
          <BigButton onClick={() => setViradas((v) => !v)}>{viradas ? 'Desvirar todas' : 'Virar todas (flip 3D)'}</BigButton>
          <span className={styles.dica}>Clique numa carta para selecioná-la.</span>
        </div>
        {NAIPES.map((naipe: Naipe) => (
          <div key={naipe} className={styles.fileira}>
            {VALORES.map((valor: Valor) => {
              const id = valor + naipe;
              return (
                <PlayingCard
                  key={id}
                  valor={valor}
                  naipe={naipe}
                  tamanho="media"
                  virada={viradas}
                  selecionada={sel === id}
                  onClick={() => setSel((s) => (s === id ? null : id))}
                />
              );
            })}
          </div>
        ))}
      </Secao>
      <Secao titulo="PlayingCard — tamanhos e estados">
        <div className={styles.linhaBase}>
          <PlayingCard valor="K" naipe="copas" tamanho="mini" />
          <PlayingCard valor="K" naipe="copas" tamanho="pequena" />
          <PlayingCard valor="K" naipe="copas" tamanho="media" />
          <PlayingCard valor="K" naipe="copas" tamanho="grande" />
          <PlayingCard valor="A" naipe="espadas" tamanho="grande" virada />
          <PlayingCard valor="10" naipe="ouros" tamanho="grande" selecionada />
          <PlayingCard valor="J" naipe="paus" tamanho="grande" destacada />
          <div className={styles.coluna}>
            <PlayingCard valor="Q" naipe="espadas" tamanho="media" balancar={tremor} />
            <BigButton variante="neutra" onClick={() => setTremor((t) => t + 1)}>
              Balançar
            </BigButton>
          </div>
        </div>
      </Secao>
    </>
  );
}

/* Demonstração do useClickOrDrag: leve as cartas até a vaga do mesmo naipe. */
type Lugar = 'mao' | 'copas' | 'espadas';
interface EstadoDemo {
  cartas: { id: string; valor: Valor; naipe: Naipe; lugar: Lugar }[];
}
const INICIO_DEMO: EstadoDemo = {
  cartas: [
    { id: 'c1', valor: '5', naipe: 'copas', lugar: 'mao' },
    { id: 'c2', valor: '9', naipe: 'espadas', lugar: 'mao' },
    { id: 'c3', valor: 'Q', naipe: 'copas', lugar: 'mao' },
    { id: 'c4', valor: 'A', naipe: 'espadas', lugar: 'mao' },
  ],
};

function DemoClickOrDrag() {
  const { estado, push, undo, canUndo, reset } = useUndo<EstadoDemo>(INICIO_DEMO);
  const [msg, setMsg] = useState('Clique numa carta e depois na vaga, ou arraste.');
  const cd = useClickOrDrag({
    podeSelecionar: (id) => estado.cartas.some((c) => c.id === id && c.lugar === 'mao'),
    destinosValidos: (id) => {
      const c = estado.cartas.find((x) => x.id === id);
      return c ? [c.naipe] : [];
    },
    aoMover: (id, destino) => {
      push({ cartas: estado.cartas.map((c) => (c.id === id ? { ...c, lugar: destino as Lugar } : c)) });
      setMsg('Boa! Carta no lugar certo.');
    },
    aoInvalido: () => setMsg('Essa carta não vai aí. Tente a outra vaga!'),
  });

  const naMao = estado.cartas.filter((c) => c.lugar === 'mao');
  return (
    <Secao titulo="useClickOrDrag + useUndo (clique-clique ou arraste)">
      <div className={styles.linha}>
        <BigButton icone="↶" onClick={undo} disabled={!canUndo}>
          Desfazer
        </BigButton>
        <BigButton variante="neutra" onClick={() => reset(INICIO_DEMO)}>
          Recomeçar
        </BigButton>
        <span className={styles.dica}>{msg}</span>
      </div>
      <div style={{ height: 330, display: 'flex', marginTop: 16 }}>
        <FeltTable>
          <div className={styles.demoArraste}>
            <div className={styles.linha}>
              {naMao.map((c) => (
                <PlayingCard
                  key={c.id}
                  valor={c.valor}
                  naipe={c.naipe}
                  tamanho="pequena"
                  selecionada={cd.ehSelecionado(c.id)}
                  balancar={cd.balanco(c.id)}
                  {...cd.propsOrigem(c.id)}
                />
              ))}
            </div>
            <div className={styles.linha}>
              {(['copas', 'espadas'] as const).map((lugar) => {
                const aqui = estado.cartas.filter((c) => c.lugar === lugar);
                const topo = aqui[aqui.length - 1];
                return (
                  <div key={lugar} {...cd.propsDestino(lugar)}>
                    {topo ? (
                      <PlayingCard valor={topo.valor} naipe={topo.naipe} tamanho="pequena" destacada={cd.ehDestinoValido(lugar)} />
                    ) : (
                      <CardSlot tamanho="pequena" rotulo={lugar === 'copas' ? 'Copas' : 'Espadas'} destacada={cd.ehDestinoValido(lugar)} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </FeltTable>
      </div>
    </Secao>
  );
}

function DemoHooks() {
  const [vezDoCaio, setVezDoCaio] = useState(false);
  const [jogadas, setJogadas] = useState(0);
  const { pensando } = useBotTurn({
    ativo: vezDoCaio,
    jogar: () => {
      setJogadas((n) => n + 1);
      setVezDoCaio(false);
    },
  });
  return (
    <Secao titulo="useBotTurn">
      <div className={styles.linha}>
        <BigButton onClick={() => setVezDoCaio(true)} disabled={vezDoCaio}>
          Passar a vez para o Caio
        </BigButton>
        <BotAvatar ativo={vezDoCaio} />
        <SpeechBubble texto={pensando ? 'Caio está pensando' : jogadas > 0 ? `Joguei! (${jogadas})` : undefined} tipo={pensando ? 'pensando' : 'normal'} />
      </div>
    </Secao>
  );
}

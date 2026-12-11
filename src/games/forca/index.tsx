import { useCallback, useEffect, useState } from 'react';
import { GameShell } from '../../components/GameShell';
import { StatusBar } from '../../components/StatusBar';
import { ResultOverlay } from '../../components/ResultOverlay';
import { TemaPicker } from '../../components/TemaPicker';
import { TEMAS, type TemaId } from '../../data/palavras';
import { ForcaDesenho } from './ForcaDesenho';
import {
  ALFABETO,
  MAX_ERROS,
  casasDaPalavra,
  contarErros,
  letraDaTecla,
  letrasCertas,
  letrasErradas,
  novaPartida,
  sortearSemRepetir,
  statusDoJogo,
  tentar,
  type CasaForca,
  type EstadoForca,
} from './logic';
import styles from './Forca.module.css';

/** Palavras que já saíram nesta sessão, por tema (não repete até esgotar o tema). */
const jaSairam: Partial<Record<TemaId, string[]>> = {};

function sortearPalavra(tema: TemaId): string {
  const r = sortearSemRepetir(TEMAS[tema].palavras, jaSairam[tema] ?? []);
  jaSairam[tema] = r.jaSairam;
  return r.palavra;
}

export default function Forca() {
  const [tema, setTema] = useState<TemaId | null>(null);
  const [estado, setEstado] = useState<EstadoForca | null>(null);
  const [mostrarFim, setMostrarFim] = useState(false);

  const status = estado ? statusDoJogo(estado) : 'jogando';

  const comecar = useCallback((t: TemaId) => {
    setTema(t);
    setEstado(novaPartida(sortearPalavra(t)));
    setMostrarFim(false);
  }, []);

  const proxima = useCallback(() => {
    if (tema) comecar(tema);
  }, [tema, comecar]);

  const trocarTema = useCallback(() => {
    setTema(null);
    setEstado(null);
    setMostrarFim(false);
  }, []);

  const escolherLetra = useCallback((letra: string) => {
    setEstado((e) => (e ? tentar(e, letra) : e));
  }, []);

  // Teclado físico.
  useEffect(() => {
    if (!estado || status !== 'jogando') return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const letra = letraDaTecla(e.key);
      if (!letra) return;
      e.preventDefault();
      escolherLetra(letra);
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [estado, status, escolherLetra]);

  // Dá um instante para ver a última letra / o boneco antes de mostrar o resultado.
  useEffect(() => {
    if (status === 'jogando') return;
    const t = window.setTimeout(() => setMostrarFim(true), status === 'ganhou' ? 700 : 900);
    return () => window.clearTimeout(t);
  }, [status, estado?.palavra]);

  if (!tema || !estado) {
    return (
      <GameShell titulo="Forca">
        <TemaPicker aoEscolher={comecar} />
      </GameShell>
    );
  }

  const erros = contarErros(estado);
  const certas = letrasCertas(estado);
  const erradas = letrasErradas(estado);

  return (
    <GameShell
      titulo="Forca"
      aoNovaPartida={proxima}
      status={<StatusBar mensagem={`Tema: ${TEMAS[tema].nome}`} tom="neutro" direita={`Erros: ${erros} de ${MAX_ERROS}`} />}
    >
      <div className={styles.jogo}>
        <div className={styles.palco}>
          <div className={styles.desenhoCaixa}>
            <ForcaDesenho erros={erros} />
          </div>
          <Palavra casas={casasDaPalavra(estado)} perdeu={status === 'perdeu'} />
        </div>

        <div className={styles.teclado} role="group" aria-label="Teclado de letras">
          {ALFABETO.map((letra) => {
            const acertou = certas.includes(letra);
            const errou = erradas.includes(letra);
            const usada = acertou || errou;
            return (
              <button
                key={letra}
                type="button"
                className={`${styles.tecla} ${acertou ? styles.acerto : ''} ${errou ? styles.erro : ''}`}
                aria-disabled={usada || status !== 'jogando'}
                aria-label={`Letra ${letra}${acertou ? ', acertou' : errou ? ', errou' : ''}`}
                onClick={() => {
                  if (!usada && status === 'jogando') escolherLetra(letra);
                }}
              >
                {letra}
              </button>
            );
          })}
        </div>
      </div>

      <ResultOverlay
        resultado={mostrarFim && status !== 'jogando' ? (status === 'ganhou' ? 'vitoria' : 'derrota') : null}
        tituloPersonalizado={status === 'ganhou' ? 'Você acertou!' : `A palavra era: ${estado.palavra}`}
        detalhe={
          status === 'ganhou' ? (
            <span className={styles.palavraFinal}>{estado.palavra}</span>
          ) : (
            'Não foi dessa vez! Bora a próxima?'
          )
        }
        textoJogarDeNovo="Próxima palavra"
        textoVoltar="Trocar tema"
        aoJogarDeNovo={proxima}
        aoVoltarInicio={trocarTema}
      />
    </GameShell>
  );
}

/** A palavra em "tracinhos". Espaços e hífens já aparecem preenchidos. */
function Palavra({ casas, perdeu }: { casas: CasaForca[]; perdeu: boolean }) {
  const total = casas.length;
  const tamanho = total > 16 ? 'p' : total > 11 ? 'm' : 'g';

  // Junta as letras em "palavras" que não quebram no meio; o espaço é onde a linha pode quebrar.
  const grupos: { chave: number; casas: { casa: CasaForca; i: number }[] }[] = [];
  let atual: { casa: CasaForca; i: number }[] = [];
  casas.forEach((casa, i) => {
    if (casa.tipo === 'espaco') {
      grupos.push({ chave: i, casas: atual });
      atual = [];
    } else atual.push({ casa, i });
  });
  grupos.push({ chave: total, casas: atual });

  return (
    <div className={`${styles.palavra} ${styles[`tam_${tamanho}`]}`} aria-label={`Palavra com ${total} caracteres`}>
      {grupos.map((g) => (
        <div key={g.chave} className={styles.grupo}>
          {g.casas.map(({ casa, i }) =>
            casa.tipo === 'hifen' ? (
              <span key={i} className={styles.hifen} aria-label="hífen">
                -
              </span>
            ) : (
              <span
                key={i}
                className={`${styles.casa} ${casa.revelada ? styles.revelada : ''} ${!casa.revelada && perdeu ? styles.faltou : ''}`}
                aria-label={casa.revelada || perdeu ? casa.caractere : 'letra escondida'}
              >
                {casa.revelada || perdeu ? casa.caractere : ''}
              </span>
            ),
          )}
        </div>
      ))}
    </div>
  );
}

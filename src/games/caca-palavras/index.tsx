import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { GameShell } from '../../components/GameShell';
import { ResultOverlay } from '../../components/ResultOverlay';
import { TemaPicker } from '../../components/TemaPicker';
import { TEMAS, type TemaId } from '../../data/palavras';
import {
  ajustarAReta,
  gerarCacaPalavras,
  verificarSelecao,
  type CacaPalavras,
  type Celula,
} from './logic';
import styles from './CacaPalavras.module.css';

/** Uma cor suave para cada palavra (a mesma na lista e na grade). */
const CORES = ['#8EC1FF', '#F8B27A', '#93D8A8', '#EBA9DB', '#F3D56E', '#8FDCE6', '#C9B4F4', '#F4A3A3', '#BEE070', '#F2C28F'];

const mesma = (a: Celula | null, b: Celula | null) => a != null && b != null && a.linha === b.linha && a.coluna === b.coluna;

interface Erro {
  id: number;
  inicio: Celula;
  fim: Celula;
}

export default function CacaPalavrasJogo() {
  const [tema, setTema] = useState<TemaId | null>(null);
  const [grade, setGrade] = useState<CacaPalavras | null>(null);
  const [achadas, setAchadas] = useState<string[]>([]);
  const [inicio, setInicio] = useState<Celula | null>(null);
  const [fim, setFim] = useState<Celula | null>(null);
  const [erro, setErro] = useState<Erro | null>(null);
  const [mostrarFim, setMostrarFim] = useState(false);

  const gradeRef = useRef<HTMLDivElement>(null);
  const toque = useRef<{ segundo: boolean } | null>(null);

  const total = grade?.palavras.length ?? 0;
  const ganhou = grade != null && achadas.length === total;

  const limparSelecao = useCallback(() => {
    setInicio(null);
    setFim(null);
    toque.current = null;
  }, []);

  const comecar = useCallback(
    (t: TemaId) => {
      setTema(t);
      setGrade(gerarCacaPalavras(TEMAS[t].palavras));
      setAchadas([]);
      setErro(null);
      setMostrarFim(false);
      limparSelecao();
    },
    [limparSelecao],
  );

  const trocarTema = useCallback(() => {
    setTema(null);
    setGrade(null);
    setAchadas([]);
    setMostrarFim(false);
    limparSelecao();
  }, [limparSelecao]);

  // Esc cancela a seleção.
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') limparSelecao();
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [limparSelecao]);

  // A cápsula de erro some sozinha.
  useEffect(() => {
    if (!erro) return;
    const t = window.setTimeout(() => setErro(null), 480);
    return () => window.clearTimeout(t);
  }, [erro]);

  // Deixa ver a última cápsula antes da comemoração.
  useEffect(() => {
    if (!ganhou) return;
    const t = window.setTimeout(() => setMostrarFim(true), 800);
    return () => window.clearTimeout(t);
  }, [ganhou]);

  if (!tema || !grade) {
    return (
      <GameShell titulo="Caça-Palavras">
        <TemaPicker aoEscolher={comecar} />
      </GameShell>
    );
  }

  const celulaDoPonteiro = (e: ReactPointerEvent<HTMLDivElement>): Celula => {
    const r = gradeRef.current!.getBoundingClientRect();
    const lado = r.width / grade.tamanho;
    const clamp = (v: number) => Math.max(0, Math.min(grade.tamanho - 1, Math.floor(v)));
    return { linha: clamp((e.clientY - r.top) / lado), coluna: clamp((e.clientX - r.left) / lado) };
  };

  const finalizar = (a: Celula, b: Celula) => {
    const palavra = verificarSelecao(grade, a, b);
    if (palavra) {
      if (!achadas.includes(palavra.texto)) setAchadas((x) => [...x, palavra.texto]);
    } else {
      setErro({ id: Date.now(), inicio: a, fim: b });
    }
    limparSelecao();
  };

  const aoPressionar = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || ganhou) return;
    const cel = celulaDoPonteiro(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!inicio) {
      setInicio(cel);
      setFim(cel);
      toque.current = { segundo: false };
    } else {
      setFim(ajustarAReta(inicio, cel));
      toque.current = { segundo: true };
    }
  };

  const aoMover = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!inicio) return;
    const alvo = ajustarAReta(inicio, celulaDoPonteiro(e));
    if (!mesma(alvo, fim)) setFim(alvo);
  };

  const aoSoltar = () => {
    const t = toque.current;
    toque.current = null;
    if (!t || !inicio) return;
    const ponta = fim ?? inicio;
    if (mesma(ponta, inicio)) {
      // Clique sem arrastar: o primeiro clique escolhe a letra inicial; clicar nela de novo cancela.
      if (t.segundo) limparSelecao();
      return;
    }
    finalizar(inicio, ponta);
  };

  return (
    <GameShell titulo="Caça-Palavras" aoNovaPartida={() => comecar(tema)} emAndamento={achadas.length > 0 && !ganhou}>
      <div className={styles.jogo}>
        <div className={styles.tabuleiro}>
          <div
            ref={gradeRef}
            className={styles.grade}
            style={{ '--n': grade.tamanho } as CSSProperties}
            onPointerDown={aoPressionar}
            onPointerMove={aoMover}
            onPointerUp={aoSoltar}
            onPointerCancel={limparSelecao}
            role="application"
            aria-label="Grade de letras. Clique na primeira e na última letra da palavra, ou arraste."
          >
            <div className={styles.capsulas}>
              {grade.palavras.map((p, i) =>
                achadas.includes(p.texto) ? (
                  <Capsula
                    key={p.texto}
                    inicio={{ linha: p.linha, coluna: p.coluna }}
                    fim={{ linha: p.linha + p.dl * (p.texto.length - 1), coluna: p.coluna + p.dc * (p.texto.length - 1) }}
                    classe={styles.achada}
                    cor={CORES[i % CORES.length]}
                  />
                ) : null,
              )}
              {erro && <Capsula key={erro.id} inicio={erro.inicio} fim={erro.fim} classe={styles.errada} />}
              {inicio && <Capsula inicio={inicio} fim={fim ?? inicio} classe={styles.selecao} />}
            </div>
            {grade.celulas.map((linha, l) =>
              linha.map((letra, c) => (
                <span key={`${l}-${c}`} className={styles.celula}>
                  {letra}
                </span>
              )),
            )}
          </div>
        </div>

        <aside className={styles.painel} aria-label="Palavras para encontrar">
          <h2 className={styles.tema}>Tema: {TEMAS[tema].nome}</h2>
          <ul className={styles.lista}>
            {grade.palavras
              .map((p, i) => ({ p, i }))
              .sort((a, b) => a.p.original.localeCompare(b.p.original, 'pt-BR'))
              .map(({ p, i }) => {
                const achou = achadas.includes(p.texto);
                return (
                  <li key={p.texto} className={`${styles.item} ${achou ? styles.itemAchado : ''}`}>
                    <span className={styles.bolinha} style={{ background: CORES[i % CORES.length] }} aria-hidden="true">
                      {achou ? '✓' : ''}
                    </span>
                    <span className={styles.texto}>{p.original}</span>
                  </li>
                );
              })}
          </ul>
          <p className={styles.progresso} role="status">
            {achadas.length} de {total} encontradas
          </p>
        </aside>
      </div>

      <ResultOverlay
        resultado={mostrarFim && ganhou ? 'vitoria' : null}
        tituloPersonalizado="Você encontrou todas!"
        textoJogarDeNovo="Novo caça-palavras"
        textoVoltar="Trocar tema"
        aoJogarDeNovo={() => comecar(tema)}
        aoVoltarInicio={trocarTema}
      />
    </GameShell>
  );
}

/** Cápsula que cobre uma reta de células (da primeira à última). */
function Capsula({ inicio, fim, classe, cor }: { inicio: Celula; fim: Celula; classe: string; cor?: string }) {
  const dl = fim.linha - inicio.linha;
  const dc = fim.coluna - inicio.coluna;
  const diagonal = dl !== 0 && dc !== 0;
  const estilo = {
    '--l': inicio.linha,
    '--c': inicio.coluna,
    '--k': Math.max(Math.abs(dl), Math.abs(dc)),
    '--passo': diagonal ? 1.41421356 : 1,
    '--ang': `${(Math.atan2(dl, dc) * 180) / Math.PI}deg`,
    ...(cor ? { '--cor': cor } : {}),
  } as CSSProperties;
  return <span className={`${styles.capsula} ${classe}`} style={estilo} />;
}

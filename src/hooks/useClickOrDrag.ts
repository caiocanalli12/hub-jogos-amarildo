import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';

/* =====================================================================
   useClickOrDrag — mover cartas, peças e pedaços de quebra-cabeça
   de DOIS jeitos, sempre funcionando:
   1. clicar e clicar: clica na origem (fica destacada) e depois no destino;
   2. arrastar e soltar (Pointer Events, limiar de 6px).

   Origens e destinos são identificados por strings (ids) escolhidas
   pelo jogo. Um mesmo elemento pode ser origem E destino (ex.: uma carta
   no meio de uma coluna do Spider).
   ===================================================================== */

export const LIMIAR_ARRASTE = 6;

/** O ponteiro andou o bastante para virar arraste? */
export function passouLimiar(dx: number, dy: number, limiar = LIMIAR_ARRASTE): boolean {
  return dx * dx + dy * dy > limiar * limiar;
}

export type DecisaoClique =
  | { tipo: 'mover'; origem: string; destino: string }
  | { tipo: 'invalido'; origem: string; destino: string }
  | { tipo: 'selecionar'; id: string }
  | { tipo: 'desselecionar' }
  | { tipo: 'nada' };

export interface RegrasMovimento {
  podeSelecionar: (origem: string) => boolean;
  destinosValidos: (origem: string) => string[];
}

/** Decide o que um clique faz (puro, testável). */
export function resolverClique(
  selecionado: string | null,
  clicado: { origem?: string | null; destino?: string | null },
  regras: RegrasMovimento,
): DecisaoClique {
  const { origem, destino } = clicado;

  if (selecionado != null && origem === selecionado) return { tipo: 'desselecionar' };

  if (selecionado != null && destino != null) {
    if (regras.destinosValidos(selecionado).includes(destino)) return { tipo: 'mover', origem: selecionado, destino };
    // Clicou em outra peça que pode ser escolhida: troca a seleção (mais amigável).
    if (origem != null && regras.podeSelecionar(origem)) return { tipo: 'selecionar', id: origem };
    return { tipo: 'invalido', origem: selecionado, destino };
  }

  if (origem != null && regras.podeSelecionar(origem)) return { tipo: 'selecionar', id: origem };
  if (selecionado != null) return { tipo: 'desselecionar' };
  return { tipo: 'nada' };
}

export type DecisaoSoltura =
  | { tipo: 'mover'; origem: string; destino: string }
  | { tipo: 'invalido'; origem: string; destino: string }
  | { tipo: 'voltar' };

/** Decide o que acontece ao soltar uma peça arrastada (puro, testável). */
export function resolverSoltura(
  origem: string,
  destino: string | null,
  regras: Pick<RegrasMovimento, 'destinosValidos'>,
  destinoDeOrigem: string | null = null,
): DecisaoSoltura {
  if (destino == null || destino === destinoDeOrigem) return { tipo: 'voltar' };
  if (regras.destinosValidos(origem).includes(destino)) return { tipo: 'mover', origem, destino };
  return { tipo: 'invalido', origem, destino };
}

/* ----------------------------- Hook ----------------------------- */

export interface OpcoesClickOrDrag {
  /** Esta origem pode ser pega agora? (padrão: sim) */
  podeSelecionar?: (origem: string) => boolean;
  /** Destinos válidos para a origem (eles brilham em verde). */
  destinosValidos: (origem: string) => string[];
  /** Faz a jogada. Só é chamado com destinos válidos. */
  aoMover: (origem: string, destino: string) => void;
  /** Jogada inválida: mostre uma mensagem calma. A origem dá uma balançada sozinha. */
  aoInvalido?: (origem: string, destino: string) => void;
  /**
   * Opcional: decide o destino ao SOLTAR pela posição da própria peça (ex.: quebra-cabeça,
   * "soltou a até 30px do lugar certo"). Recebe o retângulo da peça na tela. Devolva o id do
   * destino ou null para usar o destino que estiver embaixo do ponteiro.
   */
  destinoAoSoltar?: (origem: string, retanguloDaPeca: DOMRect) => string | null;
  /**
   * Opcional: clicar de novo na origem já escolhida faz uma ação (ex.: truco, "clique de novo
   * para jogar") em vez de só desmarcar.
   */
  aoClicarSelecionado?: (origem: string) => void;
  /** Bloqueia tudo (ex.: vez do Caio). */
  desativado?: boolean;
  limiar?: number;
}

export interface EstadoArrasto {
  origem: string;
  /** Deslocamento desde o ponto inicial, em px. */
  dx: number;
  dy: number;
  /** true durante a volta animada depois de uma soltura sem jogada. */
  voltando: boolean;
}

interface Pendente {
  id: string;
  x0: number;
  y0: number;
  el: HTMLElement;
  arrastando: boolean;
}

const DUR_VOLTA = 250;

function destinoDoElemento(el: Element | null): string | null {
  const alvo = el?.closest<HTMLElement>('[data-destino]');
  return alvo?.dataset.destino ?? null;
}

export function useClickOrDrag(opcoes: OpcoesClickOrDrag) {
  const { limiar = LIMIAR_ARRASTE, desativado = false } = opcoes;
  const opcoesRef = useRef(opcoes);
  opcoesRef.current = opcoes;

  const [selecionado, setSelecionadoEstado] = useState<string | null>(null);
  const selecionadoRef = useRef<string | null>(null);
  const setSelecionado = useCallback((id: string | null) => {
    selecionadoRef.current = id;
    setSelecionadoEstado(id);
  }, []);
  const [arrasto, setArrasto] = useState<EstadoArrasto | null>(null);
  const [tremores, setTremores] = useState<Record<string, number>>({});

  const pendente = useRef<Pendente | null>(null);
  const cliqueTratado = useRef(false);

  const regras = useCallback(
    (): RegrasMovimento => ({
      podeSelecionar: (o) => !opcoesRef.current.desativado && (opcoesRef.current.podeSelecionar?.(o) ?? true),
      destinosValidos: (o) => opcoesRef.current.destinosValidos(o),
    }),
    [],
  );

  const tremer = useCallback((id: string) => {
    setTremores((t) => ({ ...t, [id]: (t[id] ?? 0) + 1 }));
  }, []);

  const aplicar = useCallback(
    (d: DecisaoClique | DecisaoSoltura) => {
      switch (d.tipo) {
        case 'mover':
          setSelecionado(null);
          opcoesRef.current.aoMover(d.origem, d.destino);
          break;
        case 'invalido':
          setSelecionado(null);
          tremer(d.origem);
          opcoesRef.current.aoInvalido?.(d.origem, d.destino);
          break;
        case 'selecionar':
          setSelecionado(d.id);
          break;
        case 'desselecionar':
          setSelecionado(null);
          break;
        default:
          break;
      }
    },
    [setSelecionado, tremer],
  );

  const tratarClique = useCallback(
    (clicado: { origem?: string | null; destino?: string | null }) => {
      cliqueTratado.current = true;
      window.setTimeout(() => (cliqueTratado.current = false), 0);
      const atual = selecionadoRef.current;
      if (atual != null && clicado.origem === atual && opcoesRef.current.aoClicarSelecionado) {
        setSelecionado(null);
        opcoesRef.current.aoClicarSelecionado(atual);
        return;
      }
      aplicar(resolverClique(atual, clicado, regras()));
    },
    [aplicar, regras, setSelecionado],
  );

  // Desativou (ex.: vez do Caio) → limpa seleção e arraste.
  useEffect(() => {
    if (desativado) {
      setSelecionado(null);
      setArrasto(null);
      pendente.current = null;
    }
  }, [desativado, setSelecionado]);

  // Movimento e soltura são ouvidos na janela inteira.
  useEffect(() => {
    const mover = (e: PointerEvent) => {
      const p = pendente.current;
      if (!p) return;
      const dx = e.clientX - p.x0;
      const dy = e.clientY - p.y0;
      if (!p.arrastando) {
        if (!passouLimiar(dx, dy, limiar) || !regras().podeSelecionar(p.id)) return;
        p.arrastando = true;
        setSelecionado(p.id);
      }
      e.preventDefault();
      setArrasto({ origem: p.id, dx, dy, voltando: false });
    };

    const soltar = (e: PointerEvent) => {
      const p = pendente.current;
      if (!p) return;
      pendente.current = null;

      if (!p.arrastando) {
        // Foi um clique na origem.
        tratarClique({ origem: p.id, destino: destinoDoElemento(p.el) });
        return;
      }

      // Procura o destino embaixo do ponteiro (ignorando a própria peça arrastada).
      const embaixo = document
        .elementsFromPoint(e.clientX, e.clientY)
        .find((el) => !p.el.contains(el) && el.closest('[data-destino]'));
      const destino = opcoesRef.current.destinoAoSoltar?.(p.id, p.el.getBoundingClientRect()) ?? destinoDoElemento(embaixo ?? null);
      const d = resolverSoltura(p.id, destino, regras(), destinoDoElemento(p.el));

      cliqueTratado.current = true;
      window.setTimeout(() => (cliqueTratado.current = false), 0);

      if (d.tipo === 'mover') {
        setArrasto(null);
        aplicar(d);
      } else {
        setArrasto({ origem: p.id, dx: 0, dy: 0, voltando: true });
        window.setTimeout(() => setArrasto((a) => (a?.voltando ? null : a)), DUR_VOLTA);
        if (d.tipo === 'invalido') aplicar(d);
        else setSelecionado(null);
      }
    };

    const cancelarFora = (e: PointerEvent) => {
      const alvo = e.target as Element | null;
      if (!alvo?.closest?.('[data-origem], [data-destino], [role="dialog"]')) setSelecionado(null);
    };

    const tecla = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setSelecionado(null);
    };

    window.addEventListener('pointermove', mover, { passive: false });
    window.addEventListener('pointerup', soltar);
    const cancelarPonteiro = () => {
      pendente.current = null;
      setArrasto(null);
    };
    window.addEventListener('pointercancel', cancelarPonteiro);
    window.addEventListener('pointerdown', cancelarFora);
    window.addEventListener('keydown', tecla);
    return () => {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', cancelarPonteiro);
      window.removeEventListener('pointerdown', cancelarFora);
      window.removeEventListener('keydown', tecla);
    };
  }, [aplicar, limiar, regras, setSelecionado, tratarClique]);

  /** Props para espalhar no elemento de ORIGEM (carta, peça…). */
  const propsOrigem = useCallback(
    (id: string) => {
      const sendoArrastado = arrasto?.origem === id;
      let style: CSSProperties | undefined;
      if (sendoArrastado) {
        style = {
          transform: `translate(${arrasto.dx}px, ${arrasto.dy}px)`,
          transition: arrasto.voltando ? `transform ${DUR_VOLTA}ms cubic-bezier(0.22, 1, 0.36, 1)` : 'none',
          zIndex: 1000,
          position: 'relative',
          pointerEvents: arrasto.voltando ? undefined : 'none',
          cursor: 'grabbing',
        };
      }
      return {
        'data-origem': id,
        tabIndex: 0,
        role: 'button',
        'aria-pressed': selecionado === id,
        style,
        onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
          if (e.button !== 0 || desativado) return;
          e.stopPropagation();
          pendente.current = { id, x0: e.clientX, y0: e.clientY, el: e.currentTarget, arrastando: false };
        },
        onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          e.stopPropagation();
          if (desativado) return;
          tratarClique({ origem: id, destino: destinoDoElemento(e.currentTarget) });
        },
      };
    },
    [arrasto, desativado, selecionado, tratarClique],
  );

  /** Props para espalhar no elemento de DESTINO (coluna, casa, vaga…). */
  const propsDestino = useCallback(
    (id: string) => ({
      'data-destino': id,
      onClick: () => {
        if (cliqueTratado.current || desativado) return;
        tratarClique({ destino: id });
      },
      onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        if (desativado) return;
        tratarClique({ destino: id });
      },
    }),
    [desativado, tratarClique],
  );

  const origemAtiva = arrasto && !arrasto.voltando ? arrasto.origem : selecionado;
  const destinos = origemAtiva ? new Set(opcoes.destinosValidos(origemAtiva)) : new Set<string>();

  return {
    /** Origem escolhida (por clique ou arraste). */
    selecionado,
    /** Estado do arraste atual (para mover grupos, como sequências do Spider). */
    arrasto,
    /** Destinos válidos da origem ativa. */
    destinos,
    ehSelecionado: (id: string) => selecionado === id,
    ehDestinoValido: (id: string) => destinos.has(id),
    /** Contador para a prop `balancar` do PlayingCard (muda quando a jogada é inválida). */
    balanco: (id: string) => tremores[id] ?? 0,
    propsOrigem,
    propsDestino,
    cancelar: () => setSelecionado(null),
  };
}

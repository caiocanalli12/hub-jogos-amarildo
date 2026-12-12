/* =====================================================================
   Damas italianas — regras puras (sem React).

   Tabuleiro 8×8, casas numeradas de 0 a 63 (linha × 8 + coluna).
   Linha 0 = em cima (lado do Caio), linha 7 = embaixo (lado do Amarildo).
   Orientação oficial da dama italiana: a casa do canto inferior DIREITO
   de cada jogador é escura. As peças ficam nas casas escuras.
   ===================================================================== */

export type Lado = 'jogador' | 'caio';

export interface Peca {
  /** Identidade estável (para animar a peça certa). */
  id: string;
  lado: Lado;
  dama: boolean;
}

export type Tabuleiro = (Peca | null)[];

export interface Lance {
  de: number;
  /** Casas onde a peça pousa, em ordem (1 casa num lance simples). */
  caminho: number[];
  /** Casas das peças capturadas, na ordem em que foram capturadas. */
  capturadas: number[];
  /** Quantas das capturadas eram damas. */
  damasCapturadas: number;
  /** Posições (0, 1, 2…) na sequência em que damas foram capturadas. */
  ordemDasDamas: number[];
  /** Quem capturou era dama. */
  comDama: boolean;
  /** A peça vira dama ao fim do lance. */
  promove: boolean;
}

export const TAM = 8;
/** Lances seguidos sem captura e sem movimento de peça comum para empatar. */
export const LIMITE_EMPATE = 40;

export function outro(l: Lado): Lado {
  return l === 'jogador' ? 'caio' : 'jogador';
}

export const linha = (casa: number) => Math.floor(casa / TAM);
export const coluna = (casa: number) => casa % TAM;
export const casa = (l: number, c: number) => l * TAM + c;
export const dentro = (l: number, c: number) => l >= 0 && l < TAM && c >= 0 && c < TAM;

/** Casa escura? (canto inferior direito, linha 7 coluna 7, é escura.) */
export function ehEscura(c: number): boolean {
  return (linha(c) + coluna(c)) % 2 === 0;
}

/** Direção "para frente" de cada lado (em linhas). */
export function frente(l: Lado): number {
  return l === 'jogador' ? -1 : 1;
}

export function ultimaFileira(l: Lado): number {
  return l === 'jogador' ? 0 : TAM - 1;
}

export function tabuleiroVazio(): Tabuleiro {
  return Array<Peca | null>(TAM * TAM).fill(null);
}

export function tabuleiroInicial(): Tabuleiro {
  const t = tabuleiroVazio();
  let nc = 0;
  let nj = 0;
  for (let c = 0; c < TAM * TAM; c++) {
    if (!ehEscura(c)) continue;
    if (linha(c) <= 2) t[c] = { id: `c${++nc}`, lado: 'caio', dama: false };
    if (linha(c) >= 5) t[c] = { id: `j${++nj}`, lado: 'jogador', dama: false };
  }
  return t;
}

function direcoes(p: Peca): [number, number][] {
  const f = frente(p.lado);
  return p.dama
    ? [
        [f, -1],
        [f, 1],
        [-f, -1],
        [-f, 1],
      ]
    : [
        [f, -1],
        [f, 1],
      ];
}

/* ----------------------------- Capturas ----------------------------- */

/** Todas as sequências de captura de uma peça (completas: param quando não dá mais). */
function capturasDaPeca(t: Tabuleiro, de: number): Lance[] {
  const p = t[de]!;
  const resultado: Lance[] = [];

  const busca = (atual: number, caminho: number[], capturadas: number[]) => {
    let continuou = false;
    // Peça comum que chega à última fileira vira dama e o lance termina ali.
    const promoveuAqui = !p.dama && caminho.length > 0 && linha(atual) === ultimaFileira(p.lado);
    if (!promoveuAqui) {
      for (const [dl, dc] of direcoes(p)) {
        const l1 = linha(atual) + dl;
        const c1 = coluna(atual) + dc;
        const l2 = l1 + dl;
        const c2 = c1 + dc;
        if (!dentro(l2, c2)) continue;
        const meio = casa(l1, c1);
        const destino = casa(l2, c2);
        const alvo = t[meio];
        if (!alvo || alvo.lado === p.lado || capturadas.includes(meio)) continue;
        // Peça comum NÃO captura dama.
        if (!p.dama && alvo.dama) continue;
        // A casa de chegada precisa estar livre (a casa de saída conta como livre).
        if (t[destino] && destino !== de) continue;
        continuou = true;
        busca(destino, [...caminho, destino], [...capturadas, meio]);
      }
    }
    if (!continuou && capturadas.length > 0) {
      const ordemDasDamas = capturadas.map((c, i) => (t[c]!.dama ? i : -1)).filter((i) => i >= 0);
      resultado.push({
        de,
        caminho,
        capturadas,
        damasCapturadas: ordemDasDamas.length,
        ordemDasDamas,
        comDama: p.dama,
        promove: !p.dama && linha(atual) === ultimaFileira(p.lado),
      });
    }
  };

  busca(de, [], []);
  return resultado;
}

/** Compara dois lances de captura pela prioridade italiana (negativo = `a` tem preferência). */
export function compararPrioridade(a: Lance, b: Lance): number {
  // 1) captura mais peças
  if (a.capturadas.length !== b.capturadas.length) return b.capturadas.length - a.capturadas.length;
  // 2) captura com a dama
  if (a.comDama !== b.comDama) return a.comDama ? -1 : 1;
  // 3) captura mais damas
  if (a.damasCapturadas !== b.damasCapturadas) return b.damasCapturadas - a.damasCapturadas;
  // 4) encontra a dama capturada mais cedo na sequência
  for (let i = 0; i < Math.min(a.ordemDasDamas.length, b.ordemDasDamas.length); i++) {
    if (a.ordemDasDamas[i] !== b.ordemDasDamas[i]) return a.ordemDasDamas[i] - b.ordemDasDamas[i];
  }
  return 0;
}

/* ----------------------------- Lances legais ----------------------------- */

/** Lances legais do lado. Se houver captura, só as de maior prioridade. */
export function lancesLegais(t: Tabuleiro, lado: Lado): Lance[] {
  const capturas: Lance[] = [];
  for (let c = 0; c < t.length; c++) if (t[c]?.lado === lado) capturas.push(...capturasDaPeca(t, c));

  if (capturas.length > 0) {
    const melhor = capturas.reduce((m, l) => (compararPrioridade(l, m) < 0 ? l : m));
    return capturas.filter((l) => compararPrioridade(l, melhor) === 0);
  }

  const simples: Lance[] = [];
  for (let de = 0; de < t.length; de++) {
    const p = t[de];
    if (p?.lado !== lado) continue;
    for (const [dl, dc] of direcoes(p)) {
      const l = linha(de) + dl;
      const c = coluna(de) + dc;
      if (!dentro(l, c) || t[casa(l, c)]) continue;
      simples.push({
        de,
        caminho: [casa(l, c)],
        capturadas: [],
        damasCapturadas: 0,
        ordemDasDamas: [],
        comDama: p.dama,
        promove: !p.dama && l === ultimaFileira(lado),
      });
    }
  }
  return simples;
}

export function haCapturaObrigatoria(t: Tabuleiro, lado: Lado): boolean {
  const l = lancesLegais(t, lado);
  return l.length > 0 && l[0].capturadas.length > 0;
}

export function destino(l: Lance): number {
  return l.caminho[l.caminho.length - 1];
}

/**
 * Tabuleiros a cada salto do lance (para animar salto por salto).
 * O último quadro é o resultado final (já com a promoção).
 */
export function quadrosDoLance(t: Tabuleiro, l: Lance): Tabuleiro[] {
  const quadros: Tabuleiro[] = [];
  let atual = [...t];
  let pos = l.de;
  l.caminho.forEach((para, i) => {
    const prox = [...atual];
    prox[para] = prox[pos];
    prox[pos] = null;
    if (l.capturadas[i] !== undefined) prox[l.capturadas[i]] = null;
    pos = para;
    atual = prox;
    quadros.push(prox);
  });
  if (l.promove) {
    const ultimo = [...atual];
    ultimo[pos] = { ...ultimo[pos]!, dama: true };
    quadros[quadros.length - 1] = ultimo;
  }
  return quadros;
}

export function aplicarNoTabuleiro(t: Tabuleiro, l: Lance): Tabuleiro {
  const q = quadrosDoLance(t, l);
  return q[q.length - 1];
}

/* ----------------------------- Partida ----------------------------- */

export type Resultado = Lado | 'empate' | null;

export interface Estado {
  tabuleiro: Tabuleiro;
  vez: Lado;
  /** Lances seguidos sem captura e sem movimento de peça comum. */
  semProgresso: number;
  /** Peças que cada lado capturou (vão para a bandejinha dele). */
  capturadas: Record<Lado, Peca[]>;
  ultimoLance: { lado: Lado; de: number; para: number } | null;
  vencedor: Resultado;
}

export function novaPartida(): Estado {
  return {
    tabuleiro: tabuleiroInicial(),
    vez: 'jogador', // as claras (Amarildo) começam
    semProgresso: 0,
    capturadas: { jogador: [], caio: [] },
    ultimoLance: null,
    vencedor: null,
  };
}

/** Mesmo lance? (mesma origem e mesmo caminho) */
export function mesmoLance(a: Lance, b: Lance): boolean {
  return a.de === b.de && a.caminho.length === b.caminho.length && a.caminho.every((c, i) => c === b.caminho[i]);
}

/** Aplica um lance legal. Devolve null se não for legal. */
export function jogar(e: Estado, lance: Lance): Estado | null {
  if (e.vencedor) return null;
  const legal = lancesLegais(e.tabuleiro, e.vez).find((l) => mesmoLance(l, lance));
  if (!legal) return null;
  const peca = e.tabuleiro[legal.de]!;
  const tabuleiro = aplicarNoTabuleiro(e.tabuleiro, legal);
  const presas = legal.capturadas.map((c) => e.tabuleiro[c]!);
  const progresso = legal.capturadas.length > 0 || !peca.dama;
  const semProgresso = progresso ? 0 : e.semProgresso + 1;
  const proximo = outro(e.vez);

  let vencedor: Resultado = null;
  if (lancesLegais(tabuleiro, proximo).length === 0)
    vencedor = e.vez; // sem peças ou sem lances
  else if (semProgresso >= LIMITE_EMPATE) vencedor = 'empate';

  return {
    tabuleiro,
    vez: proximo,
    semProgresso,
    capturadas: { ...e.capturadas, [e.vez]: [...e.capturadas[e.vez], ...presas] },
    ultimoLance: { lado: e.vez, de: legal.de, para: destino(legal) },
    vencedor,
  };
}

export function contarPecas(t: Tabuleiro, lado: Lado): number {
  return t.filter((p) => p?.lado === lado).length;
}

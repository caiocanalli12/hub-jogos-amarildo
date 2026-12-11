import { soLetras } from '../../data/palavras';

export const TAMANHO = 12;
export const QUANTIDADE = 10;
export const MIN_LETRAS = 4;
export const MAX_LETRAS = 12;

export interface Direcao {
  nome: string;
  /** Passo em linhas e em colunas. */
  dl: number;
  dc: number;
}

/** Só estas quatro: nunca de trás pra frente. */
export const DIRECOES: readonly Direcao[] = [
  { nome: 'horizontal →', dl: 0, dc: 1 },
  { nome: 'vertical ↓', dl: 1, dc: 0 },
  { nome: 'diagonal ↘', dl: 1, dc: 1 },
  { nome: 'diagonal ↗', dl: -1, dc: 1 },
];

export interface PalavraColocada {
  /** Grafia original, para a lista (com acentos). */
  original: string;
  /** Só A–Z, como está na grade. */
  texto: string;
  linha: number;
  coluna: number;
  dl: number;
  dc: number;
}

export interface Celula {
  linha: number;
  coluna: number;
}

export interface CacaPalavras {
  tamanho: number;
  celulas: string[][];
  palavras: PalavraColocada[];
}

type Aleatorio = () => number;

/* Peso das letras de preenchimento (parecido com o português, mas sem exagero). */
const PESO_LETRAS: Record<string, number> = {
  A: 12, B: 3, C: 5, D: 5, E: 11, F: 2, G: 3, H: 2, I: 8, J: 1, K: 1, L: 4, M: 5,
  N: 5, O: 10, P: 4, Q: 1, R: 7, S: 8, T: 5, U: 5, V: 2, W: 1, X: 1, Y: 1, Z: 1,
};
const BOLSA = Object.entries(PESO_LETRAS).flatMap(([l, p]) => Array<string>(p).fill(l));

function embaralhar<T>(lista: readonly T[], aleatorio: Aleatorio): T[] {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

const ehPalindromo = (t: string) => t === [...t].reverse().join('');

/** Palavras do tema que servem para a grade (4 a 12 letras, sem palíndromos). */
export function palavrasElegiveis(lista: readonly string[]): string[] {
  return lista.filter((p) => {
    const t = soLetras(p);
    return t.length >= MIN_LETRAS && t.length <= MAX_LETRAS && !ehPalindromo(t);
  });
}

/** Sorteia palavras sem que uma esteja dentro da outra (nem ao contrário). */
export function sortearPalavras(lista: readonly string[], quantidade: number, aleatorio: Aleatorio): string[] {
  const escolhidas: string[] = [];
  const textos: string[] = [];
  for (const p of embaralhar(palavrasElegiveis(lista), aleatorio)) {
    const t = soLetras(p);
    const r = [...t].reverse().join('');
    const conflita = textos.some((o) => o.includes(t) || t.includes(o) || o.includes(r) || r.includes(o));
    if (conflita) continue;
    escolhidas.push(p);
    textos.push(t);
    if (escolhidas.length === quantidade) break;
  }
  return escolhidas;
}

/** Todas as vezes que o texto aparece na grade, nas 8 direções. */
export function acharOcorrencias(celulas: readonly (readonly string[])[], texto: string): { linha: number; coluna: number; dl: number; dc: number }[] {
  const n = celulas.length;
  const achados: { linha: number; coluna: number; dl: number; dc: number }[] = [];
  for (let l = 0; l < n; l++)
    for (let c = 0; c < n; c++)
      for (let dl = -1; dl <= 1; dl++)
        for (let dc = -1; dc <= 1; dc++) {
          if (dl === 0 && dc === 0) continue;
          const fl = l + dl * (texto.length - 1);
          const fc = c + dc * (texto.length - 1);
          if (fl < 0 || fl >= n || fc < 0 || fc >= n) continue;
          let bate = true;
          for (let i = 0; i < texto.length && bate; i++) bate = celulas[l + dl * i][c + dc * i] === texto[i];
          if (bate) achados.push({ linha: l, coluna: c, dl, dc });
        }
  return achados;
}

function colocar(palavras: string[], tamanho: number, aleatorio: Aleatorio): { celulas: string[][]; colocadas: PalavraColocada[] } | null {
  const celulas: string[][] = Array.from({ length: tamanho }, () => Array<string>(tamanho).fill(''));
  const colocadas: PalavraColocada[] = [];
  // As maiores primeiro: são as mais difíceis de encaixar.
  const ordem = [...palavras].sort((a, b) => soLetras(b).length - soLetras(a).length);

  for (const original of ordem) {
    const texto = soLetras(original);
    const candidatos: { linha: number; coluna: number; dl: number; dc: number }[] = [];
    for (const { dl, dc } of DIRECOES)
      for (let l = 0; l < tamanho; l++)
        for (let c = 0; c < tamanho; c++) {
          const fl = l + dl * (texto.length - 1);
          const fc = c + dc * (texto.length - 1);
          if (fl < 0 || fl >= tamanho || fc < 0 || fc >= tamanho) continue;
          let cabe = true;
          for (let i = 0; i < texto.length && cabe; i++) {
            const atual = celulas[l + dl * i][c + dc * i];
            cabe = atual === '' || atual === texto[i];
          }
          if (cabe) candidatos.push({ linha: l, coluna: c, dl, dc });
        }
    if (candidatos.length === 0) return null;
    const escolha = candidatos[Math.floor(aleatorio() * candidatos.length)];
    for (let i = 0; i < texto.length; i++) celulas[escolha.linha + escolha.dl * i][escolha.coluna + escolha.dc * i] = texto[i];
    colocadas.push({ original, texto, ...escolha });
  }
  return { celulas, colocadas };
}

/** A grade só vale se cada palavra aparecer UMA vez e exatamente onde foi colocada. */
function gradeValida(celulas: string[][], colocadas: PalavraColocada[]): boolean {
  return colocadas.every((p) => {
    const achados = acharOcorrencias(celulas, p.texto);
    return achados.length === 1 && achados[0].linha === p.linha && achados[0].coluna === p.coluna && achados[0].dl === p.dl && achados[0].dc === p.dc;
  });
}

function preencher(celulas: string[][], colocadas: PalavraColocada[], aleatorio: Aleatorio): string[][] | null {
  const vazias: Celula[] = [];
  celulas.forEach((linha, l) => linha.forEach((v, c) => v === '' && vazias.push({ linha: l, coluna: c })));
  for (let tentativa = 0; tentativa < 40; tentativa++) {
    const copia = celulas.map((l) => [...l]);
    for (const { linha, coluna } of vazias) copia[linha][coluna] = BOLSA[Math.floor(aleatorio() * BOLSA.length)];
    if (gradeValida(copia, colocadas)) return copia;
  }
  return null;
}

/**
 * Gera o caça-palavras: sorteia palavras do tema, encaixa nas 4 direções permitidas
 * e completa com letras aleatórias sem formar outra palavra da lista.
 */
export function gerarCacaPalavras(
  lista: readonly string[],
  aleatorio: Aleatorio = Math.random,
  quantidade = QUANTIDADE,
  tamanho = TAMANHO,
): CacaPalavras {
  for (let tentativa = 0; tentativa < 200; tentativa++) {
    const escolhidas = sortearPalavras(lista, quantidade, aleatorio);
    if (escolhidas.length < quantidade) continue;
    const base = colocar(escolhidas, tamanho, aleatorio);
    if (!base) continue;
    const completa = preencher(base.celulas, base.colocadas, aleatorio);
    if (!completa) continue;
    return { tamanho, celulas: completa, palavras: base.colocadas };
  }
  throw new Error('Não foi possível gerar o caça-palavras');
}

/** Letras de uma linha reta entre duas células, ou null se não forem alinhadas. */
function linhaReta(a: Celula, b: Celula): { dl: number; dc: number; tamanho: number } | null {
  const difL = b.linha - a.linha;
  const difC = b.coluna - a.coluna;
  if (difL === 0 && difC === 0) return null;
  if (difL !== 0 && difC !== 0 && Math.abs(difL) !== Math.abs(difC)) return null;
  return { dl: Math.sign(difL), dc: Math.sign(difC), tamanho: Math.max(Math.abs(difL), Math.abs(difC)) + 1 };
}

/**
 * Confere a seleção do jogador (da primeira à última letra).
 * Aceita também o caminho inverso (arrastou do fim para o começo). Devolve a palavra ou null.
 */
export function verificarSelecao(grade: CacaPalavras, a: Celula, b: Celula): PalavraColocada | null {
  const reta = linhaReta(a, b);
  if (!reta) return null;
  const letras = Array.from({ length: reta.tamanho }, (_, i) => grade.celulas[a.linha + reta.dl * i][a.coluna + reta.dc * i]).join('');
  const reverso = [...letras].reverse().join('');
  return (
    grade.palavras.find((p) => {
      if (p.texto.length !== reta.tamanho) return false;
      const fim = { linha: p.linha + p.dl * (p.texto.length - 1), coluna: p.coluna + p.dc * (p.texto.length - 1) };
      const mesmoCaminho =
        (a.linha === p.linha && a.coluna === p.coluna && b.linha === fim.linha && b.coluna === fim.coluna) ||
        (b.linha === p.linha && b.coluna === p.coluna && a.linha === fim.linha && a.coluna === fim.coluna);
      return mesmoCaminho && (p.texto === letras || p.texto === reverso);
    }) ?? null
  );
}

/**
 * Para a cápsula que acompanha o mouse: leva a célula sob o ponteiro até a reta
 * (8 direções) mais próxima a partir do início.
 */
export function ajustarAReta(inicio: Celula, alvo: Celula, tamanho = TAMANHO): Celula {
  const dl = alvo.linha - inicio.linha;
  const dc = alvo.coluna - inicio.coluna;
  if (dl === 0 && dc === 0) return inicio;
  const passo = Math.round(Math.atan2(dl, dc) / (Math.PI / 4));
  const sl = Math.round(Math.sin((passo * Math.PI) / 4));
  const sc = Math.round(Math.cos((passo * Math.PI) / 4));
  const projecao = dl * sl + dc * sc;
  let n = sl !== 0 && sc !== 0 ? Math.round(projecao / 2) : projecao;
  n = Math.max(0, n);
  // Não deixa sair da grade.
  while (n > 0) {
    const l = inicio.linha + sl * n;
    const c = inicio.coluna + sc * n;
    if (l >= 0 && l < tamanho && c >= 0 && c < tamanho) break;
    n--;
  }
  return { linha: inicio.linha + sl * n, coluna: inicio.coluna + sc * n };
}

export function fimDaPalavra(p: PalavraColocada): Celula {
  return { linha: p.linha + p.dl * (p.texto.length - 1), coluna: p.coluna + p.dc * (p.texto.length - 1) };
}

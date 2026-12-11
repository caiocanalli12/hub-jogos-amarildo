import { normalizar, soLetras } from '../../data/palavras';

export const MAX_ERROS = 6;
export const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export interface EstadoForca {
  /** Palavra com a grafia original (acentos, espaços e hífens). */
  palavra: string;
  /** Letras já tentadas, normalizadas (A–Z). */
  usadas: string[];
}

export type StatusForca = 'jogando' | 'ganhou' | 'perdeu';

export interface CasaForca {
  /** Caractere original. */
  caractere: string;
  tipo: 'letra' | 'espaco' | 'hifen';
  /** Letras: já foi descoberta? Espaço e hífen sempre aparecem. */
  revelada: boolean;
}

export function novaPartida(palavra: string): EstadoForca {
  return { palavra, usadas: [] };
}

/** Converte qualquer tecla digitada em A–Z (aceita "ç", "á", minúsculas…). Retorna null se não for letra. */
export function letraDaTecla(tecla: string): string | null {
  if (tecla.length !== 1) return null;
  const l = normalizar(tecla);
  return /^[A-Z]$/.test(l) ? l : null;
}

/** Tenta uma letra. Letras repetidas ou fim de jogo não mudam nada. */
export function tentar(estado: EstadoForca, letra: string): EstadoForca {
  const l = normalizar(letra);
  if (!/^[A-Z]$/.test(l)) return estado;
  if (estado.usadas.includes(l)) return estado;
  if (statusDoJogo(estado) !== 'jogando') return estado;
  return { ...estado, usadas: [...estado.usadas, l] };
}

/** Letras tentadas que não existem na palavra. */
export function letrasErradas(estado: EstadoForca): string[] {
  const letras = soLetras(estado.palavra);
  return estado.usadas.filter((l) => !letras.includes(l));
}

export function letrasCertas(estado: EstadoForca): string[] {
  const letras = soLetras(estado.palavra);
  return estado.usadas.filter((l) => letras.includes(l));
}

export function contarErros(estado: EstadoForca): number {
  return letrasErradas(estado).length;
}

export function statusDoJogo(estado: EstadoForca): StatusForca {
  if (contarErros(estado) >= MAX_ERROS) return 'perdeu';
  const faltam = [...soLetras(estado.palavra)].some((l) => !estado.usadas.includes(l));
  return faltam ? 'jogando' : 'ganhou';
}

/** As casas da palavra. A letra "A" revela A, Á, Â, Ã…; "C" revela C e Ç. */
export function casasDaPalavra(estado: EstadoForca): CasaForca[] {
  return [...estado.palavra].map((caractere): CasaForca => {
    if (caractere === ' ') return { caractere, tipo: 'espaco', revelada: true };
    if (caractere === '-') return { caractere, tipo: 'hifen', revelada: true };
    return { caractere, tipo: 'letra', revelada: estado.usadas.includes(normalizar(caractere)) };
  });
}

/** Escolhe uma palavra que ainda não saiu. Quando o tema esgota, recomeça o ciclo. */
export function sortearSemRepetir(
  palavras: readonly string[],
  jaSairam: readonly string[],
  aleatorio: () => number = Math.random,
): { palavra: string; jaSairam: string[] } {
  let restantes = palavras.filter((p) => !jaSairam.includes(p));
  let historico = [...jaSairam];
  if (restantes.length === 0) {
    restantes = [...palavras];
    historico = [];
  }
  const palavra = restantes[Math.floor(aleatorio() * restantes.length)];
  return { palavra, jaSairam: [...historico, palavra] };
}

/* =====================================================================
   Topa ou Não Topa — regras puras (sem React).

   26 maletas com valores sorteados. Ele escolhe a SUA maleta e depois
   abre as outras em rodadas de 6, 5, 4, 3, 2, 1, 1, 1 e 1. Ao fim de cada
   rodada a Banca faz uma proposta. Se não topar nenhuma, sobram duas
   maletas (a dele e mais uma) e ele decide se fica ou troca.
   ===================================================================== */

/** Os 26 valores, do menor para o maior (em reais). */
export const VALORES = [
  0.5, 1, 5, 10, 25, 50, 75, 100, 200, 300, 400, 500, 750, 1_000, 5_000, 10_000, 25_000, 50_000, 75_000, 100_000, 200_000, 300_000, 400_000,
  500_000, 750_000, 1_000_000,
] as const;

export const TOTAL_MALETAS = VALORES.length;

/** Quantas maletas abrir em cada rodada. */
export const RODADAS = [6, 5, 4, 3, 2, 1, 1, 1, 1] as const;

/** Fator da proposta da Banca em cada rodada. */
export const FATORES = [0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.9, 0.95] as const;

/** Valores "altos" (metade de cima): aparecem em laranja. */
export const ehValorAlto = (valor: number) => valor >= VALORES[13];

export type Fase = 'escolher' | 'abrir' | 'proposta' | 'troca' | 'fim';

export type Fim =
  | { tipo: 'topou'; premio: number; proposta: number; valorDaMinha: number }
  | { tipo: 'ficou' | 'trocou'; premio: number; valorDaMinha: number; outra: number; valorDaOutra: number };

export interface Estado {
  /** valores[i] = valor dentro da maleta número i + 1. */
  valores: number[];
  /** Número da maleta dele (1 a 26). */
  minha: number | null;
  /** Números das maletas já abertas, na ordem. */
  abertas: number[];
  /** Rodada atual (0 a 8). */
  rodada: number;
  fase: Fase;
  /** Proposta da Banca na mesa (só na fase 'proposta'). */
  proposta: number | null;
  /** Propostas já recusadas. */
  recusadas: number[];
  fim: Fim | null;
}

export function embaralhar<T>(lista: readonly T[], aleatorio: () => number = Math.random): T[] {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** Sorteia os 26 valores nas 26 maletas. */
export const sortearMaletas = (aleatorio: () => number = Math.random): number[] => embaralhar(VALORES, aleatorio);

export function novoJogo(aleatorio: () => number = Math.random): Estado {
  return {
    valores: sortearMaletas(aleatorio),
    minha: null,
    abertas: [],
    rodada: 0,
    fase: 'escolher',
    proposta: null,
    recusadas: [],
    fim: null,
  };
}

export const valorDa = (e: Estado, maleta: number) => e.valores[maleta - 1];

/** Quantas maletas já foram abertas antes da rodada `rodada`. */
export const abertasAntesDa = (rodada: number) => RODADAS.slice(0, rodada).reduce((a, b) => a + b, 0);

/** Quantas maletas ainda faltam abrir nesta rodada. */
export function faltamNaRodada(e: Estado): number {
  if (e.fase !== 'abrir') return 0;
  return abertasAntesDa(e.rodada) + RODADAS[e.rodada] - e.abertas.length;
}

/** Números das maletas ainda fechadas (inclui a dele). */
export function fechadas(e: Estado): number[] {
  return Array.from({ length: TOTAL_MALETAS }, (_, i) => i + 1).filter((n) => !e.abertas.includes(n));
}

/** Valores que ainda estão em jogo (nas maletas fechadas). */
export const valoresRestantes = (e: Estado) => fechadas(e).map((n) => valorDa(e, n));

export function podeAbrir(e: Estado, maleta: number): boolean {
  return e.fase === 'abrir' && maleta >= 1 && maleta <= TOTAL_MALETAS && maleta !== e.minha && !e.abertas.includes(maleta);
}

export function escolherMinha(e: Estado, maleta: number): Estado | null {
  if (e.fase !== 'escolher' || maleta < 1 || maleta > TOTAL_MALETAS) return null;
  return { ...e, minha: maleta, fase: 'abrir' };
}

/** Arredonda para um valor "bonito" (ex.: 37.412 → 37.500). */
export function arredondarBonito(valor: number): number {
  if (valor <= 0) return 0;
  const passo =
    valor < 10
      ? 1
      : valor < 100
        ? 5
        : valor < 1_000
          ? 50
          : valor < 10_000
            ? 100
            : valor < 100_000
              ? 500
              : valor < 1_000_000
                ? 5_000
                : 10_000;
  return Math.max(passo, Math.round(valor / passo) * passo);
}

/** Proposta da Banca: média dos restantes × fator da rodada, com ±5% de variação. */
export function calcularProposta(restantes: number[], rodada: number, aleatorio: () => number = Math.random): number {
  const media = restantes.reduce((a, b) => a + b, 0) / restantes.length;
  const variacao = 0.95 + 0.1 * aleatorio();
  return arredondarBonito(media * FATORES[rodada] * variacao);
}

/** Abre uma maleta. No fim da rodada, a Banca faz a proposta. */
export function abrirMaleta(e: Estado, maleta: number, aleatorio: () => number = Math.random): Estado | null {
  if (!podeAbrir(e, maleta)) return null;
  const aberto: Estado = { ...e, abertas: [...e.abertas, maleta] };
  if (faltamNaRodada(aberto) > 0) return aberto;
  return { ...aberto, fase: 'proposta', proposta: calcularProposta(valoresRestantes(aberto), aberto.rodada, aleatorio) };
}

/** TOPO! Leva a proposta. */
export function topar(e: Estado): Estado | null {
  if (e.fase !== 'proposta' || e.proposta == null || e.minha == null) return null;
  return {
    ...e,
    fase: 'fim',
    fim: { tipo: 'topou', premio: e.proposta, proposta: e.proposta, valorDaMinha: valorDa(e, e.minha) },
  };
}

export const ehUltimaRodada = (rodada: number) => rodada === RODADAS.length - 1;

/** NÃO TOPO! Segue para a próxima rodada (ou para a troca, depois da última). */
export function naoTopar(e: Estado): Estado | null {
  if (e.fase !== 'proposta' || e.proposta == null) return null;
  const recusadas = [...e.recusadas, e.proposta];
  if (ehUltimaRodada(e.rodada)) return { ...e, fase: 'troca', proposta: null, recusadas };
  return { ...e, fase: 'abrir', rodada: e.rodada + 1, proposta: null, recusadas };
}

/** A outra maleta que sobrou na final. */
export function outraMaleta(e: Estado): number | null {
  const resto = fechadas(e).filter((n) => n !== e.minha);
  return resto.length === 1 ? resto[0] : null;
}

/** Última pergunta: ficar com a sua maleta ou trocar pela outra. */
export function decidirTroca(e: Estado, trocar: boolean): Estado | null {
  const outra = outraMaleta(e);
  if (e.fase !== 'troca' || e.minha == null || outra == null) return null;
  const valorDaMinha = valorDa(e, e.minha);
  const valorDaOutra = valorDa(e, outra);
  return {
    ...e,
    fase: 'fim',
    fim: { tipo: trocar ? 'trocou' : 'ficou', premio: trocar ? valorDaOutra : valorDaMinha, valorDaMinha, outra, valorDaOutra },
  };
}

/** "Se você tivesse continuado…": abre a próxima rodada ao acaso e diz qual seria a próxima proposta.
 *  Depois da última proposta, diz quanto levaria ficando com a própria maleta. */
export function simularContinuacao(
  e: Estado,
  aleatorio: () => number = Math.random,
): { tipo: 'proposta'; valor: number } | { tipo: 'maleta'; valor: number } | null {
  if (e.minha == null || e.fim?.tipo !== 'topou') return null;
  if (ehUltimaRodada(e.rodada)) return { tipo: 'maleta', valor: valorDa(e, e.minha) };
  const proxima = e.rodada + 1;
  const candidatas = fechadas(e).filter((n) => n !== e.minha);
  const abrir = embaralhar(candidatas, aleatorio).slice(0, RODADAS[proxima]);
  const restantes = fechadas(e)
    .filter((n) => !abrir.includes(n))
    .map((n) => valorDa(e, n));
  return { tipo: 'proposta', valor: calcularProposta(restantes, proxima, aleatorio) };
}

/** R$ 0,50 · R$ 1 · R$ 37.500 · R$ 1.000.000 */
export function formatarReais(valor: number): string {
  if (!Number.isInteger(valor)) return `R$ ${valor.toFixed(2).replace('.', ',')}`;
  return `R$ ${valor.toLocaleString('pt-BR')}`;
}

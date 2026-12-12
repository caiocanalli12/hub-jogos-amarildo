/* =====================================================================
   Bot Caio das damas.
   - Fácil: lance aleatório, mas em ~50% das vezes evita entregar peça de graça.
   - Médio: minimax com poda alfa-beta, profundidade 4.
   ===================================================================== */
import {
  TAM,
  aplicarNoTabuleiro,
  coluna,
  haCapturaObrigatoria,
  lancesLegais,
  linha,
  outro,
  ultimaFileira,
  type Lado,
  type Lance,
  type Tabuleiro,
} from './logic';

export type Dificuldade = 'facil' | 'medio';
export type Aleatorio = () => number;

export const PROFUNDIDADE_MEDIO = 4;

/* ----------------------------- Fácil ----------------------------- */

/** Depois deste lance, o adversário pode capturar? */
function entregaPeca(t: Tabuleiro, lance: Lance, lado: Lado): boolean {
  return haCapturaObrigatoria(aplicarNoTabuleiro(t, lance), outro(lado));
}

export function lanceFacil(t: Tabuleiro, lado: Lado, aleatorio: Aleatorio = Math.random): Lance | null {
  const lances = lancesLegais(t, lado);
  if (lances.length === 0) return null;
  let opcoes = lances;
  if (aleatorio() < 0.5) {
    const seguros = lances.filter((l) => !entregaPeca(t, l, lado));
    if (seguros.length > 0) opcoes = seguros;
  }
  return opcoes[Math.floor(aleatorio() * opcoes.length)];
}

/* ----------------------------- Médio ----------------------------- */

const PECA = 1;
const DAMA = 3;
const BONUS_AVANCO = 0.04; // por fileira avançada (peça comum)
const BONUS_CENTRO = 0.1;
const BONUS_GUARDA = 0.12; // peça comum guardando a própria última fileira

/** Avaliação do ponto de vista de `lado` (positivo = bom para ele). */
export function avaliar(t: Tabuleiro, lado: Lado): number {
  let total = 0;
  for (let c = 0; c < t.length; c++) {
    const p = t[c];
    if (!p) continue;
    let v = p.dama ? DAMA : PECA;
    const l = linha(c);
    const col = coluna(c);
    if (!p.dama) {
      const avancadas = p.lado === 'jogador' ? TAM - 1 - l : l;
      v += avancadas * BONUS_AVANCO;
      // Fileira de onde as peças saíram = última fileira do adversário.
      if (l === ultimaFileira(outro(p.lado))) v += BONUS_GUARDA;
    }
    if (l >= 2 && l <= 5 && col >= 2 && col <= 5) v += BONUS_CENTRO;
    total += p.lado === lado ? v : -v;
  }
  return total;
}

const VITORIA = 1000;

function minimax(t: Tabuleiro, vez: Lado, eu: Lado, prof: number, alfa: number, beta: number): number {
  const lances = lancesLegais(t, vez);
  if (lances.length === 0) return vez === eu ? -VITORIA - prof : VITORIA + prof; // quem não joga perde
  if (prof === 0) return avaliar(t, eu);
  if (vez === eu) {
    let melhor = -Infinity;
    for (const l of lances) {
      melhor = Math.max(melhor, minimax(aplicarNoTabuleiro(t, l), outro(vez), eu, prof - 1, alfa, beta));
      alfa = Math.max(alfa, melhor);
      if (alfa >= beta) break;
    }
    return melhor;
  }
  let pior = Infinity;
  for (const l of lances) {
    pior = Math.min(pior, minimax(aplicarNoTabuleiro(t, l), outro(vez), eu, prof - 1, alfa, beta));
    beta = Math.min(beta, pior);
    if (alfa >= beta) break;
  }
  return pior;
}

export function lanceMedio(t: Tabuleiro, lado: Lado, aleatorio: Aleatorio = Math.random, profundidade = PROFUNDIDADE_MEDIO): Lance | null {
  const lances = lancesLegais(t, lado);
  if (lances.length === 0) return null;
  if (lances.length === 1) return lances[0];
  let melhorValor = -Infinity;
  let melhores: Lance[] = [];
  for (const l of lances) {
    const v = minimax(aplicarNoTabuleiro(t, l), outro(lado), lado, profundidade - 1, -Infinity, Infinity);
    if (v > melhorValor + 1e-9) {
      melhorValor = v;
      melhores = [l];
    } else if (Math.abs(v - melhorValor) <= 1e-9) melhores.push(l);
  }
  // Empate de valor: varia um pouco para não jogar sempre igual.
  return melhores[Math.floor(aleatorio() * melhores.length)];
}

export function escolherLance(t: Tabuleiro, lado: Lado, dificuldade: Dificuldade, aleatorio: Aleatorio = Math.random): Lance | null {
  return dificuldade === 'facil' ? lanceFacil(t, lado, aleatorio) : lanceMedio(t, lado, aleatorio);
}

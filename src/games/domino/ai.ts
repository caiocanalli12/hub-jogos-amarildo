/* Bot Caio do dominó: prefere carroças e peças de soma alta e tenta deixar nas
   pontas números que ele tem (e que o Amarildo já mostrou não ter). */
import { ehCarroca, jogar, lancesLegais, pontas, somaPeca, temNumero, type Estado, type Lance, type Ponta } from './logic';

export type Acao = { tipo: 'jogar'; pecaId: string; ponta: Ponta } | { tipo: 'comprar' } | { tipo: 'passar' };

const PESO_SOMA = 1;
const BONUS_CARROCA = 4;
const BONUS_NUMERO_QUE_TENHO = 1.2;
const BONUS_NUMERO_QUE_ELE_NAO_TEM = 3;
const RUIDO = 0.6;

export function pontuarLance(e: Estado, lance: Lance, aleatorio: () => number = Math.random): number {
  const peca = e.maos.caio.find((p) => p.id === lance.pecaId)!;
  let pontos = somaPeca(peca) * PESO_SOMA + (ehCarroca(peca) ? BONUS_CARROCA : 0);

  const depois = jogar(e, 'caio', lance.pecaId, lance.ponta);
  const pts = depois ? pontas(depois) : null;
  if (depois && pts) {
    const resto = depois.maos.caio;
    for (const n of [pts.esq, pts.dir]) {
      pontos += resto.filter((p) => temNumero(p, n)).length * BONUS_NUMERO_QUE_TENHO;
      if (e.faltas.jogador.includes(n)) pontos += BONUS_NUMERO_QUE_ELE_NAO_TEM;
    }
  }
  return pontos + aleatorio() * RUIDO;
}

export function escolherLance(e: Estado, aleatorio: () => number = Math.random): Lance | null {
  const lances = lancesLegais(e, 'caio');
  if (lances.length === 0) return null;
  let melhor = lances[0];
  let melhorPontos = -Infinity;
  for (const l of lances) {
    const p = pontuarLance(e, l, aleatorio);
    if (p > melhorPontos) {
      melhor = l;
      melhorPontos = p;
    }
  }
  return melhor;
}

/** O que o Caio faz agora (null quando não é a vez dele ou o jogo acabou). */
export function decidirAcao(e: Estado, aleatorio: () => number = Math.random): Acao | null {
  if (e.vencedor || e.vez !== 'caio') return null;
  const lance = escolherLance(e, aleatorio);
  if (lance) return { tipo: 'jogar', pecaId: lance.pecaId, ponta: lance.ponta };
  return e.monte.length > 0 ? { tipo: 'comprar' } : { tipo: 'passar' };
}

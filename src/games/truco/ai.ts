/* Bot Caio do truco: estratégia simples, que dá trabalho mas é vencível. */
import {
  forcaCarta,
  podeAumentar,
  podeCobrir,
  podePedir,
  rodadaAtual,
  type Carta,
  type Lado,
  type Mao,
  type RegrasTruco,
  type Resposta,
} from './logic';

export type AcaoCaio =
  | { tipo: 'jogar'; cartaId: string; coberta: boolean }
  | { tipo: 'pedir' }
  | { tipo: 'responder'; resposta: Resposta }
  | { tipo: 'decidir'; escolha: 'jogar' | 'correr' };

type Aleatorio = () => number;

/** Força de 0 a 1: comuns até 0,75 (o 3); manilhas de 0,85 a 1. */
export function forcaNormalizada(c: Carta, regras: RegrasTruco, m: Mao): number {
  const f = forcaCarta(c, regras, m.manilha);
  return f >= 100 ? 0.85 + (f - 100) * 0.05 : (f / 9) * 0.75;
}

/** Chance (aproximada) de o lado ganhar a mão, de 0 a 1. */
export function avaliarMao(m: Mao, regras: RegrasTruco, lado: Lado = 'caio'): number {
  const cartas = m.maos[lado].map((c) => forcaNormalizada(c, regras, m)).sort((a, b) => b - a);
  const fechadas = m.rodadas.filter((r) => r.vencedor !== null);
  const ganhas = fechadas.filter((r) => r.vencedor === lado).length;
  const perdidas = fechadas.filter((r) => r.vencedor !== lado && r.vencedor !== 'empate').length;
  if (cartas.length === 0) return ganhas > perdidas ? 1 : 0;

  // As melhores cartas pesam mais.
  const pesos = [0.6, 0.3, 0.1];
  let media = 0;
  let soma = 0;
  cartas.forEach((f, i) => {
    media += f * pesos[i];
    soma += pesos[i];
  });
  media /= soma;

  let s = 0.5 + (media - 0.5) * 1.3 + 0.3 * (ganhas - perdidas);
  if (cartas.filter((f) => f >= 0.85).length >= 2) s += 0.12;

  // Se o adversário já jogou nesta rodada, conta se dá para ganhar dele.
  const atual = m.rodadas[m.rodadas.length - 1];
  if (atual && atual.vencedor === null && atual.jogadas[0]?.lado !== lado) {
    const j = atual.jogadas[0];
    const dele = j.coberta ? -1 : forcaCarta(j.carta, regras, m.manilha);
    const meu = Math.max(...m.maos[lado].map((c) => forcaCarta(c, regras, m.manilha)));
    s += meu > dele ? 0.15 : -0.15;
  }
  return Math.max(0, Math.min(1, s));
}

/** Qual carta o Caio joga. */
export function escolherCarta(m: Mao, regras: RegrasTruco, aleatorio: Aleatorio = Math.random): { cartaId: string; coberta: boolean } {
  const lado: Lado = 'caio';
  const cartas = [...m.maos[lado]].sort((a, b) => forcaCarta(a, regras, m.manilha) - forcaCarta(b, regras, m.manilha));
  const f = (c: Carta) => forcaCarta(c, regras, m.manilha);
  const fraca = cartas[0];
  const forte = cartas[cartas.length - 1];

  // Mão às cegas: qualquer uma.
  if (m.tipo === 'ferro') return { cartaId: cartas[Math.floor(aleatorio() * cartas.length)].id, coberta: false };

  const r = rodadaAtual(m);
  const fechadas = m.rodadas.filter((x) => x.vencedor !== null);
  const ganhouPrimeira = fechadas[0]?.vencedor === lado;
  const atual = m.rodadas[m.rodadas.length - 1];
  const respondendo = atual && atual.vencedor === null && atual.jogadas.length === 1;

  if (respondendo) {
    const j = atual.jogadas[0];
    const dele = j.coberta ? -1 : f(j.carta);
    // Mata com a carta mais fraca que vence.
    const vence = cartas.find((c) => f(c) > dele);
    if (vence) {
      // Já ganhou a 1ª? Na 2ª, empatar também leva a mão: guarda a carta forte.
      const empata = cartas.find((c) => f(c) === dele);
      if (ganhouPrimeira && empata && f(empata) < f(vence)) return { cartaId: empata.id, coberta: false };
      return { cartaId: vence.id, coberta: false };
    }
    const empata = cartas.find((c) => f(c) === dele);
    if (empata && (ganhouPrimeira || r === 0)) return { cartaId: empata.id, coberta: false };
    // Não ganha: entrega a mais fraca (às vezes coberta).
    return { cartaId: fraca.id, coberta: podeCobrir(m) && aleatorio() < 0.4 };
  }

  // Abrindo a rodada.
  if (r === 0) {
    const naoManilhas = cartas.filter((c) => f(c) < 100);
    const melhorComum = naoManilhas[naoManilhas.length - 1];
    if (melhorComum && f(melhorComum) >= 6) return { cartaId: melhorComum.id, coberta: false };
    return { cartaId: cartas[Math.min(1, cartas.length - 1)].id, coberta: false };
  }
  if (ganhouPrimeira) {
    // Já ganhou a 1ª: guarda a manilha e joga a mais fraca.
    return { cartaId: fraca.id, coberta: podeCobrir(m) && f(fraca) < 4 && aleatorio() < 0.3 };
  }
  return { cartaId: forte.id, coberta: false };
}

/** O que o Caio faz agora (null = não é com ele). */
export function decidirAcao(m: Mao, regras: RegrasTruco, placar: Record<Lado, number>, aleatorio: Aleatorio = Math.random): AcaoCaio | null {
  if (m.resultado) return null;
  const chance = avaliarMao(m, regras, 'caio');
  const alvo = regras.pontosParaVencer;

  if (m.decisao === 'caio') {
    return { tipo: 'decidir', escolha: chance >= 0.42 || placar.jogador >= alvo - regras.maoDeX.pontosCorrer ? 'jogar' : 'correr' };
  }

  if (m.pedido && m.pedido.quem === 'jogador') {
    // Se correr já daria a vitória ao Amarildo, aceita e tenta a sorte.
    if (placar.jogador + m.valor >= alvo) return { tipo: 'responder', resposta: 'aceitar' };
    if (chance >= 0.78 && podeAumentar(m, regras, 'caio') && aleatorio() < 0.5) return { tipo: 'responder', resposta: 'aumentar' };
    // Perdendo de muito, arrisca mais.
    const coragem = placar.jogador - placar.caio >= 6 ? 0.08 : 0;
    if (chance >= 0.5 - coragem) return { tipo: 'responder', resposta: 'aceitar' };
    if (chance >= 0.38 - coragem && aleatorio() < 0.35) return { tipo: 'responder', resposta: 'aceitar' };
    return { tipo: 'responder', resposta: 'correr' };
  }

  if (m.vez === 'caio' && !m.pedido && !m.decisao) {
    if (podePedir(m, regras, 'caio') && placar.caio + m.valor < alvo) {
      if (chance >= 0.72 && aleatorio() < 0.75) return { tipo: 'pedir' };
      // Blefe de vez em quando (só no primeiro pedido da mão).
      if (m.proximoAumento === 0 && aleatorio() < 0.1) return { tipo: 'pedir' };
    }
    return { tipo: 'jogar', ...escolherCarta(m, regras, aleatorio) };
  }
  return null;
}

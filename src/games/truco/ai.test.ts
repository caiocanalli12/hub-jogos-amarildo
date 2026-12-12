import { describe, expect, it } from 'vitest';
import type { Naipe, Valor } from '../../components/cartasSvg';
import { avaliarMao, decidirAcao, escolherCarta } from './ai';
import { REGRAS_MINEIRO, REGRAS_PAULISTA, jogarCarta, novaMao, pedir, type Carta, type Mao, type RegrasTruco } from './logic';

const N: Record<string, Naipe> = { p: 'paus', c: 'copas', e: 'espadas', o: 'ouros' };
const k = (s: string): Carta => {
  const valor = s.slice(0, -1) as Valor;
  const naipe = N[s.slice(-1)];
  return { id: `${valor}-${naipe}`, valor, naipe };
};
const R = REGRAS_MINEIRO; // manilhas fixas: fácil de montar
function mao(jogador: string[], caio: string[], extra: Partial<Mao> = {}, regras: RegrasTruco = R): Mao {
  const base = novaMao(regras, { jogador: 0, caio: 0 }, 'caio', () => 0.5);
  return { ...base, maos: { jogador: jogador.map(k), caio: caio.map(k) }, ...extra };
}
const placar = { jogador: 0, caio: 0 };
const nunca = () => 0.99;

describe('Caio joga carta', () => {
  it('mata com a carta mais fraca que vence', () => {
    let m = mao(['Kc', '5c', '6c'], ['3e', 'Ae', '2o']);
    m = jogarCarta(m, R, 'jogador', k('Kc').id)!;
    // vence o K com o 2 (não gasta o 3 nem a espadilha)
    expect(escolherCarta(m, R, nunca).cartaId).toBe(k('2o').id);
  });

  it('sem carta que vença, entrega a mais fraca', () => {
    let m = mao(['4p', '5c', '6c'], ['3e', '5e', 'Ko']);
    m = jogarCarta(m, R, 'jogador', k('4p').id)!; // zap
    expect(escolherCarta(m, R, nunca).cartaId).toBe(k('5e').id);
  });

  it('guarda a manilha quando já ganhou a 1ª rodada', () => {
    let m = mao(['5c', '6c', 'Qc'], ['3e', '4p', '6o'], { vez: 'caio' });
    m = jogarCarta(m, R, 'caio', k('3e').id)!;
    m = jogarCarta(m, R, 'jogador', k('5c').id)!; // Caio ganhou a 1ª
    expect(m.vez).toBe('caio');
    expect(escolherCarta(m, R, nunca).cartaId).toBe(k('6o').id);
  });

  it('perdeu a 1ª: joga a mais forte na 2ª', () => {
    let m = mao(['3c', '6c', 'Qc'], ['2e', '4p', '6o'], { vez: 'jogador' });
    m = jogarCarta(m, R, 'jogador', k('3c').id)!;
    m = jogarCarta(m, R, 'caio', k('6o').id)!;
    m = jogarCarta(m, R, 'jogador', k('6c').id)!;
    m = jogarCarta(m, R, 'caio', k('2e').id)!; // Caio ganha a 2ª e abre a 3ª
    expect(m.vez).toBe('caio');
    expect(escolherCarta(m, R, nunca).cartaId).toBe(k('4p').id);
  });
});

describe('Caio e os pedidos', () => {
  it('mão forte pede truco; mão fraca não pede (sem blefe)', () => {
    const forte = mao(['5c', '6c', 'Qc'], ['4p', '7c', '3e'], { vez: 'caio' });
    expect(avaliarMao(forte, R)).toBeGreaterThan(0.72);
    expect(decidirAcao(forte, R, placar, () => 0.2)).toEqual({ tipo: 'pedir' });
    const fraca = mao(['5c', '6c', 'Qc'], ['4e', '5o', '6e'], { vez: 'caio' });
    expect(decidirAcao(fraca, R, placar, nunca)?.tipo).toBe('jogar');
  });

  it('blefa às vezes (~10%) com mão fraca', () => {
    const fraca = mao(['5c', '6c', 'Qc'], ['4e', '5o', '6e'], { vez: 'caio' });
    expect(decidirAcao(fraca, R, placar, () => 0.05)).toEqual({ tipo: 'pedir' });
  });

  it('corre com mão fraca e aceita com mão boa', () => {
    const fraca = pedir(mao(['5c', '6c', 'Qc'], ['4e', '5o', '6e']), R, 'jogador')!;
    expect(decidirAcao(fraca, R, placar, nunca)).toEqual({ tipo: 'responder', resposta: 'correr' });
    const boa = pedir(mao(['5c', '6c', 'Qc'], ['3e', '2o', 'Ae']), R, 'jogador')!;
    expect(decidirAcao(boa, R, placar, nunca)).toEqual({ tipo: 'responder', resposta: 'aceitar' });
    const otima = pedir(mao(['5c', '6c', 'Qc'], ['4p', '7c', 'Ae']), R, 'jogador')!;
    expect(decidirAcao(otima, R, placar, () => 0.1)).toEqual({ tipo: 'responder', resposta: 'aumentar' });
  });

  it('se correr já perde a partida, aceita', () => {
    const fraca = pedir(mao(['5c', '6c', 'Qc'], ['4e', '5o', '6e']), R, 'jogador')!;
    expect(decidirAcao(fraca, R, { jogador: 10, caio: 3 }, nunca)).toEqual({ tipo: 'responder', resposta: 'aceitar' });
  });

  it('mão de onze: joga com mão boa e corre com mão ruim', () => {
    const P = REGRAS_PAULISTA;
    const base = novaMao(P, { jogador: 3, caio: 11 }, 'jogador', () => 0.5);
    const manilha = base.manilha!;
    const boa = { ...base, maos: { ...base.maos, caio: [{ id: 'x', valor: manilha, naipe: 'paus' as Naipe }, k('3e'), k('2o')] } };
    expect(decidirAcao(boa, P, { jogador: 3, caio: 11 }, nunca)).toEqual({ tipo: 'decidir', escolha: 'jogar' });
    const ruins = (['4e', '5o', '6e'] as const).map(k).filter((c) => c.valor !== manilha);
    const ruim = { ...base, maos: { ...base.maos, caio: ruins } };
    expect(decidirAcao(ruim, P, { jogador: 3, caio: 11 }, nunca)).toEqual({ tipo: 'decidir', escolha: 'correr' });
  });
});

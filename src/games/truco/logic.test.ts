import { describe, expect, it } from 'vitest';
import type { Naipe, Valor } from '../../components/cartasSvg';
import {
  REGRAS_MINEIRO,
  REGRAS_PAULISTA,
  contabilizar,
  criarBaralho,
  decidirMaoDeX,
  forcaCarta,
  jogarCarta,
  manilhaDaVira,
  novaMao,
  novoJogo,
  pedir,
  podeAumentar,
  podeCobrir,
  podePedir,
  proximaMao,
  responder,
  vencedorDaMao,
  vencedorDoJogo,
  type Carta,
  type Jogo,
  type Mao,
  type RegrasTruco,
} from './logic';

const N: Record<string, Naipe> = { p: 'paus', c: 'copas', e: 'espadas', o: 'ouros' };
/** "4p" = 4 de paus, "Ac" = Ás de copas. */
const k = (s: string): Carta => {
  const valor = s.slice(0, -1) as Valor;
  const naipe = N[s.slice(-1)];
  return { id: `${valor}-${naipe}`, valor, naipe };
};

function mao(regras: RegrasTruco, jogador: string[], caio: string[], extra: Partial<Mao> = {}): Mao {
  const base = novaMao(regras, { jogador: 0, caio: 0 }, 'caio', () => 0.5);
  return { ...base, maos: { jogador: jogador.map(k), caio: caio.map(k) }, ...extra };
}

/** Joga em sequência: [lado, carta][]. */
function jogar(m: Mao, regras: RegrasTruco, jogadas: [('jogador' | 'caio'), string][]): Mao {
  for (const [lado, c] of jogadas) {
    const r = jogarCarta(m, regras, lado, k(c).id);
    if (!r) throw new Error(`jogada inválida: ${lado} ${c}`);
    m = r;
  }
  return m;
}

describe('baralho e ordem das cartas', () => {
  it('tem 40 cartas, sem 8, 9 e 10', () => {
    const b = criarBaralho();
    expect(b).toHaveLength(40);
    expect(b.some((c) => ['8', '9', '10'].includes(c.valor))).toBe(false);
  });

  it('comuns: 3 > 2 > A > K > J > Q > 7 > 6 > 5 > 4, e mesmo valor empata', () => {
    const f = (s: string) => forcaCarta(k(s), REGRAS_PAULISTA, '5');
    const ordem = ['3c', '2c', 'Ac', 'Kc', 'Jc', 'Qc', '7c', '6c', '4c'];
    for (let i = 0; i < ordem.length - 1; i++) expect(f(ordem[i])).toBeGreaterThan(f(ordem[i + 1]));
    expect(f('3p')).toBe(f('3o'));
    expect(f('Kc')).toBe(f('Ke'));
  });

  it('paulista: a manilha é a seguinte à vira, com o ciclo 3 → 4', () => {
    expect(manilhaDaVira('4')).toBe('5');
    expect(manilhaDaVira('7')).toBe('Q');
    expect(manilhaDaVira('Q')).toBe('J');
    expect(manilhaDaVira('K')).toBe('A');
    expect(manilhaDaVira('2')).toBe('3');
    expect(manilhaDaVira('3')).toBe('4');
  });

  it('paulista: manilhas por naipe (zap > copas > espadas > pica-fumo) acima de todas', () => {
    const f = (s: string) => forcaCarta(k(s), REGRAS_PAULISTA, '4');
    expect(f('4p')).toBeGreaterThan(f('4c'));
    expect(f('4c')).toBeGreaterThan(f('4e'));
    expect(f('4e')).toBeGreaterThan(f('4o'));
    expect(f('4o')).toBeGreaterThan(f('3p'));
  });

  it('mineiro: 4♣ > 7♥ > A♠ > 7♦ e depois as comuns', () => {
    const f = (s: string) => forcaCarta(k(s), REGRAS_MINEIRO, null);
    expect(f('4p')).toBeGreaterThan(f('7c'));
    expect(f('7c')).toBeGreaterThan(f('Ae'));
    expect(f('Ae')).toBeGreaterThan(f('7o'));
    expect(f('7o')).toBeGreaterThan(f('3p'));
    // as outras cartas desses valores são comuns
    expect(f('4c')).toBe(f('4o'));
    expect(f('7p')).toBe(f('7e'));
    expect(f('Ac')).toBeLessThan(f('2o'));
  });

  it('a vira só existe no paulista', () => {
    const p = novaMao(REGRAS_PAULISTA, { jogador: 0, caio: 0 }, 'caio');
    expect(p.vira).not.toBeNull();
    expect(p.manilha).toBe(manilhaDaVira(p.vira!.valor));
    const m = novaMao(REGRAS_MINEIRO, { jogador: 0, caio: 0 }, 'caio');
    expect(m.vira).toBeNull();
    expect(p.maos.jogador).toHaveLength(3);
    expect(p.valor).toBe(1);
    expect(m.valor).toBe(2);
  });
});

describe('empates entre rodadas', () => {
  const J = 'jogador' as const;
  const C = 'caio' as const;
  const E = 'empate' as const;
  it('1ª empatou → quem ganhar a 2ª leva', () => {
    expect(vencedorDaMao([E, J])).toBe(J);
    expect(vencedorDaMao([E, C])).toBe(C);
  });
  it('1ª e 2ª empataram → a 3ª decide', () => {
    expect(vencedorDaMao([E, E])).toBeNull();
    expect(vencedorDaMao([E, E, C])).toBe(C);
  });
  it('ganhou a 1ª e a 2ª empatou → quem ganhou a 1ª', () => {
    expect(vencedorDaMao([J, E])).toBe(J);
  });
  it('1ª de um, 2ª do outro, 3ª empatou → quem ganhou a 1ª', () => {
    expect(vencedorDaMao([C, J])).toBeNull();
    expect(vencedorDaMao([C, J, E])).toBe(C);
    expect(vencedorDaMao([C, J, J])).toBe(J);
  });
  it('as três empataram → ninguém pontua', () => {
    expect(vencedorDaMao([E, E, E])).toBe(E);
  });
  it('ganhar as duas primeiras encerra a mão', () => {
    expect(vencedorDaMao([J, J])).toBe(J);
  });

  it('na mesa: três empates não dão ponto a ninguém', () => {
    const R = REGRAS_MINEIRO;
    let m = mao(R, ['3c', 'Kc', '5c'], ['3e', 'Ke', '5e']);
    m = jogar(m, R, [['jogador', '3c'], ['caio', '3e'], ['jogador', 'Kc'], ['caio', 'Ke'], ['jogador', '5c'], ['caio', '5e']]);
    expect(m.resultado).toEqual({ vencedor: null, pontos: 0, motivo: 'empate' });
  });

  it('na mesa: quem vence a rodada começa a próxima; no empate, recomeça quem abriu', () => {
    const R = REGRAS_MINEIRO;
    let m = mao(R, ['3c', '5c', '6c'], ['2e', 'Ke', '5e']);
    m = jogar(m, R, [['jogador', '5c'], ['caio', '5e']]);
    expect(m.rodadas[0].vencedor).toBe('empate');
    expect(m.vez).toBe('jogador');
    m = jogar(m, R, [['jogador', '6c'], ['caio', 'Ke']]);
    expect(m.resultado).toMatchObject({ vencedor: 'caio', pontos: 2 });
  });
});

describe('carta coberta', () => {
  it('só a partir da 2ª rodada, e vale como a mais fraca', () => {
    const R = REGRAS_MINEIRO;
    let m = mao(R, ['3c', 'Kc', '5c'], ['4e', 'Ke', '6e']);
    expect(podeCobrir(m)).toBe(false);
    expect(jogarCarta(m, R, 'jogador', k('3c').id, true)).toBeNull();
    m = jogar(m, R, [['jogador', '3c'], ['caio', '4e']]);
    expect(podeCobrir(m)).toBe(true);
    m = jogarCarta(m, R, 'jogador', k('Kc').id, true)!;
    m = jogar(m, R, [['caio', '6e']]);
    expect(m.rodadas[1].vencedor).toBe('caio'); // o K coberto perdeu para o 6
  });
});

describe('pedidos de aumento', () => {
  const R = REGRAS_PAULISTA;

  it('truco aceito: a mão passa a valer 3 e só o outro pode pedir SEIS', () => {
    let m = mao(R, ['3c', 'Kc', '5c'], ['4e', 'Ke', '6e']);
    expect(podePedir(m, R, 'caio')).toBe(false); // não é a vez dele
    m = pedir(m, R, 'jogador')!;
    expect(m.pedido).toEqual({ quem: 'jogador', nivel: 0 });
    expect(jogarCarta(m, R, 'jogador', k('3c').id)).toBeNull(); // espera a resposta
    m = responder(m, R, 'caio', 'aceitar')!;
    expect(m.valor).toBe(3);
    expect(podePedir(m, R, 'jogador')).toBe(false); // quem pediu por último não aumenta
    m = jogar(m, R, [['jogador', '5c']]);
    expect(podePedir(m, R, 'caio')).toBe(true);
    m = pedir(m, R, 'caio')!;
    expect(m.pedido?.nivel).toBe(1); // SEIS
  });

  it('aumentar aceita o pedido e pede o próximo; o último nível não aumenta', () => {
    let m = mao(R, ['3c', 'Kc', '5c'], ['4e', 'Ke', '6e']);
    m = pedir(m, R, 'jogador')!;
    expect(responder(m, R, 'jogador', 'aceitar')).toBeNull(); // não responde o próprio pedido
    m = responder(m, R, 'caio', 'aumentar')!; // SEIS
    expect(m.valor).toBe(3);
    expect(m.pedido).toEqual({ quem: 'caio', nivel: 1 });
    m = responder(m, R, 'jogador', 'aumentar')!; // NOVE
    m = responder(m, R, 'caio', 'aumentar')!; // DOZE
    expect(m.pedido).toEqual({ quem: 'caio', nivel: 3 });
    expect(podeAumentar(m, R, 'jogador')).toBe(false);
    expect(responder(m, R, 'jogador', 'aumentar')).toBeNull();
    m = responder(m, R, 'jogador', 'aceitar')!;
    expect(m.valor).toBe(12);
    expect(podePedir(m, R, 'jogador')).toBe(false);
  });

  it('mineiro: TRUCO 4 → SEIS 6 → DEZ 10 → DOZE 12', () => {
    const M = REGRAS_MINEIRO;
    expect(M.aumentos.map((a) => `${a.nome} ${a.valor}`)).toEqual(['TRUCO 4', 'SEIS 6', 'DEZ 10', 'DOZE 12']);
    let m = mao(M, ['3c', 'Kc', '5c'], ['4e', 'Ke', '6e']);
    m = responder(pedir(m, M, 'jogador')!, M, 'caio', 'aceitar')!;
    expect(m.valor).toBe(4);
  });
});

describe('correr', () => {
  const R = REGRAS_PAULISTA;
  it('correr do truco dá o valor de antes do pedido (1)', () => {
    let m = mao(R, ['3c', 'Kc', '5c'], ['4e', 'Ke', '6e']);
    m = responder(pedir(m, R, 'jogador')!, R, 'caio', 'correr')!;
    expect(m.resultado).toEqual({ vencedor: 'jogador', pontos: 1, motivo: 'correu', correu: 'caio' });
  });
  it('correr do SEIS dá 3 (o truco já tinha sido aceito)', () => {
    let m = mao(R, ['3c', 'Kc', '5c'], ['4e', 'Ke', '6e']);
    m = responder(pedir(m, R, 'jogador')!, R, 'caio', 'aumentar')!;
    m = responder(m, R, 'jogador', 'correr')!;
    expect(m.resultado).toMatchObject({ vencedor: 'caio', pontos: 3 });
  });
  it('mineiro: correr do truco dá 2', () => {
    const M = REGRAS_MINEIRO;
    let m = mao(M, ['3c', 'Kc', '5c'], ['4e', 'Ke', '6e']);
    m = responder(pedir(m, M, 'jogador')!, M, 'caio', 'correr')!;
    expect(m.resultado?.pontos).toBe(2);
  });
});

describe('mão de onze / dez e mão de ferro', () => {
  it('paulista: quem tem 11 decide; jogar vale 3, correr dá 1; sem truco', () => {
    const R = REGRAS_PAULISTA;
    const m = novaMao(R, { jogador: 11, caio: 4 }, 'caio');
    expect(m.tipo).toBe('maoDeX');
    expect(m.decisao).toBe('jogador');
    expect(jogarCarta(m, R, 'jogador', m.maos.jogador[0].id)).toBeNull(); // decide antes
    expect(decidirMaoDeX(m, R, 'caio', 'jogar')).toBeNull();
    const jogando = decidirMaoDeX(m, R, 'jogador', 'jogar')!;
    expect(jogando.valor).toBe(3);
    expect(podePedir(jogando, R, 'jogador')).toBe(false);
    const correndo = decidirMaoDeX(m, R, 'jogador', 'correr')!;
    expect(correndo.resultado).toMatchObject({ vencedor: 'caio', pontos: 1 });
  });

  it('mineiro: mão de dez vale 4, correr dá 2', () => {
    const R = REGRAS_MINEIRO;
    const m = novaMao(R, { jogador: 3, caio: 10 }, 'jogador');
    expect(m.tipo).toBe('maoDeX');
    expect(m.decisao).toBe('caio');
    expect(decidirMaoDeX(m, R, 'caio', 'jogar')!.valor).toBe(4);
    expect(decidirMaoDeX(m, R, 'caio', 'correr')!.resultado).toMatchObject({ vencedor: 'jogador', pontos: 2 });
  });

  it('mão de ferro (os dois com 11): sem decisão, sem truco, sem coberta', () => {
    const R = REGRAS_PAULISTA;
    let m = novaMao(R, { jogador: 11, caio: 11 }, 'caio');
    expect(m.tipo).toBe('ferro');
    expect(m.decisao).toBeNull();
    expect(m.valor).toBe(1);
    expect(podePedir(m, R, 'jogador')).toBe(false);
    m = jogarCarta(m, R, 'jogador', m.maos.jogador[0].id)!;
    m = jogarCarta(m, R, 'caio', m.maos.caio[0].id)!;
    expect(podeCobrir(m)).toBe(false);
  });

  it('mineiro: os dois com 10 → mão às cegas', () => {
    expect(novaMao(REGRAS_MINEIRO, { jogador: 10, caio: 10 }, 'caio').tipo).toBe('ferro');
  });
});

describe('partida', () => {
  it('quem dá as cartas alterna e quem não deu começa', () => {
    let j = novoJogo('paulista', () => 0.3);
    expect(j.dador).toBe('caio');
    expect(j.mao.vez).toBe('jogador');
    j = { ...j, mao: { ...j.mao, resultado: { vencedor: 'caio', pontos: 1, motivo: 'rodadas' } } };
    expect(proximaMao(j)).toBeNull(); // ainda não contabilizou
    j = contabilizar(j);
    expect(j.placar).toEqual({ jogador: 0, caio: 1 });
    expect(contabilizar(j)).toBe(j); // não soma duas vezes
    const p = proximaMao(j)!;
    expect(p.dador).toBe('jogador');
    expect(p.mao.vez).toBe('caio');
  });

  it('termina em 12 pontos (sem passar de 12)', () => {
    let j: Jogo = { ...novoJogo('mineiro'), placar: { jogador: 9, caio: 5 } };
    j = { ...j, mao: { ...j.mao, resultado: { vencedor: 'jogador', pontos: 4, motivo: 'rodadas' } } };
    j = contabilizar(j);
    expect(j.placar.jogador).toBe(12);
    expect(vencedorDoJogo(j)).toBe('jogador');
    expect(proximaMao(j)).toBeNull();
  });
});

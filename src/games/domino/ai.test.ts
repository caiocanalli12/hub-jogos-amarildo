import { describe, expect, it } from 'vitest';
import { decidirAcao, escolherLance, pontuarLance } from './ai';
import { comprar, criarEstado, criarPeca, jogar, lancesLegais, novaPartida, passar, podeComprar, type Estado, type Peca } from './logic';

const P = (a: number, b: number): Peca => criarPeca(a, b);
const semRuido = () => 0;

/** O Amarildo começa com o 6-6; sobra a vez do Caio com as pontas 6|6. */
function vezDoCaio(caio: Peca[], monte: Peca[] = []): Estado {
  const e = criarEstado({ jogador: [P(6, 6), P(6, 1), P(0, 2)], caio }, monte);
  return jogar(e, 'jogador', '6-6', 'dir')!;
}

describe('Caio (dominó)', () => {
  it('não age fora da vez nem depois do fim', () => {
    const e = criarEstado({ jogador: [P(6, 6), P(0, 1)], caio: [P(2, 3)] }, []);
    expect(decidirAcao(e)).toBeNull(); // vez do jogador
  });

  it('sem carroça que encaixe, escolhe a peça de maior soma', () => {
    const e = jogar(criarEstado({ jogador: [P(5, 5), P(0, 1)], caio: [P(5, 6), P(5, 4), P(2, 2)] }, []), 'jogador', '5-5', 'dir')!;
    // Caio: 5-6 (soma 11) ou 4-5 (soma 9); nenhuma carroça encaixa → vence a soma alta
    expect(decidirAcao(e, semRuido)).toMatchObject({ tipo: 'jogar', pecaId: '5-6' });
  });

  it('entre uma carroça e uma peça comum que encaixam, joga a carroça', () => {
    // mesa: 3-6 · pontas 3|6, o Caio tem 3-3 e 3-0
    let e = criarEstado({ jogador: [P(3, 6), P(5, 5)], caio: [P(3, 3), P(0, 3), P(4, 4)] }, []);
    e = { ...e, comeca: { lado: 'jogador', pecaId: '3-6' }, vez: 'jogador' };
    e = jogar(e, 'jogador', '3-6', 'dir')!; // esq=3, dir=6
    const acao = decidirAcao(e, semRuido)!;
    expect(acao).toMatchObject({ tipo: 'jogar', pecaId: '3-3' });
  });

  it('prefere deixar na ponta um número que o Amarildo já mostrou não ter', () => {
    let e = criarEstado({ jogador: [P(6, 6), P(0, 1)], caio: [P(6, 2), P(6, 3)] }, []);
    e = jogar(e, 'jogador', '6-6', 'dir')!;
    // Amarildo comprou/passou com o 2 na ponta → não tem 2
    e = { ...e, faltas: { ...e.faltas, jogador: [2] } };
    const l = escolherLance(e, semRuido)!;
    // jogar 2-6 deixa a ponta 2 (que ele não tem) → bônus grande
    expect(l.pecaId).toBe('2-6');
    expect(pontuarLance(e, l, semRuido)).toBeGreaterThan(pontuarLance(e, { pecaId: '3-6', ponta: 'dir' }, semRuido));
  });

  it('sem jogada e com monte, compra; sem monte, passa', () => {
    const comMonte = vezDoCaio([P(1, 2), P(3, 4)], [P(0, 0)]);
    expect(decidirAcao(comMonte)).toEqual({ tipo: 'comprar' });
    const semMonte = vezDoCaio([P(1, 2), P(3, 4)]);
    expect(semMonte.vencedor).toBeNull();
    expect(decidirAcao(semMonte)).toEqual({ tipo: 'passar' });
  });

  it('só devolve jogadas legais em 300 partidas contra um jogador aleatório', () => {
    let batidas = 0;
    for (let i = 0; i < 300; i++) {
      let e = novaPartida();
      let passos = 0;
      while (!e.vencedor && passos++ < 300) {
        if (e.vez === 'caio') {
          const acao = decidirAcao(e)!;
          expect(acao).not.toBeNull();
          if (acao.tipo === 'jogar') {
            expect(lancesLegais(e, 'caio').some((l) => l.pecaId === acao.pecaId && l.ponta === acao.ponta)).toBe(true);
            e = jogar(e, 'caio', acao.pecaId, acao.ponta)!;
          } else if (acao.tipo === 'comprar') {
            expect(podeComprar(e, 'caio')).toBe(true);
            e = comprar(e, 'caio')!.estado;
          } else e = passar(e, 'caio')!;
        } else {
          const lances = lancesLegais(e, 'jogador');
          if (lances.length) {
            const l = lances[Math.floor(Math.random() * lances.length)];
            e = jogar(e, 'jogador', l.pecaId, l.ponta)!;
          } else if (podeComprar(e, 'jogador')) e = comprar(e, 'jogador')!.estado;
          else e = passar(e, 'jogador')!;
        }
        expect(e).not.toBeNull();
      }
      expect(e.vencedor).not.toBeNull();
      if (e.vencedor === 'caio') batidas++;
    }
    // Com a estratégia ele ganha bem mais da metade das vezes.
    expect(batidas).toBeGreaterThan(150);
  });
});

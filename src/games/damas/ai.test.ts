import { describe, expect, it } from 'vitest';
import { avaliar, escolherLance, lanceFacil, lanceMedio } from './ai';
import { casa, jogar, lancesLegais, novaPartida, tabuleiroInicial, tabuleiroVazio, type Lado, type Tabuleiro } from './logic';

let n = 0;
const por = (t: Tabuleiro, l: number, c: number, lado: Lado, dama = false) => {
  t[casa(l, c)] = { id: `a${++n}`, lado, dama };
  return t;
};

describe('Caio nas damas', () => {
  it('a avaliação começa equilibrada e valoriza damas', () => {
    expect(avaliar(tabuleiroInicial(), 'caio')).toBeCloseTo(0);
    const t = por(por(tabuleiroVazio(), 4, 4, 'caio', true), 2, 2, 'jogador');
    expect(avaliar(t, 'caio')).toBeGreaterThan(1.5);
  });

  it('fácil: sempre joga um lance legal', () => {
    const t = tabuleiroInicial();
    for (let i = 0; i < 20; i++) {
      const l = lanceFacil(t, 'caio')!;
      expect(lancesLegais(t, 'caio').some((x) => x.de === l.de && x.caminho[0] === l.caminho[0])).toBe(true);
    }
  });

  it('fácil: quando decide ter cuidado, não entrega peça de graça', () => {
    // Caio em (2,2) pode ir para (3,1) (segura) ou (3,3) (o Amarildo em (4,4) captura).
    const t = por(por(tabuleiroVazio(), 2, 2, 'caio'), 4, 4, 'jogador');
    por(t, 6, 6, 'jogador');
    let s = 0;
    const cuidadoso = () => [0.1, 0.99][s++ % 2]; // 1º sorteio < 0.5 → filtra; 2º escolhe
    const l = lanceFacil(t, 'caio', cuidadoso)!;
    expect(l.caminho[0]).toBe(casa(3, 1));
  });

  it('médio: não avança para onde perderia a peça', () => {
    const t = por(por(tabuleiroVazio(), 2, 2, 'caio'), 4, 4, 'jogador');
    por(t, 0, 6, 'caio');
    por(t, 7, 1, 'jogador');
    const l = lanceMedio(t, 'caio', () => 0)!;
    expect(l.caminho[0]).not.toBe(casa(3, 3));
  });

  it('médio: responde em menos de 1 segundo no começo da partida', () => {
    let e = novaPartida();
    e = jogar(e, lancesLegais(e.tabuleiro, 'jogador')[0])!;
    const t0 = performance.now();
    const l = escolherLance(e.tabuleiro, 'caio', 'medio');
    expect(l).not.toBeNull();
    expect(performance.now() - t0).toBeLessThan(1000);
  });

  it('partidas inteiras: médio contra fácil termina e o médio quase sempre vence', () => {
    let s = 3;
    const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    let vitoriasMedio = 0;
    for (let p = 0; p < 6; p++) {
      let e = novaPartida();
      for (let i = 0; i < 400 && !e.vencedor; i++) {
        const l = e.vez === 'caio' ? lanceMedio(e.tabuleiro, 'caio', rnd) : lanceFacil(e.tabuleiro, 'jogador', rnd);
        e = jogar(e, l!)!;
      }
      expect(e.vencedor).not.toBeNull();
      if (e.vencedor === 'caio') vitoriasMedio++;
    }
    expect(vitoriasMedio).toBeGreaterThanOrEqual(5);
  });
});

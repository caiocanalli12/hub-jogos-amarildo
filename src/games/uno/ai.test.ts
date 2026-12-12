import { describe, expect, it } from 'vitest';
import { corPreferida, decidirAcao, escolherCarta } from './ai';
import { cartasJogaveis, comprar, dizerUno, esqueceuUno, jogar, multarUno, novaPartida, passar, type Carta, type Cor, type Estado } from './logic';

const num = (cor: Cor, n: number, k = 1): Carta => ({ id: `${cor}-${n}-${k}`, tipo: 'numero', cor, numero: n });
const acao = (cor: Cor, tipo: 'pular' | 'inverter' | 'mais2', k = 1): Carta => ({ id: `${cor}-${tipo}-${k}`, tipo, cor });
const coringa = (k = 1): Carta => ({ id: `coringa-${k}`, tipo: 'coringa', cor: null });
const mais4 = (k = 1): Carta => ({ id: `mais4-${k}`, tipo: 'mais4', cor: null });
const nunca = () => 0.99;

function estado(caio: Carta[], jogador: Carta[], extra: Partial<Estado> = {}): Estado {
  const mesa = num('vermelho', 5, 2);
  return {
    monte: [num('azul', 1, 9), num('azul', 2, 9)],
    descarte: [mesa],
    corAtual: 'vermelho',
    maos: { jogador, caio },
    vez: 'caio',
    acumulado: 0,
    tipoAcumulo: null,
    comprada: null,
    unoDito: { jogador: false, caio: false },
    vencedor: null,
    reembaralhos: 0,
    ...extra,
  };
}

const muitas = [num('azul', 1), num('azul', 2), num('azul', 3), num('azul', 4), num('azul', 6), num('azul', 7)];

describe('Caio', () => {
  it('escolhe a cor que mais tem', () => {
    expect(corPreferida([num('verde', 1), num('verde', 2), num('azul', 3), coringa()])).toBe('verde');
  });

  it('guarda ações quando o Amarildo tem muitas cartas', () => {
    const e = estado([acao('vermelho', 'mais2'), num('vermelho', 3), num('azul', 4)], muitas);
    expect(escolherCarta(e, nunca)!.id).toBe('vermelho-3-1');
  });

  it('descarta ações quando o Amarildo tem poucas cartas', () => {
    const e = estado([num('vermelho', 3), acao('vermelho', 'pular'), acao('vermelho', 'mais2')], [num('azul', 1), num('azul', 2)]);
    expect(escolherCarta(e, nunca)!.id).toBe('vermelho-mais2-1');
  });

  it('guarda o +4 se tiver outra carta', () => {
    const e = estado([mais4(), coringa(), num('vermelho', 3)], muitas);
    expect(escolherCarta(e, nunca)!.id).toBe('vermelho-3-1');
    const s = estado([mais4(), coringa(), num('azul', 3)], muitas);
    expect(escolherCarta(s, nunca)!.id).toBe('coringa-1');
  });

  it('usa o +4 na emergência', () => {
    const e = estado([mais4(), num('vermelho', 3), num('azul', 4)], [num('azul', 9)]);
    const a = decidirAcao(e, nunca)!;
    expect(a).toMatchObject({ tipo: 'jogar', cartaId: 'mais4-1' });
  });

  it('responde ao acúmulo com +2 antes do +4', () => {
    const e = estado([mais4(), acao('azul', 'mais2'), num('vermelho', 3)], muitas, { acumulado: 2, tipoAcumulo: 'mais2' });
    expect(escolherCarta(e, nunca)!.id).toBe('azul-mais2-1');
  });

  it('compra quando nada serve e escolhe cor ao jogar coringa', () => {
    expect(decidirAcao(estado([num('azul', 3)], muitas), nunca)).toEqual({ tipo: 'comprar' });
    const w = decidirAcao(estado([coringa(), num('verde', 1), num('verde', 2)], muitas), nunca)!;
    expect(w).toEqual({ tipo: 'jogar', cartaId: 'coringa-1', cor: 'verde' });
  });

  it('não joga +4 comprado fora de emergência', () => {
    const e = estado([num('azul', 3), mais4()], muitas, { comprada: { lado: 'caio', cartaId: 'mais4-1' } });
    expect(decidirAcao(e, nunca)).toEqual({ tipo: 'passar' });
  });
});

describe('partidas simuladas', () => {
  it('toda partida termina sem travar e o monte nunca perde cartas', () => {
    let s = 7;
    const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let p = 0; p < 150; p++) {
      let e = novaPartida(rnd);
      for (let passos = 0; !e.vencedor; passos++) {
        if (passos > 3000) throw new Error('travou');
        const total = e.monte.length + e.descarte.length + e.maos.jogador.length + e.maos.caio.length;
        expect(total).toBe(108);
        if (e.vez === 'caio') {
          if (esqueceuUno(e, 'jogador')) e = multarUno(e, 'jogador', rnd)!.estado;
          const a = decidirAcao(e, rnd);
          if (!a) throw new Error('Caio sem ação');
          if (a.tipo === 'jogar') {
            e = jogar(e, 'caio', a.cartaId, a.cor)!;
            if (e.maos.caio.length === 1) e = dizerUno(e, 'caio')!;
          } else if (a.tipo === 'comprar') e = comprar(e, 'caio', rnd)!.estado;
          else e = passar(e, 'caio')!;
        } else {
          // Jogador simples: joga a primeira que serve; às vezes esquece o UNO.
          if (e.comprada) {
            const c = e.maos.jogador.find((x) => x.id === e.comprada!.cartaId)!;
            e = jogar(e, 'jogador', c.id, c.cor ? undefined : 'azul')!;
          } else {
            const c = cartasJogaveis(e, 'jogador')[0];
            const r = c ? jogar(e, 'jogador', c.id, c.cor ? undefined : 'verde') : null;
            e = r ?? comprar(e, 'jogador', rnd)!.estado;
          }
          if (e.maos.jogador.length === 1 && rnd() < 0.5 && !e.vencedor) e = dizerUno(e, 'jogador') ?? e;
        }
      }
    }
  });
});

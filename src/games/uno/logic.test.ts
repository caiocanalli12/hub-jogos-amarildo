import { describe, expect, it } from 'vitest';
import {
  cartaServe,
  cartasJogaveis,
  comprar,
  criarBaralho,
  dizerUno,
  esqueceuUno,
  jogar,
  multarUno,
  novaPartida,
  passar,
  podeComprar,
  podeDizerUno,
  topo,
  type Carta,
  type Cor,
  type Estado,
} from './logic';

const num = (cor: Cor, n: number, k = 1): Carta => ({ id: `${cor}-${n}-${k}`, tipo: 'numero', cor, numero: n });
const acao = (cor: Cor, tipo: 'pular' | 'inverter' | 'mais2', k = 1): Carta => ({ id: `${cor}-${tipo}-${k}`, tipo, cor });
const coringa = (k = 1): Carta => ({ id: `coringa-${k}`, tipo: 'coringa', cor: null });
const mais4 = (k = 1): Carta => ({ id: `mais4-${k}`, tipo: 'mais4', cor: null });

function estado(parcial: Partial<Estado> & { mesa?: Carta }): Estado {
  const mesa = parcial.mesa ?? num('vermelho', 5);
  return {
    monte: parcial.monte ?? [num('azul', 1, 9), num('azul', 2, 9), num('azul', 3, 9), num('azul', 4, 9), num('azul', 6, 9), num('azul', 7, 9)],
    descarte: parcial.descarte ?? [mesa],
    corAtual: parcial.corAtual ?? mesa.cor ?? 'vermelho',
    maos: parcial.maos ?? { jogador: [], caio: [] },
    vez: parcial.vez ?? 'jogador',
    acumulado: parcial.acumulado ?? 0,
    tipoAcumulo: parcial.tipoAcumulo ?? null,
    comprada: parcial.comprada ?? null,
    unoDito: parcial.unoDito ?? { jogador: false, caio: false },
    vencedor: parcial.vencedor ?? null,
    reembaralhos: 0,
  };
}

const seq = (valores: number[]) => {
  let i = 0;
  return () => valores[i++ % valores.length];
};

describe('baralho e início', () => {
  it('tem 108 cartas com a composição certa', () => {
    const b = criarBaralho();
    expect(b).toHaveLength(108);
    expect(new Set(b.map((c) => c.id)).size).toBe(108);
    const vermelhas = b.filter((c) => c.cor === 'vermelho');
    expect(vermelhas).toHaveLength(25);
    expect(vermelhas.filter((c) => c.numero === 0)).toHaveLength(1);
    expect(vermelhas.filter((c) => c.numero === 7)).toHaveLength(2);
    expect(vermelhas.filter((c) => c.tipo === 'pular')).toHaveLength(2);
    expect(vermelhas.filter((c) => c.tipo === 'inverter')).toHaveLength(2);
    expect(vermelhas.filter((c) => c.tipo === 'mais2')).toHaveLength(2);
    expect(b.filter((c) => c.tipo === 'coringa')).toHaveLength(4);
    expect(b.filter((c) => c.tipo === 'mais4')).toHaveLength(4);
  });

  it('dá 7 cartas para cada um e a mesa começa sempre com um número', () => {
    for (let s = 0; s < 40; s++) {
      let x = s + 1;
      const rnd = () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296);
      const e = novaPartida(rnd);
      expect(e.maos.jogador).toHaveLength(7);
      expect(e.maos.caio).toHaveLength(7);
      expect(topo(e).tipo).toBe('numero');
      expect(e.corAtual).toBe(topo(e).cor);
      expect(e.monte.length + e.descarte.length + 14).toBe(108);
      expect(e.vez).toBe('jogador');
    }
  });
});

describe('validade das jogadas', () => {
  const e = estado({ mesa: num('vermelho', 5) });
  it('mesma cor ou mesmo número', () => {
    expect(cartaServe(e, num('vermelho', 2))).toBe(true);
    expect(cartaServe(e, num('azul', 5))).toBe(true);
    expect(cartaServe(e, num('azul', 2))).toBe(false);
    expect(cartaServe(e, acao('vermelho', 'pular'))).toBe(true);
    expect(cartaServe(e, acao('azul', 'pular'))).toBe(false);
  });

  it('mesmo símbolo', () => {
    const p = estado({ mesa: acao('verde', 'pular') });
    expect(cartaServe(p, acao('azul', 'pular'))).toBe(true);
    expect(cartaServe(p, acao('azul', 'inverter'))).toBe(false);
    expect(cartaServe(p, num('azul', 5))).toBe(false);
  });

  it('coringa e +4 servem sempre', () => {
    expect(cartaServe(e, coringa())).toBe(true);
    expect(cartaServe(e, mais4())).toBe(true);
  });

  it('depois do coringa vale a cor escolhida', () => {
    const w = estado({ mesa: coringa(), corAtual: 'verde' });
    expect(cartaServe(w, num('verde', 3))).toBe(true);
    expect(cartaServe(w, num('vermelho', 3))).toBe(false);
  });

  it('só joga na sua vez e coringa precisa de cor', () => {
    const j = estado({ maos: { jogador: [coringa(), num('vermelho', 1)], caio: [num('vermelho', 2)] } });
    expect(jogar(j, 'caio', 'vermelho-2-1')).toBeNull();
    expect(jogar(j, 'jogador', 'coringa-1')).toBeNull();
    const depois = jogar(j, 'jogador', 'coringa-1', 'azul')!;
    expect(depois.corAtual).toBe('azul');
    expect(depois.vez).toBe('caio');
    expect(topo(depois).id).toBe('coringa-1');
  });

  it('carta que não combina não é jogada', () => {
    const j = estado({ maos: { jogador: [num('azul', 2), num('azul', 3)], caio: [num('azul', 1)] } });
    expect(jogar(j, 'jogador', 'azul-2-1')).toBeNull();
  });
});

describe('Inverter e Pular', () => {
  it('Pular: quem jogou joga de novo', () => {
    const e = estado({ maos: { jogador: [acao('vermelho', 'pular'), num('azul', 1)], caio: [num('azul', 2)] } });
    expect(jogar(e, 'jogador', 'vermelho-pular-1')!.vez).toBe('jogador');
  });

  it('com 2 jogadores, Inverter funciona como Pular', () => {
    const e = estado({ maos: { jogador: [num('azul', 1)], caio: [acao('vermelho', 'inverter'), num('azul', 2)] }, vez: 'caio' });
    expect(jogar(e, 'caio', 'vermelho-inverter-1')!.vez).toBe('caio');
  });
});

describe('acúmulo de +2 e +4', () => {
  it('+2 passa a vez e acumula', () => {
    const e = estado({ maos: { jogador: [acao('vermelho', 'mais2'), num('azul', 1)], caio: [acao('azul', 'mais2'), num('azul', 2)] } });
    const d = jogar(e, 'jogador', 'vermelho-mais2-1')!;
    expect(d.acumulado).toBe(2);
    expect(d.vez).toBe('caio');
  });

  it('+2 pode ser respondido com +2 ou +4, mas não com outra carta', () => {
    const e = estado({
      mesa: acao('vermelho', 'mais2'),
      acumulado: 2,
      tipoAcumulo: 'mais2',
      maos: { jogador: [acao('azul', 'mais2'), mais4(), num('vermelho', 3)], caio: [num('azul', 1)] },
    });
    expect(cartasJogaveis(e, 'jogador').map((c) => c.id)).toEqual(['azul-mais2-1', 'mais4-1']);
    const r = jogar(e, 'jogador', 'azul-mais2-1')!;
    expect(r.acumulado).toBe(4);
    expect(r.vez).toBe('caio');
    const r4 = jogar(e, 'jogador', 'mais4-1', 'verde')!;
    expect(r4.acumulado).toBe(6);
    expect(r4.tipoAcumulo).toBe('mais4');
  });

  it('+4 só pode ser respondido com +4', () => {
    const e = estado({
      mesa: mais4(),
      corAtual: 'azul',
      acumulado: 4,
      tipoAcumulo: 'mais4',
      maos: { jogador: [acao('azul', 'mais2'), mais4(2)], caio: [num('azul', 1)] },
    });
    expect(cartasJogaveis(e, 'jogador').map((c) => c.id)).toEqual(['mais4-2']);
  });

  it('quem não responde compra o total e perde a vez', () => {
    const e = estado({
      mesa: acao('vermelho', 'mais2'),
      acumulado: 6,
      tipoAcumulo: 'mais4',
      maos: { jogador: [num('azul', 8)], caio: [num('azul', 1)] },
    });
    expect(podeComprar(e, 'jogador')).toBe(true);
    const r = comprar(e, 'jogador')!;
    expect(r.cartas).toHaveLength(6);
    expect(r.pagouAcumulo).toBe(true);
    expect(r.estado.maos.jogador).toHaveLength(7);
    expect(r.estado.acumulado).toBe(0);
    expect(r.estado.tipoAcumulo).toBeNull();
    expect(r.estado.vez).toBe('caio');
  });
});

describe('compra', () => {
  it('só compra quando nenhuma carta serve', () => {
    const e = estado({ maos: { jogador: [num('vermelho', 1)], caio: [] } });
    expect(podeComprar(e, 'jogador')).toBe(false);
    expect(comprar(e, 'jogador')).toBeNull();
  });

  it('comprada que serve: decide entre jogar e passar', () => {
    const e = estado({ monte: [num('vermelho', 9)], maos: { jogador: [num('azul', 1)], caio: [num('azul', 2)] } });
    const r = comprar(e, 'jogador')!;
    expect(r.cartas.map((c) => c.id)).toEqual(['vermelho-9-1']);
    expect(r.estado.vez).toBe('jogador');
    expect(r.estado.comprada).toEqual({ lado: 'jogador', cartaId: 'vermelho-9-1' });
    // Só a carta comprada pode ser jogada.
    expect(cartasJogaveis(r.estado, 'jogador').map((c) => c.id)).toEqual(['vermelho-9-1']);
    expect(jogar(r.estado, 'jogador', 'vermelho-9-1')!.vez).toBe('caio');
    const p = passar(r.estado, 'jogador')!;
    expect(p.vez).toBe('caio');
    expect(p.comprada).toBeNull();
    expect(p.maos.jogador).toHaveLength(2);
  });

  it('comprada que não serve: passa a vez sozinho', () => {
    const e = estado({ monte: [num('azul', 9)], maos: { jogador: [num('azul', 1)], caio: [num('azul', 2)] } });
    const r = comprar(e, 'jogador')!;
    expect(r.estado.vez).toBe('caio');
    expect(r.estado.comprada).toBeNull();
    expect(r.estado.maos.jogador).toHaveLength(2);
  });

  it('não dá para passar sem ter comprado', () => {
    const e = estado({ maos: { jogador: [num('azul', 1)], caio: [] } });
    expect(passar(e, 'jogador')).toBeNull();
  });
});

describe('monte vazio', () => {
  it('reembaralha a pilha de descarte, menos a carta do topo', () => {
    const topoCarta = num('vermelho', 5, 2);
    const e = estado({
      monte: [],
      descarte: [num('azul', 1), num('verde', 2), num('amarelo', 3), topoCarta],
      corAtual: 'vermelho',
      acumulado: 2,
      tipoAcumulo: 'mais2',
      maos: { jogador: [num('azul', 8)], caio: [num('azul', 9)] },
    });
    const r = comprar(e, 'jogador', seq([0.3, 0.7, 0.1]))!;
    expect(r.cartas).toHaveLength(2);
    expect(r.estado.descarte).toEqual([topoCarta]);
    expect(r.estado.monte).toHaveLength(1);
    expect(r.estado.reembaralhos).toBe(1);
    const todas = [...r.cartas, ...r.estado.monte].map((c) => c.id).sort();
    expect(todas).toEqual(['amarelo-3-1', 'azul-1-1', 'verde-2-1']);
  });

  it('se não houver mais nada, compra o que der', () => {
    const e = estado({
      monte: [],
      descarte: [num('vermelho', 5)],
      acumulado: 4,
      tipoAcumulo: 'mais4',
      maos: { jogador: [num('azul', 8)], caio: [num('azul', 9)] },
    });
    const r = comprar(e, 'jogador')!;
    expect(r.cartas).toHaveLength(0);
    expect(r.estado.vez).toBe('caio');
  });
});

describe('UNO!', () => {
  const duas = estado({ maos: { jogador: [num('vermelho', 1), num('azul', 2)], caio: [num('azul', 3), num('azul', 4)] } });

  it('pode dizer UNO com 2 cartas e uma jogável', () => {
    expect(podeDizerUno(duas, 'jogador')).toBe(true);
    const semJogavel = estado({ maos: { jogador: [num('azul', 1), num('azul', 2)], caio: [] } });
    expect(podeDizerUno(semJogavel, 'jogador')).toBe(false);
    const tres = estado({ maos: { jogador: [num('vermelho', 1), num('azul', 2), num('azul', 3)], caio: [] } });
    expect(podeDizerUno(tres, 'jogador')).toBe(false);
  });

  it('dizendo antes, não leva multa', () => {
    const d = dizerUno(duas, 'jogador')!;
    const depois = jogar(d, 'jogador', 'vermelho-1-1')!;
    expect(depois.maos.jogador).toHaveLength(1);
    expect(esqueceuUno(depois, 'jogador')).toBe(false);
    expect(multarUno(depois, 'jogador')).toBeNull();
  });

  it('dá para dizer logo depois de jogar a penúltima', () => {
    const depois = jogar(duas, 'jogador', 'vermelho-1-1')!;
    expect(esqueceuUno(depois, 'jogador')).toBe(true);
    expect(podeDizerUno(depois, 'jogador')).toBe(true);
    expect(esqueceuUno(dizerUno(depois, 'jogador')!, 'jogador')).toBe(false);
  });

  it('esqueceu: compra 2 e a vez não muda', () => {
    const depois = jogar(duas, 'jogador', 'vermelho-1-1')!;
    const m = multarUno(depois, 'jogador')!;
    expect(m.cartas).toHaveLength(2);
    expect(m.estado.maos.jogador).toHaveLength(3);
    expect(m.estado.vez).toBe('caio');
  });

  it('o UNO dito some quando volta a comprar', () => {
    const e = estado({
      monte: [num('azul', 9)],
      unoDito: { jogador: true, caio: false },
      maos: { jogador: [num('azul', 1)], caio: [num('azul', 2)] },
    });
    const r = comprar(e, 'jogador')!;
    expect(r.estado.unoDito.jogador).toBe(false);
  });

  it('zerar a mão vence a partida', () => {
    const e = estado({ maos: { jogador: [num('vermelho', 1)], caio: [num('azul', 2)] }, unoDito: { jogador: true, caio: false } });
    const d = jogar(e, 'jogador', 'vermelho-1-1')!;
    expect(d.vencedor).toBe('jogador');
    expect(jogar(d, 'caio', 'azul-2-1')).toBeNull();
  });
});

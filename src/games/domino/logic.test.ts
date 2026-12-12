import { describe, expect, it } from 'vitest';
import {
  comprar,
  criarEstado,
  criarPeca,
  criarPecas,
  jogar,
  lancesLegais,
  novaPartida,
  passar,
  podeComprar,
  podePassar,
  pontas,
  quemComeca,
  somaMao,
  type Estado,
  type Peca,
} from './logic';

const P = (a: number, b: number): Peca => criarPeca(a, b);

/** Joga a primeira peça (a que dá o direito de começar). */
function comecar(e: Estado): Estado {
  const lance = lancesLegais(e, e.comeca.lado)[0];
  return jogar(e, e.comeca.lado, lance.pecaId, lance.ponta)!;
}

describe('peças e distribuição', () => {
  it('tem 28 peças diferentes', () => {
    const ids = new Set(criarPecas().map((p) => p.id));
    expect(ids.size).toBe(28);
  });

  it('dá 7 peças para cada um e 14 para o monte', () => {
    const e = novaPartida();
    expect(e.maos.jogador).toHaveLength(7);
    expect(e.maos.caio).toHaveLength(7);
    expect(e.monte).toHaveLength(14);
    const todas = new Set([...e.maos.jogador, ...e.maos.caio, ...e.monte].map((p) => p.id));
    expect(todas.size).toBe(28);
  });

  it('a soma da mão conta os pontos', () => {
    expect(somaMao([P(6, 6), P(0, 3), P(2, 4)])).toBe(21);
  });
});

describe('quem começa', () => {
  it('quem tem a maior carroça começa (6-6)', () => {
    const r = quemComeca({ jogador: [P(5, 5), P(1, 2)], caio: [P(6, 6), P(3, 4)] });
    expect(r).toEqual({ lado: 'caio', pecaId: '6-6' });
  });

  it('sem o 6-6, vale a próxima carroça (5-5, 4-4…)', () => {
    expect(quemComeca({ jogador: [P(2, 2), P(6, 5)], caio: [P(4, 4), P(1, 0)] })).toEqual({ lado: 'caio', pecaId: '4-4' });
    expect(quemComeca({ jogador: [P(5, 5), P(0, 1)], caio: [P(4, 4)] })).toEqual({ lado: 'jogador', pecaId: '5-5' });
  });

  it('sem nenhuma carroça, começa quem tem a peça de maior soma', () => {
    const r = quemComeca({ jogador: [P(6, 4), P(1, 2)], caio: [P(6, 5), P(0, 3)] });
    expect(r).toEqual({ lado: 'caio', pecaId: '5-6' });
  });

  it('a primeira jogada é obrigatoriamente essa peça', () => {
    const e = criarEstado({ jogador: [P(6, 6), P(1, 2)], caio: [P(3, 4)] }, []);
    expect(e.vez).toBe('jogador');
    expect(lancesLegais(e, 'jogador').map((l) => l.pecaId)).toEqual(['6-6']);
    expect(lancesLegais(e, 'caio')).toEqual([]);
    expect(jogar(e, 'jogador', '1-2', 'dir')).toBeNull();
    expect(jogar(e, 'caio', '3-4', 'dir')).toBeNull();
    const depois = jogar(e, 'jogador', '6-6', 'dir')!;
    expect(depois.mesa).toHaveLength(1);
    expect(depois.vez).toBe('caio');
  });
});

describe('encaixe nas pontas, com a orientação certa', () => {
  const base = () => comecar(criarEstado({ jogador: [P(6, 6), P(6, 2), P(3, 6), P(0, 1)], caio: [P(2, 5), P(6, 4), P(0, 0)] }, []));

  it('as duas pontas começam iguais ao número da carroça', () => {
    expect(pontas(base())).toEqual({ esq: 6, dir: 6 });
  });

  it('encaixa à direita: a face da esquerda é a que encosta', () => {
    const e = base();
    const r = jogar(e, 'caio', '4-6', 'dir')!;
    const colocada = r.mesa[r.mesa.length - 1];
    expect(colocada.esq).toBe(6);
    expect(colocada.dir).toBe(4);
    expect(pontas(r)).toEqual({ esq: 6, dir: 4 });
  });

  it('encaixa à esquerda: a face da direita é a que encosta', () => {
    const e = base();
    const r = jogar(e, 'caio', '4-6', 'esq')!;
    expect(r.mesa[0].dir).toBe(6);
    expect(r.mesa[0].esq).toBe(4);
    expect(pontas(r)).toEqual({ esq: 4, dir: 6 });
  });

  it('carroça nova fica com os dois lados iguais e a ponta não muda de número', () => {
    const e = jogar(base(), 'caio', '4-6', 'dir')!; // 6-6 · 6-4  → pontas 6 e 4
    const r = jogar({ ...e, maos: { ...e.maos, jogador: [...e.maos.jogador, P(4, 4)] } }, 'jogador', '4-4', 'dir')!;
    const c = r.mesa[r.mesa.length - 1];
    expect(c.esq).toBe(4);
    expect(c.dir).toBe(4);
    expect(pontas(r)).toEqual({ esq: 6, dir: 4 });
  });

  it('não encaixa onde o número não bate', () => {
    const e = base();
    expect(jogar(e, 'caio', '2-5', 'dir')).toBeNull();
    expect(jogar(e, 'caio', '2-5', 'esq')).toBeNull();
  });

  it('só joga quem está na vez', () => {
    const e = base();
    expect(jogar(e, 'jogador', '2-6', 'dir')).toBeNull();
  });

  it('uma peça que encaixa nas duas pontas oferece os dois lances', () => {
    const e = base();
    const lances = lancesLegais(e, 'caio').filter((l) => l.pecaId === '4-6');
    expect(lances.map((l) => l.ponta).sort()).toEqual(['dir', 'esq']);
  });

  it('a linha cresce nos dois lados e as pontas acompanham', () => {
    let e = base(); // 6-6
    e = jogar(e, 'caio', '4-6', 'dir')!; // pontas 6 | 4
    e = jogar(e, 'jogador', '2-6', 'esq')!; // pontas 2 | 4
    expect(pontas(e)).toEqual({ esq: 2, dir: 4 });
    expect(e.mesa.map((c) => c.peca.id)).toEqual(['2-6', '6-6', '4-6']);
    expect(e.mesa.map((c) => c.lado)).toEqual(['esq', 'centro', 'dir']);
    // Faces vizinhas sempre combinam.
    for (let i = 0; i < e.mesa.length - 1; i++) expect(e.mesa[i].dir).toBe(e.mesa[i + 1].esq);
  });
});

describe('comprar até conseguir jogar', () => {
  const semJogada = () => comecar(criarEstado({ jogador: [P(6, 6), P(0, 1)], caio: [P(1, 2), P(3, 4)] }, [P(2, 3), P(5, 6), P(0, 6)]));

  it('sem peça que encaixe, o Caio pode comprar (uma por vez)', () => {
    const e = semJogada(); // vez do Caio, pontas 6|6, mão sem 6
    expect(podeComprar(e, 'caio')).toBe(true);
    const r1 = comprar(e, 'caio')!;
    expect(r1.peca.id).toBe('2-3');
    expect(r1.estado.maos.caio).toHaveLength(3);
    expect(r1.estado.monte).toHaveLength(2);
    expect(r1.estado.vez).toBe('caio'); // continua na vez
    expect(r1.estado.compradasNaVez).toBe(1);
    // continua sem peça que encaixe → compra de novo
    expect(podeComprar(r1.estado, 'caio')).toBe(true);
    const r2 = comprar(r1.estado, 'caio')!;
    expect(r2.peca.id).toBe('5-6');
    // agora tem o 5-6 e não pode mais comprar
    expect(podeComprar(r2.estado, 'caio')).toBe(false);
    expect(comprar(r2.estado, 'caio')).toBeNull();
    expect(lancesLegais(r2.estado, 'caio').map((l) => l.pecaId)).toContain('5-6');
  });

  it('com peça que encaixa não pode comprar', () => {
    const e = comecar(criarEstado({ jogador: [P(6, 6), P(0, 1)], caio: [P(6, 2), P(3, 4)] }, [P(1, 1)]));
    expect(podeComprar(e, 'caio')).toBe(false);
    expect(comprar(e, 'caio')).toBeNull();
  });

  it('só compra na própria vez', () => {
    const e = semJogada();
    expect(podeComprar(e, 'jogador')).toBe(false);
  });

  it('jogar zera a contagem de compras da vez', () => {
    let e = semJogada();
    e = comprar(e, 'caio')!.estado;
    e = comprar(e, 'caio')!.estado;
    e = jogar(e, 'caio', '5-6', 'dir')!;
    expect(e.compradasNaVez).toBe(0);
    expect(e.vez).toBe('jogador');
  });

  it('guarda os números que o jogador mostrou não ter', () => {
    const e = comprar(semJogada(), 'caio')!.estado;
    expect(e.faltas.caio).toEqual([6]);
  });
});

describe('passar com o monte vazio', () => {
  it('sem peça e sem monte, passa a vez', () => {
    const e = comecar(criarEstado({ jogador: [P(6, 6), P(6, 1), P(0, 1)], caio: [P(1, 2), P(3, 4)] }, []));
    expect(podeComprar(e, 'caio')).toBe(false);
    expect(podePassar(e, 'caio')).toBe(true);
    const r = passar(e, 'caio')!;
    expect(r.vez).toBe('jogador');
    expect(r.vencedor).toBeNull();
  });

  it('não passa quando ainda dá para comprar ou jogar', () => {
    const comMonte = comecar(criarEstado({ jogador: [P(6, 6), P(6, 1)], caio: [P(1, 2)] }, [P(0, 0)]));
    expect(passar(comMonte, 'caio')).toBeNull();
    const comJogada = comecar(criarEstado({ jogador: [P(6, 6), P(6, 1)], caio: [P(6, 2)] }, []));
    expect(passar(comJogada, 'caio')).toBeNull();
  });
});

describe('fim de jogo', () => {
  it('quem zera a mão bate e vence', () => {
    const e = comecar(criarEstado({ jogador: [P(6, 6), P(6, 3)], caio: [P(6, 2), P(1, 4)] }, []));
    const caio = jogar(e, 'caio', '2-6', 'dir')!;
    const fim = jogar(caio, 'jogador', '3-6', 'esq')!;
    expect(fim.vencedor).toBe('jogador');
    expect(fim.motivo).toBe('bateu');
    expect(fim.somas).toEqual({ jogador: 0, caio: 5 });
  });

  it('o Caio também pode bater', () => {
    const e = comecar(criarEstado({ jogador: [P(5, 5), P(0, 1)], caio: [P(6, 6)] }, []));
    // Caio tem o 6-6 e é quem começa e já fica sem peças
    expect(e.vencedor).toBe('caio');
    expect(e.motivo).toBe('bateu');
  });

  it('ninguém bate na primeira jogada com 7 peças', () => {
    const e = comecar(novaPartida());
    expect(e.vencedor).toBeNull();
  });

  it('jogo trancado: vence quem tem menos pontos na mão', () => {
    // 6-6 na mesa; ninguém tem 6; monte vazio.
    const e = comecar(criarEstado({ jogador: [P(6, 6), P(0, 1), P(2, 2)], caio: [P(1, 3), P(0, 0), P(4, 5)] }, []));
    expect(e.vencedor).toBe('jogador'); // 1 + 4 = 5  contra  4 + 0 + 9 = 13
    expect(e.motivo).toBe('trancado');
    expect(e.somas).toEqual({ jogador: 5, caio: 13 });
  });

  it('jogo trancado: o Caio vence com menos pontos', () => {
    const e = comecar(criarEstado({ jogador: [P(6, 6), P(4, 5), P(3, 3)], caio: [P(0, 1), P(0, 0)] }, []));
    expect(e.vencedor).toBe('caio');
    expect(e.motivo).toBe('trancado');
    expect(e.somas).toEqual({ jogador: 15, caio: 1 });
  });

  it('trancado por empate de pontos', () => {
    const e = comecar(criarEstado({ jogador: [P(6, 6), P(1, 2)], caio: [P(0, 3), P(0, 0)] }, []));
    expect(e.vencedor).toBe('empate');
    expect(e.motivo).toBe('trancado');
    expect(e.somas).toEqual({ jogador: 3, caio: 3 });
  });

  it('só tranca quando o monte acabou', () => {
    const e = comecar(criarEstado({ jogador: [P(6, 6), P(1, 2)], caio: [P(0, 3), P(1, 1)] }, [P(2, 2)]));
    expect(e.vencedor).toBeNull();
  });

  it('trancado depois de comprar a última peça do monte', () => {
    let e = comecar(criarEstado({ jogador: [P(6, 6), P(1, 2)], caio: [P(0, 3), P(1, 1)] }, [P(2, 2)]));
    e = comprar(e, 'caio')!.estado;
    expect(e.vencedor).not.toBeNull();
    expect(e.motivo).toBe('trancado');
    expect(e.somas).toEqual({ jogador: 3, caio: 3 + 2 + 4 });
    expect(e.vencedor).toBe('jogador');
  });

  it('depois do fim ninguém joga, compra ou passa', () => {
    const e = comecar(criarEstado({ jogador: [P(6, 6), P(0, 1)], caio: [P(2, 3)] }, []));
    expect(e.vencedor).not.toBeNull();
    expect(lancesLegais(e, 'jogador')).toEqual([]);
    expect(passar(e, 'caio')).toBeNull();
    expect(comprar(e, 'caio')).toBeNull();
  });
});

describe('partida inteira ao acaso', () => {
  it('sempre termina, com a mesa coerente e 28 peças no total', () => {
    for (let i = 0; i < 200; i++) {
      let e = novaPartida();
      let passos = 0;
      while (!e.vencedor && passos++ < 200) {
        const lado = e.vez;
        const lances = lancesLegais(e, lado);
        if (lances.length) {
          const l = lances[Math.floor(Math.random() * lances.length)];
          e = jogar(e, lado, l.pecaId, l.ponta)!;
        } else if (podeComprar(e, lado)) e = comprar(e, lado)!.estado;
        else e = passar(e, lado)!;
        expect(e).not.toBeNull();
      }
      expect(e.vencedor).not.toBeNull();
      expect(e.maos.jogador.length + e.maos.caio.length + e.monte.length + e.mesa.length).toBe(28);
      for (let k = 0; k < e.mesa.length - 1; k++) expect(e.mesa[k].dir).toBe(e.mesa[k + 1].esq);
    }
  });
});

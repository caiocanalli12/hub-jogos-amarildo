import { describe, expect, it } from 'vitest';
import { reducerUndo, type PilhaUndo } from '../../hooks/useUndo';
import {
  LIMITE_EMPATE,
  casa,
  ehEscura,
  haCapturaObrigatoria,
  jogar,
  lancesLegais,
  novaPartida,
  quadrosDoLance,
  tabuleiroInicial,
  tabuleiroVazio,
  type Estado,
  type Lado,
  type Lance,
  type Tabuleiro,
} from './logic';

let n = 0;
function por(t: Tabuleiro, l: number, c: number, lado: Lado, dama = false) {
  expect(ehEscura(casa(l, c))).toBe(true); // só casas escuras
  t[casa(l, c)] = { id: `t${++n}`, lado, dama };
  return t;
}

const destinos = (ls: Lance[]) => ls.map((l) => l.caminho.join('>')).sort();
const sq = (l: number, c: number) => casa(l, c);

function estado(t: Tabuleiro, vez: Lado = 'jogador', extra: Partial<Estado> = {}): Estado {
  return { tabuleiro: t, vez, semProgresso: 0, capturadas: { jogador: [], caio: [] }, ultimoLance: null, vencedor: null, ...extra };
}

describe('tabuleiro inicial', () => {
  it('orientação italiana: canto inferior direito escuro; 12 peças de cada lado nas escuras', () => {
    expect(ehEscura(casa(7, 7))).toBe(true);
    expect(ehEscura(casa(7, 0))).toBe(false);
    const t = tabuleiroInicial();
    const j = t.filter((p) => p?.lado === 'jogador');
    const c = t.filter((p) => p?.lado === 'caio');
    expect(j).toHaveLength(12);
    expect(c).toHaveLength(12);
    t.forEach((p, i) => p && expect(ehEscura(i)).toBe(true));
  });

  it('as claras (Amarildo) começam, com 7 lances possíveis', () => {
    const e = novaPartida();
    expect(e.vez).toBe('jogador');
    expect(lancesLegais(e.tabuleiro, 'jogador')).toHaveLength(7);
  });
});

describe('movimentos', () => {
  it('peça comum anda 1 casa na diagonal, só para frente', () => {
    const t = por(tabuleiroVazio(), 4, 2, 'jogador');
    expect(destinos(lancesLegais(t, 'jogador'))).toEqual([String(sq(3, 1)), String(sq(3, 3))].sort());
    const tc = por(tabuleiroVazio(), 3, 3, 'caio');
    expect(destinos(lancesLegais(tc, 'caio'))).toEqual([String(sq(4, 2)), String(sq(4, 4))].sort());
  });

  it('dama anda 1 casa em qualquer diagonal (não é voadora)', () => {
    const t = por(tabuleiroVazio(), 4, 2, 'jogador', true);
    expect(destinos(lancesLegais(t, 'jogador'))).toEqual([sq(3, 1), sq(3, 3), sq(5, 1), sq(5, 3)].map(String).sort());
  });

  it('não anda para casa ocupada nem para fora', () => {
    const t = por(por(tabuleiroVazio(), 7, 7, 'jogador'), 6, 6, 'jogador');
    expect(destinos(lancesLegais(t, 'jogador'))).toEqual([String(sq(5, 5)), String(sq(5, 7))].sort());
  });
});

describe('capturas', () => {
  it('peça comum captura só para frente', () => {
    const t = por(por(tabuleiroVazio(), 4, 2, 'jogador'), 5, 3, 'caio'); // inimiga atrás
    expect(lancesLegais(t, 'jogador').every((l) => l.capturadas.length === 0)).toBe(true);
    por(t, 3, 3, 'caio'); // inimiga na frente
    const ls = lancesLegais(t, 'jogador');
    expect(ls).toHaveLength(1);
    expect(ls[0].caminho).toEqual([sq(2, 4)]);
    expect(ls[0].capturadas).toEqual([sq(3, 3)]);
  });

  it('peça comum NÃO pode capturar dama', () => {
    const t = por(por(tabuleiroVazio(), 4, 2, 'jogador'), 3, 3, 'caio', true);
    expect(haCapturaObrigatoria(t, 'jogador')).toBe(false);
  });

  it('dama captura para frente e para trás', () => {
    const t = por(por(tabuleiroVazio(), 4, 2, 'jogador', true), 5, 3, 'caio');
    const ls = lancesLegais(t, 'jogador');
    expect(ls).toHaveLength(1);
    expect(ls[0].caminho).toEqual([sq(6, 4)]);
  });

  it('captura é obrigatória', () => {
    const t = por(por(por(tabuleiroVazio(), 4, 2, 'jogador'), 3, 3, 'caio'), 6, 6, 'jogador');
    const ls = lancesLegais(t, 'jogador');
    expect(ls.every((l) => l.capturadas.length > 0)).toBe(true);
    expect(jogar(estado(t), { de: sq(6, 6), caminho: [sq(5, 5)] } as Lance)).toBeNull();
  });

  it('captura múltipla no mesmo lance', () => {
    const t = por(por(por(tabuleiroVazio(), 6, 0, 'jogador'), 5, 1, 'caio'), 3, 3, 'caio');
    const ls = lancesLegais(t, 'jogador');
    expect(ls).toHaveLength(1);
    expect(ls[0].caminho).toEqual([sq(4, 2), sq(2, 4)]);
    expect(ls[0].capturadas).toEqual([sq(5, 1), sq(3, 3)]);
    const q = quadrosDoLance(t, ls[0]);
    expect(q).toHaveLength(2);
    expect(q[0][sq(5, 1)]).toBeNull();
    expect(q[0][sq(3, 3)]).not.toBeNull(); // segunda ainda não foi capturada
    expect(q[1][sq(2, 4)]?.lado).toBe('jogador');
  });

  it('não captura a mesma peça duas vezes (dama em volta)', () => {
    const t = por(por(tabuleiroVazio(), 4, 2, 'jogador', true), 3, 3, 'caio');
    const ls = lancesLegais(t, 'jogador');
    expect(ls).toHaveLength(1);
    expect(ls[0].capturadas).toEqual([sq(3, 3)]);
  });
});

describe('prioridade das capturas', () => {
  it('1) a que captura mais peças', () => {
    const t = tabuleiroVazio();
    por(t, 6, 0, 'jogador'); // pode capturar 2 em sequência
    por(t, 5, 1, 'caio');
    por(t, 3, 3, 'caio');
    por(t, 6, 4, 'jogador'); // pode capturar só 1
    por(t, 5, 5, 'caio');
    const ls = lancesLegais(t, 'jogador');
    expect(ls).toHaveLength(1);
    expect(ls[0].de).toBe(sq(6, 0));
    expect(ls[0].capturadas).toHaveLength(2);
  });

  it('2) empatou: capturar com a dama', () => {
    const t = tabuleiroVazio();
    por(t, 6, 0, 'jogador'); // peça comum captura 1
    por(t, 5, 1, 'caio');
    por(t, 6, 6, 'jogador', true); // dama captura 1
    por(t, 5, 5, 'caio');
    const ls = lancesLegais(t, 'jogador');
    expect(ls.length).toBeGreaterThan(0);
    expect(ls.every((l) => l.de === sq(6, 6) && l.comDama)).toBe(true);
  });

  it('3) empatou: a que captura mais damas', () => {
    const t = tabuleiroVazio();
    por(t, 4, 4, 'jogador', true);
    por(t, 3, 3, 'caio', true); // dama inimiga
    por(t, 3, 5, 'caio'); // peça comum inimiga
    const ls = lancesLegais(t, 'jogador');
    expect(ls).toHaveLength(1);
    expect(ls[0].capturadas).toEqual([sq(3, 3)]);
  });

  it('4) empatou: a que encontra a dama mais cedo', () => {
    const t = tabuleiroVazio();
    // Dama em (6,2). Caminho A: dama primeiro, depois peça. Caminho B: peça primeiro, depois dama.
    por(t, 6, 2, 'jogador', true);
    por(t, 5, 1, 'caio', true); // A1: dama → pousa em (4,0)
    por(t, 3, 1, 'caio'); // A2: peça → pousa em (2,2)
    por(t, 5, 3, 'caio'); // B1: peça → pousa em (4,4)
    por(t, 3, 5, 'caio', true); // B2: dama → pousa em (2,6)
    const ls = lancesLegais(t, 'jogador');
    expect(ls).toHaveLength(1);
    expect(ls[0].capturadas).toEqual([sq(5, 1), sq(3, 1)]);
    expect(ls[0].ordemDasDamas).toEqual([0]);
  });
});

describe('promoção', () => {
  it('peça que chega à última fileira vira dama', () => {
    const t = por(tabuleiroVazio(), 1, 1, 'jogador');
    por(t, 7, 7, 'caio');
    const e = jogar(estado(t), lancesLegais(t, 'jogador')[0])!;
    expect(e.tabuleiro[sq(0, 0)] ?? e.tabuleiro[sq(0, 2)]).toMatchObject({ dama: true });
  });

  it('a promoção encerra o lance, mesmo podendo continuar a capturar como dama', () => {
    const t = tabuleiroVazio();
    por(t, 2, 2, 'jogador');
    por(t, 1, 3, 'caio'); // captura e chega em (0,4)
    por(t, 1, 5, 'caio'); // como dama poderia capturar esta depois — mas o lance termina
    por(t, 7, 7, 'caio');
    const ls = lancesLegais(t, 'jogador');
    expect(ls).toHaveLength(1);
    expect(ls[0].caminho).toEqual([sq(0, 4)]);
    expect(ls[0].promove).toBe(true);
    const e = jogar(estado(t), ls[0])!;
    expect(e.tabuleiro[sq(0, 4)]?.dama).toBe(true);
    expect(e.tabuleiro[sq(1, 5)]).not.toBeNull();
    expect(e.vez).toBe('caio');
  });
});

describe('fim de jogo', () => {
  it('perde quem fica sem peças', () => {
    const t = por(por(tabuleiroVazio(), 4, 2, 'jogador'), 3, 3, 'caio');
    const e = jogar(estado(t), lancesLegais(t, 'jogador')[0])!;
    expect(e.vencedor).toBe('jogador');
    expect(e.capturadas.jogador).toHaveLength(1);
  });

  it('perde quem fica sem lances', () => {
    const t = tabuleiroVazio();
    por(t, 0, 0, 'caio'); // canto: só poderia ir para (1,1)
    por(t, 1, 1, 'jogador', true); // bloqueia (dama: a peça do Caio não pode capturá-la)
    por(t, 3, 3, 'jogador');
    const e = jogar(
      estado(t),
      lancesLegais(t, 'jogador').find((l) => l.de === sq(3, 3))!,
    )!;
    expect(e.vencedor).toBe('jogador');
  });

  it('empate: 40 lances sem captura e sem mover peça comum', () => {
    const t = por(por(tabuleiroVazio(), 7, 7, 'jogador', true), 0, 0, 'caio', true);
    let e = estado(t, 'jogador', { semProgresso: LIMITE_EMPATE - 2 });
    e = jogar(e, lancesLegais(e.tabuleiro, 'jogador')[0])!;
    expect(e.vencedor).toBeNull();
    e = jogar(e, lancesLegais(e.tabuleiro, 'caio')[0])!;
    expect(e.semProgresso).toBe(LIMITE_EMPATE);
    expect(e.vencedor).toBe('empate');
  });

  it('mover peça comum zera a contagem do empate', () => {
    const t = por(por(tabuleiroVazio(), 6, 6, 'jogador'), 0, 0, 'caio', true);
    const e = jogar(estado(t, 'jogador', { semProgresso: 30 }), lancesLegais(t, 'jogador')[0])!;
    expect(e.semProgresso).toBe(0);
  });
});

describe('desfazer', () => {
  it('desfaz o lance do Amarildo e a resposta do Caio juntos', () => {
    const inicio = novaPartida();
    let pilha: PilhaUndo<Estado> = { passado: [], presente: inicio };
    // Lance do Amarildo cria um ponto de desfazer…
    const meu = jogar(inicio, lancesLegais(inicio.tabuleiro, 'jogador')[0])!;
    pilha = reducerUndo(pilha, { tipo: 'push', estado: meu });
    // …a resposta do Caio só substitui o presente.
    const caio = jogar(meu, lancesLegais(meu.tabuleiro, 'caio')[0])!;
    pilha = reducerUndo(pilha, { tipo: 'substituir', estado: caio });
    pilha = reducerUndo(pilha, { tipo: 'undo' });
    expect(pilha.presente).toBe(inicio);
    expect(pilha.presente.vez).toBe('jogador');
  });
});

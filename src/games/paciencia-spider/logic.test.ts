import { describe, expect, it } from 'vitest';
import {
  NUM_COLUNAS,
  REI,
  criarAleatorio,
  deslocamentosDaColuna,
  destinosValidos,
  distribuir,
  localizar,
  melhorDestino,
  mover,
  novaPartida,
  podeDistribuir,
  retirarCompletas,
  sequenciaMovel,
  venceu,
  type Carta,
  type EstadoSpider,
} from './logic';
import { reducerUndo, type PilhaUndo } from '../../hooks/useUndo';

let proximoId = 1000;
/** Carta aberta (número) ou fechada ("f5"). */
function c(v: number | string): Carta {
  if (typeof v === 'number') return { id: proximoId++, valor: v, aberta: true };
  return { id: proximoId++, valor: Number(v.slice(1)), aberta: false };
}
function estado(colunas: (number | string)[][], extra: Partial<EstadoSpider> = {}): EstadoSpider {
  const cols = Array.from({ length: NUM_COLUNAS }, (_, i) => (colunas[i] ?? []).map(c));
  return { colunas: cols, estoque: [], completas: [], ...extra };
}
const lote = (valor = 1) => Array.from({ length: 10 }, () => ({ ...c(valor), aberta: false }));
const valores = (col: readonly Carta[]) => col.map((x) => (x.aberta ? x.valor : `f${x.valor}`));
const KA = [13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

describe('distribuição inicial', () => {
  const s = novaPartida(criarAleatorio(42));

  it('tem 104 cartas: 8 baralhos de copas de A a K', () => {
    const todas = [...s.colunas.flat(), ...s.estoque.flat()];
    expect(todas).toHaveLength(104);
    expect(new Set(todas.map((x) => x.id)).size).toBe(104);
    for (let v = 1; v <= REI; v++) expect(todas.filter((x) => x.valor === v)).toHaveLength(8);
  });

  it('4 colunas com 6 cartas e 6 com 5; só a última aberta', () => {
    expect(s.colunas.map((col) => col.length)).toEqual([6, 6, 6, 6, 5, 5, 5, 5, 5, 5]);
    for (const col of s.colunas) {
      expect(col[col.length - 1].aberta).toBe(true);
      expect(col.slice(0, -1).every((x) => !x.aberta)).toBe(true);
    }
  });

  it('o estoque tem 5 distribuições de 10 cartas fechadas', () => {
    expect(s.estoque).toHaveLength(5);
    expect(s.estoque.every((l) => l.length === 10 && l.every((x) => !x.aberta))).toBe(true);
    expect(s.completas).toEqual([]);
  });

  it('cada semente dá uma partida diferente e repetível', () => {
    expect(novaPartida(criarAleatorio(42))).toEqual(s);
    expect(novaPartida(criarAleatorio(7))).not.toEqual(s);
  });
});

describe('movimentos e sequências', () => {
  it('reconhece sequências decrescentes contínuas e abertas', () => {
    const col = estado([['f3', 9, 8, 7]]).colunas[0];
    expect(sequenciaMovel(col, 1)).toBe(true); // 9-8-7
    expect(sequenciaMovel(col, 3)).toBe(true); // 7
    expect(sequenciaMovel(col, 0)).toBe(false); // fechada
    const quebrada = estado([[9, 7, 6]]).colunas[0];
    expect(sequenciaMovel(quebrada, 0)).toBe(false);
    expect(sequenciaMovel(quebrada, 1)).toBe(true);
  });

  it('uma carta vai sobre outra exatamente 1 valor acima', () => {
    const s = estado([[7], [8], [9], [5]]);
    expect(destinosValidos(s, 0, 0)).toEqual([1, 4, 5, 6, 7, 8, 9]); // o 8 e as colunas vazias
    const r = mover(s, 0, 0, 1)!;
    expect(valores(r.final.colunas[1])).toEqual([8, 7]);
    expect(mover(s, 0, 0, 2)).toBeNull(); // 7 sobre 9: não
    expect(mover(s, 0, 0, 3)).toBeNull(); // 7 sobre 5: não
  });

  it('uma sequência move junta, e qualquer sequência vai para coluna vazia', () => {
    const s = estado([['f2', 9, 8, 7], [10], [4, 6], [1], [2], [3], [5], [11], [12], []]);
    expect(destinosValidos(s, 0, 1)).toEqual([1, 9]);
    const r = mover(s, 0, 1, 9)!;
    expect(valores(r.final.colunas[9])).toEqual([9, 8, 7]);
    // não dá para pegar do meio de algo que não é sequência
    expect(destinosValidos(s, 2, 0)).toEqual([]);
  });

  it('a carta fechada exposta vira sozinha', () => {
    const s = estado([['f4', 'f2', 7], [8]]);
    const r = mover(s, 0, 2, 1)!;
    expect(valores(r.final.colunas[0])).toEqual(['f4', 2]);
  });

  it('duplo clique: prefere continuar sequência, depois coluna vazia', () => {
    const s = estado([['f1', 6], [3], [7], []]);
    expect(melhorDestino(s, 0, 1)).toBe(2);
    const semSeq = estado([['f1', 6], [3], [9], []]);
    expect(melhorDestino(semSeq, 0, 1)).toBe(3);
    const nada = estado([['f1', 6], [3], [9], [2], [2], [2], [2], [2], [2], [2]]);
    expect(melhorDestino(nada, 0, 1)).toBeNull();
    // levar a coluna inteira para outra vazia não adianta
    expect(melhorDestino(estado([[6]]), 0, 0)).toBeNull();
  });
});

describe('retirada de K→A', () => {
  it('retira a sequência completa e vira a carta exposta', () => {
    const s = estado([['f5', ...KA.slice(0, 12)], [1]]);
    const r = mover(s, 1, 0, 0)!;
    expect(valores(r.intermediario.colunas[0])).toHaveLength(14); // antes da retirada
    expect(valores(r.final.colunas[0])).toEqual([5]);
    expect(r.final.completas).toHaveLength(1);
    expect(r.final.completas[0].map((x) => x.valor)).toEqual(KA);
  });

  it('não retira se a sequência tiver carta fechada ou faltar carta', () => {
    const fechada = estado([['f13', ...KA.slice(1)]]);
    expect(retirarCompletas(fechada)).toBe(fechada);
    const curta = estado([KA.slice(1)]);
    expect(retirarCompletas(curta)).toBe(curta);
  });
});

describe('estoque', () => {
  it('distribui uma carta aberta para cada coluna', () => {
    const s = novaPartida(criarAleatorio(3));
    const r = distribuir(s)!;
    expect(r.final.estoque).toHaveLength(4);
    r.final.colunas.forEach((col, i) => {
      expect(col).toHaveLength(s.colunas[i].length + 1);
      expect(col[col.length - 1].aberta).toBe(true);
    });
  });

  it('não distribui com coluna vazia nem sem estoque', () => {
    const vazia = estado([[1], [2], [3], [4], [5], [6], [7], [8], [9]], { estoque: [lote()] });
    expect(podeDistribuir(vazia)).toBe('coluna-vazia');
    expect(distribuir(vazia)).toBeNull();
    const semEstoque = estado(Array.from({ length: 10 }, () => [1]));
    expect(podeDistribuir(semEstoque)).toBe('sem-estoque');
    expect(distribuir(semEstoque)).toBeNull();
  });

  it('a distribuição também pode completar uma sequência', () => {
    const s = estado([KA.slice(0, 12), [5], [5], [5], [5], [5], [5], [5], [5], [5]], { estoque: [lote(1)] });
    const r = distribuir(s)!;
    expect(r.final.completas).toHaveLength(1);
    expect(r.final.colunas[0]).toHaveLength(0);
  });
});

describe('desfazer e vitória', () => {
  it('desfazer volta movimentos, distribuições e retiradas', () => {
    const s0 = estado([KA.slice(0, 12), [1], [5], [5], [5], [5], [5], [5], [5], [5]], { estoque: [lote(2)] });
    let pilha: PilhaUndo<EstadoSpider> = { passado: [], presente: s0 };
    const r1 = mover(pilha.presente, 1, 0, 0)!; // completa K→A
    pilha = reducerUndo(pilha, { tipo: 'push', estado: r1.final });
    expect(pilha.presente.completas).toHaveLength(1);
    const r2 = distribuir({ ...pilha.presente, colunas: pilha.presente.colunas.map((col) => (col.length ? col : [c(9)])) })!;
    pilha = reducerUndo(pilha, { tipo: 'push', estado: r2.final });
    expect(pilha.presente.estoque).toHaveLength(0);

    pilha = reducerUndo(pilha, { tipo: 'undo' });
    expect(pilha.presente.estoque).toHaveLength(1);
    pilha = reducerUndo(pilha, { tipo: 'undo' });
    expect(pilha.presente).toBe(s0);
    expect(pilha.presente.completas).toHaveLength(0);
  });

  it('vence com 8 sequências completas', () => {
    const sete = Array.from({ length: 7 }, () => KA.map(c));
    const s = estado([KA.slice(0, 12), [1]], { completas: sete });
    expect(venceu(s)).toBe(false);
    const r = mover(s, 1, 0, 0)!;
    expect(venceu(r.final)).toBe(true);
  });

  it('localiza cartas pelo id', () => {
    const s = estado([[5, 4], [9]]);
    expect(localizar(s, s.colunas[1][0].id)).toEqual({ col: 1, idx: 0 });
    expect(localizar(s, -1)).toBeNull();
  });
});

describe('layout das colunas', () => {
  it('cartas fechadas ficam mais juntas que as abertas', () => {
    const col = estado([['f1', 'f1', 5, 4, 3]]).colunas[0];
    const d = deslocamentosDaColuna(col, 100, 2000);
    expect(d[1] - d[0]).toBeLessThan(d[3] - d[2]);
  });

  it('a coluna se comprime para nunca passar da altura disponível', () => {
    const longa = estado([['f1', 'f1', 'f1', 'f1', 'f1', ...KA]]).colunas[0];
    const d = deslocamentosDaColuna(longa, 150, 450);
    expect(d[d.length - 1] + 150).toBeLessThanOrEqual(450.5);
    const curta = deslocamentosDaColuna(estado([[5, 4]]).colunas[0], 150, 450);
    expect(curta[1]).toBeCloseTo(150 * 0.27, 1); // sem compressão
  });

  it('aperta primeiro as cartas para baixo, mantendo as abertas legíveis', () => {
    const col = estado([['f1', 'f1', 'f1', 'f1', 'f1', 9, 8, 7, 6, 5, 4]]).colunas[0];
    const d = deslocamentosDaColuna(col, 150, 150 + 5 * 10 + 5 * 40);
    expect(d[1] - d[0]).toBeLessThan(150 * 0.12); // fechadas apertadas
    expect(d[7] - d[6]).toBeCloseTo(150 * 0.27, 1); // abertas no tamanho normal
    expect(d[d.length - 1] + 150).toBeLessThanOrEqual(150 + 5 * 10 + 5 * 40 + 0.5);
  });
});

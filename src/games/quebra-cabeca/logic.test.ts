import { describe, expect, it } from 'vitest';
import {
  COLUNAS,
  ESTADO_INICIAL,
  LINHAS,
  TOTAL,
  caminhoDaPeca,
  calcularLayout,
  colunaDaPeca,
  completo,
  desencaixarUltima,
  eixosDaPeca,
  encaixar,
  estaEncaixada,
  gerarEncaixes,
  ladosDaPeca,
  linhaDaPeca,
  pertoDoLugar,
  pontosDoLado,
  posicaoNaBandeja,
  posicaoNoTabuleiro,
  sortearBandeja,
} from './logic';

function semente(s: number) {
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('encaixes', () => {
  it('o tabuleiro tem 20 peças em 5 colunas × 4 linhas', () => {
    expect(TOTAL).toBe(20);
    expect(COLUNAS).toBe(5);
    expect(LINHAS).toBe(4);
    expect(linhaDaPeca(7)).toBe(1);
    expect(colunaDaPeca(7)).toBe(2);
  });

  it('o contorno do tabuleiro é reto', () => {
    for (let s = 1; s <= 10; s++) {
      const e = gerarEncaixes(semente(s));
      for (let i = 0; i < TOTAL; i++) {
        const l = ladosDaPeca(e, linhaDaPeca(i), colunaDaPeca(i));
        if (linhaDaPeca(i) === 0) expect(l.topo).toBe(0);
        if (linhaDaPeca(i) === LINHAS - 1) expect(l.baixo).toBe(0);
        if (colunaDaPeca(i) === 0) expect(l.esquerda).toBe(0);
        if (colunaDaPeca(i) === COLUNAS - 1) expect(l.direita).toBe(0);
      }
    }
  });

  it('vizinhas são complementares: onde uma tem dente a outra tem reentrância', () => {
    for (let s = 1; s <= 20; s++) {
      const e = gerarEncaixes(semente(s * 31));
      for (let l = 0; l < LINHAS; l++)
        for (let c = 0; c < COLUNAS; c++) {
          const lados = ladosDaPeca(e, l, c);
          if (c < COLUNAS - 1) {
            expect(lados.direita).not.toBe(0);
            expect(lados.direita + ladosDaPeca(e, l, c + 1).esquerda).toBe(0);
          }
          if (l < LINHAS - 1) {
            expect(lados.baixo).not.toBe(0);
            expect(lados.baixo + ladosDaPeca(e, l + 1, c).topo).toBe(0);
          }
        }
    }
  });

  it('o desenho do lado compartilhado é idêntico nas duas peças (sem folga nem sobreposição)', () => {
    const w = 120;
    const h = 100;
    const k = 25;
    for (let s = 1; s <= 10; s++) {
      const e = gerarEncaixes(semente(s * 7));
      for (let l = 0; l < LINHAS; l++)
        for (let c = 0; c < COLUNAS; c++) {
          const a = ladosDaPeca(e, l, c);
          const eixosA = eixosDaPeca(c * w, l * h, w, h);
          if (c < COLUNAS - 1) {
            const b = ladosDaPeca(e, l, c + 1);
            const eixosB = eixosDaPeca((c + 1) * w, l * h, w, h);
            const pa = pontosDoLado(eixosA[1], k, a.direita).slice(0, -1).map(String).sort();
            const pb = pontosDoLado(eixosB[3], k, b.esquerda).slice(0, -1).map(String).sort();
            expect(pa).toEqual(pb);
          }
          if (l < LINHAS - 1) {
            const b = ladosDaPeca(e, l + 1, c);
            const eixosB = eixosDaPeca(c * w, (l + 1) * h, w, h);
            const pa = pontosDoLado(eixosA[2], k, a.baixo).slice(0, -1).map(String).sort();
            const pb = pontosDoLado(eixosB[0], k, b.topo).slice(0, -1).map(String).sort();
            expect(pa).toEqual(pb);
          }
        }
    }
  });

  it('o caminho SVG é fechado, e peças de canto/borda têm lados retos', () => {
    const e = gerarEncaixes(semente(5));
    const canto = caminhoDaPeca(e, 0, 120, 100, 25);
    expect(canto.startsWith('M 0 0')).toBe(true);
    expect(canto.endsWith('Z')).toBe(true);
    const meio = caminhoDaPeca(e, 6, 120, 100, 25);
    expect((meio.match(/C/g) ?? []).length).toBe(16); // 4 lados × 4 curvas
    expect((canto.match(/C/g) ?? []).length).toBe(8); // só direita e baixo têm encaixe
    expect(canto).not.toMatch(/NaN/);
  });

  it('os dentes cabem na folga reservada ao redor da peça', () => {
    const e = gerarEncaixes(semente(9));
    const w = 120;
    const h = 100;
    const k = 25;
    const nums = caminhoDaPeca(e, 12, w, h, k).match(/-?\d+(\.\d+)?/g)!.map(Number);
    const xs = nums.filter((_, i) => i % 2 === 0);
    const ys = nums.filter((_, i) => i % 2 === 1);
    const x0 = colunaDaPeca(12) * w;
    const y0 = linhaDaPeca(12) * h;
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(x0 - k);
    expect(Math.max(...xs)).toBeLessThanOrEqual(x0 + w + k);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(y0 - k);
    expect(Math.max(...ys)).toBeLessThanOrEqual(y0 + h + k);
  });
});

describe('layout', () => {
  it('mantém o tabuleiro em 3:2 e cabe nas telas alvo', () => {
    for (const [cw, ch] of [[1250, 560], [1250, 540], [1700, 900], [1800, 920], [1100, 500]]) {
      const l = calcularLayout(cw, ch);
      expect(l.tabuleiroW / l.tabuleiroH).toBeCloseTo(1.5, 5);
      expect(l.larguraTotal).toBeLessThanOrEqual(cw);
      expect(l.alturaTotal).toBeLessThanOrEqual(ch);
    }
  });

  it('as peças das bandejas ficam fora do tabuleiro e dentro do espaço previsto', () => {
    const l = calcularLayout(1250, 560);
    const embaralhado = sortearBandeja(semente(3));
    expect(new Set(embaralhado).size).toBe(TOTAL);
    for (let casa = 0; casa < TOTAL; casa++) {
      const p = posicaoNaBandeja(l, casa);
      const fora = p.x + l.caixaW <= 0 || p.x >= l.tabuleiroW;
      expect(fora).toBe(true);
      expect(p.x).toBeGreaterThanOrEqual(-(l.vao + l.tabW + 2 * l.tremor));
      expect(p.x + l.caixaW).toBeLessThanOrEqual(l.tabuleiroW + l.vao + l.tabW + 2 * l.tremor);
    }
  });

  it('a caixa da peça no tabuleiro fica centrada na casa certa', () => {
    const l = calcularLayout(1250, 560);
    const p = posicaoNoTabuleiro(l, 7);
    expect(p.x + l.caixaW / 2).toBeCloseTo(2 * l.w + l.w / 2, 5);
    expect(p.y + l.caixaH / 2).toBeCloseTo(1 * l.h + l.h / 2, 5);
  });
});

describe('estado: encaixar e desfazer', () => {
  it('encaixa peças, ignora repetidas e completa com as 20', () => {
    let s = ESTADO_INICIAL;
    s = encaixar(s, 3);
    s = encaixar(s, 3);
    expect(s.encaixadas).toEqual([3]);
    expect(estaEncaixada(s, 3)).toBe(true);
    expect(estaEncaixada(s, 4)).toBe(false);
    for (let i = 0; i < TOTAL; i++) s = encaixar(s, i);
    expect(s.encaixadas).toHaveLength(TOTAL);
    expect(completo(s)).toBe(true);
  });

  it('desfazer devolve a última peça encaixada, sem limite', () => {
    let s = ESTADO_INICIAL;
    for (const i of [5, 1, 9]) s = encaixar(s, i);
    const r1 = desencaixarUltima(s);
    expect(r1.indice).toBe(9);
    const r2 = desencaixarUltima(r1.estado);
    expect(r2.indice).toBe(1);
    const r3 = desencaixarUltima(r2.estado);
    expect(r3.indice).toBe(5);
    const r4 = desencaixarUltima(r3.estado);
    expect(r4.indice).toBeNull();
    expect(r4.estado.encaixadas).toEqual([]);
  });

  it('ignora peças inválidas', () => {
    expect(encaixar(ESTADO_INICIAL, -1)).toBe(ESTADO_INICIAL);
    expect(encaixar(ESTADO_INICIAL, TOTAL)).toBe(ESTADO_INICIAL);
  });
});

describe('pertoDoLugar', () => {
  it('encaixa a até 30px do lugar certo e não além', () => {
    const alvo = { x: 100, y: 100 };
    expect(pertoDoLugar({ x: 100, y: 100 }, alvo)).toBe(true);
    expect(pertoDoLugar({ x: 120, y: 120 }, alvo)).toBe(true); // ~28px
    expect(pertoDoLugar({ x: 130, y: 100 }, alvo)).toBe(true); // 30px
    expect(pertoDoLugar({ x: 131, y: 100 }, alvo)).toBe(false);
    expect(pertoDoLugar({ x: 125, y: 125 }, alvo)).toBe(false); // ~35px
  });
});

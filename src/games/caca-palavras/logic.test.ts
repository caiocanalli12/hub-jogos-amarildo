import { describe, expect, it } from 'vitest';
import { TEMAS, TEMA_IDS, soLetras } from '../../data/palavras';
import {
  DIRECOES,
  QUANTIDADE,
  TAMANHO,
  acharOcorrencias,
  ajustarAReta,
  fimDaPalavra,
  gerarCacaPalavras,
  verificarSelecao,
} from './logic';

/** Gerador pseudoaleatório com semente, para os testes serem repetíveis. */
function semente(s: number) {
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('gerarCacaPalavras', () => {
  for (const id of TEMA_IDS) {
    it(`gera uma grade 12×12 válida para o tema ${id}`, () => {
      for (let s = 1; s <= 8; s++) {
        const grade = gerarCacaPalavras(TEMAS[id].palavras, semente(s * 97));
        expect(grade.tamanho).toBe(TAMANHO);
        expect(grade.celulas).toHaveLength(TAMANHO);
        for (const linha of grade.celulas) {
          expect(linha).toHaveLength(TAMANHO);
          for (const letra of linha) expect(letra).toMatch(/^[A-Z]$/);
        }
        expect(grade.palavras).toHaveLength(QUANTIDADE);
        expect(new Set(grade.palavras.map((p) => p.texto)).size).toBe(QUANTIDADE);
      }
    });
  }

  it('todas as palavras cabem: dentro da grade, nas letras certas e só nas 4 direções permitidas', () => {
    const permitidas = DIRECOES.map((d) => `${d.dl},${d.dc}`);
    for (let s = 1; s <= 30; s++) {
      const id = TEMA_IDS[s % TEMA_IDS.length];
      const grade = gerarCacaPalavras(TEMAS[id].palavras, semente(s));
      for (const p of grade.palavras) {
        expect(permitidas).toContain(`${p.dl},${p.dc}`);
        // nunca de trás pra frente
        expect(p.dc).toBeGreaterThanOrEqual(0);
        expect(p.dc === 0 ? p.dl : 1).toBeGreaterThanOrEqual(0);
        expect(p.texto.length).toBeLessThanOrEqual(12);
        expect(p.texto).toBe(soLetras(p.original));
        const fim = fimDaPalavra(p);
        for (const v of [p.linha, p.coluna, fim.linha, fim.coluna]) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThan(TAMANHO);
        }
        for (let i = 0; i < p.texto.length; i++) {
          expect(grade.celulas[p.linha + p.dl * i][p.coluna + p.dc * i]).toBe(p.texto[i]);
        }
      }
    }
  });

  it('o preenchimento não forma outra palavra da lista (nem ao contrário)', () => {
    for (let s = 1; s <= 30; s++) {
      const id = TEMA_IDS[s % TEMA_IDS.length];
      const grade = gerarCacaPalavras(TEMAS[id].palavras, semente(s * 13));
      for (const p of grade.palavras) {
        const achados = acharOcorrencias(grade.celulas, p.texto);
        expect(achados).toEqual([{ linha: p.linha, coluna: p.coluna, dl: p.dl, dc: p.dc }]);
      }
    }
  });

  it('nenhuma palavra sorteada está dentro de outra', () => {
    for (let s = 1; s <= 20; s++) {
      const grade = gerarCacaPalavras(TEMAS.cidades.palavras, semente(s * 7));
      const t = grade.palavras.map((p) => p.texto);
      for (const a of t) for (const b of t) if (a !== b) expect(b.includes(a)).toBe(false);
    }
  });
});

describe('verificarSelecao', () => {
  const grade = gerarCacaPalavras(TEMAS.frutas.palavras, semente(42));
  const p = grade.palavras[0];
  const fim = fimDaPalavra(p);

  it('reconhece a palavra do começo ao fim', () => {
    expect(verificarSelecao(grade, { linha: p.linha, coluna: p.coluna }, fim)).toBe(p);
  });
  it('reconhece também quando o jogador arrasta do fim para o começo', () => {
    expect(verificarSelecao(grade, fim, { linha: p.linha, coluna: p.coluna })).toBe(p);
  });
  it('rejeita seleção torta, curta ou de uma célula só', () => {
    expect(verificarSelecao(grade, { linha: p.linha, coluna: p.coluna }, { linha: p.linha, coluna: p.coluna })).toBeNull();
    expect(verificarSelecao(grade, { linha: 0, coluna: 0 }, { linha: 3, coluna: 1 })).toBeNull();
    const quase = { linha: fim.linha - p.dl, coluna: fim.coluna - p.dc };
    expect(verificarSelecao(grade, { linha: p.linha, coluna: p.coluna }, quase)).toBeNull();
  });
});

describe('ajustarAReta', () => {
  it('leva o ponteiro para a reta mais próxima', () => {
    const ini = { linha: 5, coluna: 5 };
    expect(ajustarAReta(ini, { linha: 5, coluna: 9 })).toEqual({ linha: 5, coluna: 9 });
    expect(ajustarAReta(ini, { linha: 9, coluna: 5 })).toEqual({ linha: 9, coluna: 5 });
    expect(ajustarAReta(ini, { linha: 8, coluna: 8 })).toEqual({ linha: 8, coluna: 8 });
    expect(ajustarAReta(ini, { linha: 2, coluna: 8 })).toEqual({ linha: 2, coluna: 8 });
    expect(ajustarAReta(ini, { linha: 5, coluna: 5 })).toEqual(ini);
  });
  it('não sai da grade', () => {
    const r = ajustarAReta({ linha: 10, coluna: 10 }, { linha: 20, coluna: 20 });
    expect(r.linha).toBeLessThan(TAMANHO);
    expect(r.coluna).toBeLessThan(TAMANHO);
  });
});

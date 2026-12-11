import { describe, expect, it } from 'vitest';
import { TEMAS, TEMA_IDS, normalizar, soLetras } from '../../data/palavras';
import {
  casasDaPalavra,
  contarErros,
  letraDaTecla,
  letrasErradas,
  novaPartida,
  sortearSemRepetir,
  statusDoJogo,
  tentar,
  type EstadoForca,
} from './logic';

function jogar(palavra: string, letras: string): EstadoForca {
  return [...letras].reduce(tentar, novaPartida(palavra));
}

describe('normalizar', () => {
  it('tira acentos e Ç→C', () => {
    expect(normalizar('CORAÇÃO')).toBe('CORACAO');
    expect(normalizar('São Paulo')).toBe('SAO PAULO');
    expect(normalizar('PEÑAROL')).toBe('PENAROL');
    expect(normalizar('ÁÉÍÓÚÂÊÔÃÕÜ')).toBe('AEIOUAEOAOU');
  });
  it('soLetras remove espaços e hífens', () => {
    expect(soLetras('BEIJA-FLOR')).toBe('BEIJAFLOR');
    expect(soLetras('SÃO PAULO')).toBe('SAOPAULO');
  });
});

describe('banco de palavras', () => {
  it('tem 8 temas com pelo menos 60 palavras cada', () => {
    expect(TEMA_IDS).toHaveLength(8);
    for (const id of TEMA_IDS) expect(TEMAS[id].palavras.length).toBeGreaterThanOrEqual(60);
  });
  it('não tem palavras repetidas dentro do tema (mesmo ignorando acento)', () => {
    for (const id of TEMA_IDS) {
      const n = TEMAS[id].palavras.map(normalizar);
      expect(new Set(n).size, `tema ${id}`).toBe(n.length);
    }
  });
  it('só usa letras maiúsculas, espaço e hífen', () => {
    for (const id of TEMA_IDS)
      for (const p of TEMAS[id].palavras) {
        expect(/^[\p{Lu}]+([ -][\p{Lu}]+)*$/u.test(p), p).toBe(true);
      }
  });
  it('cada tema tem pelo menos 10 palavras de 4 a 12 letras (para o caça-palavras)', () => {
    for (const id of TEMA_IDS) {
      const ok = TEMAS[id].palavras.filter((p) => soLetras(p).length >= 4 && soLetras(p).length <= 12);
      expect(ok.length, id).toBeGreaterThanOrEqual(10);
    }
  });
});

describe('letraDaTecla', () => {
  it('aceita letras com ou sem acento e rejeita o resto', () => {
    expect(letraDaTecla('a')).toBe('A');
    expect(letraDaTecla('ç')).toBe('C');
    expect(letraDaTecla('Á')).toBe('A');
    expect(letraDaTecla('Enter')).toBeNull();
    expect(letraDaTecla('1')).toBeNull();
    expect(letraDaTecla(' ')).toBeNull();
  });
});

describe('revelação de letras', () => {
  it('A revela A, Á, Â e Ã', () => {
    const e = jogar('AÇÃO ÁGUA ÂNCORA', 'A');
    const casas = casasDaPalavra(e)
      .filter((c) => c.tipo === 'letra' && c.revelada)
      .map((c) => c.caractere);
    expect(casas).toEqual(['A', 'Ã', 'Á', 'A', 'Â', 'A']);
  });
  it('C revela C e Ç', () => {
    const casas = casasDaPalavra(jogar('CORAÇÃO', 'C'))
      .filter((c) => c.revelada)
      .map((c) => c.caractere);
    expect(casas).toEqual(['C', 'Ç']);
  });
  it('espaços e hífens já aparecem preenchidos', () => {
    const casas = casasDaPalavra(novaPartida('BEIJA-FLOR DO SUL'));
    expect(casas.filter((c) => c.tipo !== 'letra').every((c) => c.revelada)).toBe(true);
    expect(casas.filter((c) => c.tipo === 'hifen')).toHaveLength(1);
    expect(casas.filter((c) => c.tipo === 'espaco')).toHaveLength(2);
    expect(casas.filter((c) => c.tipo === 'letra').every((c) => !c.revelada)).toBe(true);
  });
});

describe('andamento da partida', () => {
  it('conta erros e ignora letras repetidas', () => {
    const e = jogar('GATO', 'XXZ');
    expect(contarErros(e)).toBe(2);
    expect(letrasErradas(e)).toEqual(['X', 'Z']);
  });
  it('ganha ao descobrir todas as letras (acentos incluídos)', () => {
    expect(statusDoJogo(jogar('PÃO DE MEL', 'PAODEML'))).toBe('ganhou');
    expect(statusDoJogo(jogar('PÃO DE MEL', 'PAODE'))).toBe('jogando');
  });
  it('perde no sexto erro e não aceita mais letras', () => {
    const e = jogar('GATO', 'BCDEFH');
    expect(contarErros(e)).toBe(6);
    expect(statusDoJogo(e)).toBe('perdeu');
    expect(tentar(e, 'G')).toBe(e);
  });
  it('depois de ganhar não aceita mais letras', () => {
    const e = jogar('OVO', 'OV');
    expect(statusDoJogo(e)).toBe('ganhou');
    expect(tentar(e, 'Z')).toBe(e);
  });
});

describe('sortearSemRepetir', () => {
  it('não repete até esgotar e depois recomeça', () => {
    const lista = ['A', 'B', 'C'];
    let sairam: string[] = [];
    const vistas: string[] = [];
    for (let i = 0; i < 3; i++) {
      const r = sortearSemRepetir(lista, sairam);
      vistas.push(r.palavra);
      sairam = r.jaSairam;
    }
    expect([...vistas].sort()).toEqual(['A', 'B', 'C']);
    const prox = sortearSemRepetir(lista, sairam);
    expect(prox.jaSairam).toEqual([prox.palavra]);
  });
});

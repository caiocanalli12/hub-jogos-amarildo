import { describe, expect, it } from 'vitest';
import {
  FATORES,
  RODADAS,
  TOTAL_MALETAS,
  VALORES,
  abrirMaleta,
  arredondarBonito,
  calcularProposta,
  decidirTroca,
  ehValorAlto,
  escolherMinha,
  faltamNaRodada,
  fechadas,
  formatarReais,
  naoTopar,
  novoJogo,
  outraMaleta,
  podeAbrir,
  simularContinuacao,
  sortearMaletas,
  topar,
  valorDa,
  valoresRestantes,
  type Estado,
} from './logic';

/** Gerador previsível para testes. */
function semente(s: number) {
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Abre maletas (as de menor número disponíveis) até a Banca ligar. */
function terminarRodada(e: Estado): Estado {
  while (e.fase === 'abrir') {
    const n = fechadas(e).find((m) => m !== e.minha)!;
    e = abrirMaleta(e, n)!;
  }
  return e;
}

/** Recusa tudo até a pergunta final da troca. */
function chegarNaTroca(minha = 1): Estado {
  let e = escolherMinha(novoJogo(semente(7)), minha)!;
  while (e.fase !== 'troca') {
    e = terminarRodada(e);
    e = naoTopar(e)!;
  }
  return e;
}

describe('sorteio dos valores', () => {
  it('as 26 maletas recebem exatamente os 26 valores', () => {
    const v = sortearMaletas();
    expect(v).toHaveLength(26);
    expect([...v].sort((a, b) => a - b)).toEqual([...VALORES]);
  });

  it('o sorteio muda a cada partida', () => {
    const vistas = new Set<string>();
    for (let i = 0; i < 20; i++) vistas.add(sortearMaletas().join(','));
    expect(vistas.size).toBeGreaterThan(15);
  });

  it('os valores vão de R$ 0,50 a R$ 1.000.000; 13 baixos e 13 altos', () => {
    expect(VALORES[0]).toBe(0.5);
    expect(VALORES[25]).toBe(1_000_000);
    expect(VALORES.filter(ehValorAlto)).toHaveLength(13);
    expect(ehValorAlto(750)).toBe(false);
    expect(ehValorAlto(1_000)).toBe(true);
  });

  it('formata os valores em reais', () => {
    expect(formatarReais(0.5)).toBe('R$ 0,50');
    expect(formatarReais(1)).toBe('R$ 1');
    expect(formatarReais(37_500)).toBe('R$ 37.500');
    expect(formatarReais(1_000_000)).toBe('R$ 1.000.000');
  });
});

describe('sequência das rodadas', () => {
  it('rodadas de 6, 5, 4, 3, 2, 1, 1, 1 e 1 maletas', () => {
    expect(RODADAS).toEqual([6, 5, 4, 3, 2, 1, 1, 1, 1]);
    expect(RODADAS.reduce((a, b) => a + b, 0)).toBe(TOTAL_MALETAS - 2);
    expect(FATORES).toEqual([0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.9, 0.95]);
  });

  it('primeiro escolhe a sua maleta; ela não pode ser aberta', () => {
    const e0 = novoJogo();
    expect(e0.fase).toBe('escolher');
    expect(abrirMaleta(e0, 3)).toBeNull();
    const e = escolherMinha(e0, 7)!;
    expect(e.minha).toBe(7);
    expect(e.fase).toBe('abrir');
    expect(podeAbrir(e, 7)).toBe(false);
    expect(abrirMaleta(e, 7)).toBeNull();
    expect(escolherMinha(e, 8)).toBeNull();
  });

  it('a Banca liga depois de cada rodada, na quantidade certa de maletas', () => {
    let e = escolherMinha(novoJogo(), 26)!;
    for (let r = 0; r < RODADAS.length; r++) {
      expect(e.rodada).toBe(r);
      expect(faltamNaRodada(e)).toBe(RODADAS[r]);
      for (let k = 0; k < RODADAS[r]; k++) {
        expect(e.fase).toBe('abrir');
        const n = fechadas(e).find((m) => m !== e.minha)!;
        e = abrirMaleta(e, n)!;
      }
      expect(e.fase).toBe('proposta');
      expect(e.proposta).toBeGreaterThan(0);
      e = naoTopar(e)!;
    }
    expect(e.fase).toBe('troca');
    expect(fechadas(e)).toHaveLength(2);
    expect(e.recusadas).toHaveLength(9);
  });

  it('não abre a mesma maleta duas vezes', () => {
    const e = abrirMaleta(escolherMinha(novoJogo(), 1)!, 2)!;
    expect(abrirMaleta(e, 2)).toBeNull();
    expect(valoresRestantes(e)).toHaveLength(25);
  });
});

describe('proposta da Banca', () => {
  it('arredonda para valores bonitos', () => {
    expect(arredondarBonito(37_412)).toBe(37_500);
    expect(arredondarBonito(37_100)).toBe(37_000);
    expect(arredondarBonito(123_456)).toBe(125_000);
    expect(arredondarBonito(4_321)).toBe(4_300);
    expect(arredondarBonito(437)).toBe(450);
    expect(arredondarBonito(42)).toBe(40);
    expect(arredondarBonito(3.4)).toBe(3);
    expect(arredondarBonito(0.3)).toBe(1);
    expect(arredondarBonito(1_234_567)).toBe(1_230_000);
  });

  it('é a média × fator da rodada, com no máximo ±5% (mais o arredondamento)', () => {
    const restantes = [1_000, 50_000, 100_000, 500_000];
    const media = restantes.reduce((a, b) => a + b, 0) / restantes.length;
    for (let r = 0; r < FATORES.length; r++) {
      const base = media * FATORES[r];
      expect(calcularProposta(restantes, r, () => 0.5)).toBe(arredondarBonito(base));
      expect(calcularProposta(restantes, r, () => 0)).toBe(arredondarBonito(base * 0.95));
      expect(calcularProposta(restantes, r, () => 0.999999)).toBe(arredondarBonito(base * 1.05));
      for (let i = 0; i < 50; i++) {
        const p = calcularProposta(restantes, r);
        expect(p).toBeGreaterThanOrEqual(base * 0.95 - 5_000);
        expect(p).toBeLessThanOrEqual(base * 1.05 + 5_000);
      }
    }
  });

  it('a proposta usa os valores que sobraram (inclusive o da maleta dele)', () => {
    let e = escolherMinha(novoJogo(), 1)!;
    e = terminarRodada(e);
    const restantes = valoresRestantes(e);
    expect(restantes).toHaveLength(20);
    expect(restantes).toContain(valorDa(e, 1));
  });

  it('topar leva a proposta e mostra o valor da maleta dele', () => {
    const e = terminarRodada(escolherMinha(novoJogo(), 5)!);
    const fim = topar(e)!;
    expect(fim.fase).toBe('fim');
    expect(fim.fim).toEqual({ tipo: 'topou', premio: e.proposta, proposta: e.proposta, valorDaMinha: valorDa(e, 5) });
    expect(topar(fim)).toBeNull();
    expect(naoTopar(fim)).toBeNull();
  });

  it('"se você tivesse continuado" dá a próxima proposta, ou a maleta no fim', () => {
    const e = topar(terminarRodada(escolherMinha(novoJogo(), 5)!))!;
    const sim = simularContinuacao(e)!;
    expect(sim.tipo).toBe('proposta');
    expect(sim.valor).toBeGreaterThan(0);

    let ultima = escolherMinha(novoJogo(), 2)!;
    for (let r = 0; r < 8; r++) ultima = naoTopar(terminarRodada(ultima))!;
    const topouNaUltima = topar(terminarRodada(ultima))!;
    expect(simularContinuacao(topouNaUltima)).toEqual({ tipo: 'maleta', valor: valorDa(topouNaUltima, 2) });
  });
});

describe('fim com troca', () => {
  it('sobram a maleta dele e mais uma', () => {
    const e = chegarNaTroca(4);
    const outra = outraMaleta(e)!;
    expect(outra).not.toBe(4);
    expect(fechadas(e).sort((a, b) => a - b)).toEqual([4, outra].sort((a, b) => a - b));
  });

  it('ficar com a maleta leva o valor dela', () => {
    const e = chegarNaTroca(4);
    const fim = decidirTroca(e, false)!;
    expect(fim.fase).toBe('fim');
    expect(fim.fim).toMatchObject({ tipo: 'ficou', premio: valorDa(e, 4), valorDaMinha: valorDa(e, 4) });
  });

  it('trocar leva o valor da outra', () => {
    const e = chegarNaTroca(4);
    const outra = outraMaleta(e)!;
    const fim = decidirTroca(e, true)!;
    expect(fim.fim).toEqual({
      tipo: 'trocou',
      premio: valorDa(e, outra),
      valorDaMinha: valorDa(e, 4),
      outra,
      valorDaOutra: valorDa(e, outra),
    });
    expect(decidirTroca(fim, false)).toBeNull();
  });

  it('não dá para trocar antes da final', () => {
    expect(decidirTroca(escolherMinha(novoJogo(), 1)!, true)).toBeNull();
  });
});

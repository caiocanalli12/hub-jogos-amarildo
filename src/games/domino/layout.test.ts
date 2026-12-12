import { describe, expect, it } from 'vitest';
import { calcularLayout, melhorEscala, type Posicionada } from './layout';
import { comprar, jogar, lancesLegais, novaPartida, passar, podeComprar, type Colocada, type Estado } from './logic';

/** Joga ao acaso até acabar e devolve a mesa final (a mais longa de várias tentativas). */
function mesaAoAcaso(minimo = 0): Colocada[] {
  let melhor: Colocada[] = [];
  for (let t = 0; t < 400; t++) {
    let e: Estado = novaPartida();
    let passos = 0;
    while (!e.vencedor && passos++ < 200) {
      const lado = e.vez;
      const lances = lancesLegais(e, lado);
      if (lances.length) {
        const l = lances[Math.floor(Math.random() * lances.length)];
        e = jogar(e, lado, l.pecaId, l.ponta)!;
      } else if (podeComprar(e, lado)) e = comprar(e, lado)!.estado;
      else e = passar(e, lado)!;
    }
    if (e.mesa.length > melhor.length) melhor = e.mesa;
    if (melhor.length >= minimo && minimo > 0) break;
  }
  return melhor;
}

const sobrepoe = (a: Posicionada, b: Posicionada) => a.x0 < b.x1 - 1e-6 && b.x0 < a.x1 - 1e-6 && a.y0 < b.y1 - 1e-6 && b.y0 < a.y1 - 1e-6;

function conferir(mesa: Colocada[], larg: number, alt: number) {
  const layout = calcularLayout(mesa, larg, alt);
  expect(layout).not.toBeNull();
  const pecas = layout!.pecas;
  expect(pecas).toHaveLength(mesa.length);
  for (const p of pecas) {
    expect(p.x0).toBeGreaterThanOrEqual(-1e-6);
    expect(p.y0).toBeGreaterThanOrEqual(-1e-6);
    expect(p.x1).toBeLessThanOrEqual(larg + 1e-6);
    expect(p.y1).toBeLessThanOrEqual(alt + 1e-6);
  }
  for (let i = 0; i < pecas.length; i++) for (let j = i + 1; j < pecas.length; j++) expect(sobrepoe(pecas[i], pecas[j])).toBe(false);
  return layout!;
}

describe('layout da cobra', () => {
  it('mesa vazia não tem peças nem pontas', () => {
    expect(calcularLayout([], 28, 9)).toEqual({ pecas: [], pontas: { esq: null, dir: null } });
  });

  it('a primeira peça fica no centro e uma carroça fica atravessada', () => {
    const e0 = novaPartida(() => 0.5);
    const e = jogar(e0, e0.vez, e0.comeca.pecaId, 'dir')!;
    const l = calcularLayout(e.mesa, 28, 9)!;
    expect(l.pecas[0].cx).toBeCloseTo(14);
    expect(l.pecas[0].cy).toBeCloseTo(4.5);
    expect(l.pecas[0].carroca).toBe(true);
    expect(l.pecas[0].giro % 180).toBe(90);
  });

  it('linhas longas dobram e não se sobrepõem nem saem da mesa (mesas do tamanho da tela)', () => {
    const mesa = mesaAoAcaso(18);
    expect(mesa.length).toBeGreaterThanOrEqual(14);
    for (const [l, a] of [
      [28, 9],
      [30, 8.5],
      [26, 8],
    ]) {
      const r = melhorEscala(mesa, l * 40, a * 40, 40);
      conferir(mesa, (l * 40) / r.u, (a * 40) / r.u);
    }
  });

  it('carroças ficam atravessadas nos trechos retos', () => {
    const mesa = mesaAoAcaso(16);
    const l = conferir(mesa, 40, 12);
    for (const p of l.pecas.filter((q) => q.carroca)) {
      const horizontalmente = p.x1 - p.x0;
      const verticalmente = p.y1 - p.y0;
      // ou está atravessada num trecho reto, ou virou curva (peça normal, 2×1)
      expect(horizontalmente === 1 || verticalmente === 1).toBe(true);
    }
  });

  it('as peças já colocadas não mudam de lugar quando entram peças novas', () => {
    const mesa = mesaAoAcaso(20);
    const larg = 28;
    const alt = 9;
    const centro = mesa.findIndex((c) => c.lado === 'centro');
    const todas = new Map<string, [number, number]>();
    // Reconstrói a linha crescendo, uma peça por vez, alternando os lados como no jogo.
    let esqN = 0;
    let dirN = 0;
    const esq = mesa.slice(0, centro).reverse();
    const dir = mesa.slice(centro + 1);
    while (esqN < esq.length || dirN < dir.length) {
      if (dirN < dir.length) dirN++;
      if (esqN < esq.length) esqN++;
      const parcial = [...esq.slice(0, esqN).reverse(), mesa[centro], ...dir.slice(0, dirN)];
      const l = calcularLayout(parcial, larg, alt);
      if (!l) break;
      for (const p of l.pecas) {
        const antes = todas.get(p.id);
        if (antes) {
          expect(p.cx).toBeCloseTo(antes[0]);
          expect(p.cy).toBeCloseTo(antes[1]);
        }
        todas.set(p.id, [p.cx, p.cy]);
      }
    }
    expect(todas.size).toBeGreaterThan(5);
  });

  it('a ponta aberta mostra o número que a peça nova precisa', () => {
    const mesa = mesaAoAcaso(10);
    const l = calcularLayout(mesa, 28, 9)!;
    expect(l.pontas.esq?.valor).toBe(mesa[0].esq);
    expect(l.pontas.dir?.valor).toBe(mesa[mesa.length - 1].dir);
  });

  it('com poucas peças, a escala é a máxima; com a mesa cheia, encolhe', () => {
    const cheia = mesaAoAcaso(22);
    const centro = cheia.find((c) => c.lado === 'centro')!;
    const a = melhorEscala([centro], 1100, 300, 40);
    const b = melhorEscala(cheia, 400, 300, 40);
    expect(a.u).toBe(40);
    expect(b.u).toBeLessThan(40);
  });
});

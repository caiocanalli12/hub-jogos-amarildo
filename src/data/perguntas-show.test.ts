import { describe, expect, it } from 'vitest';
import perguntas from './perguntas-show.json';

type Nivel = 'facil' | 'medio' | 'dificil' | 'milhao';
interface Pergunta {
  id: string;
  nivel: Nivel;
  pergunta: string;
  alternativas: string[];
  correta: number;
}

const banco = perguntas as Pergunta[];
const NIVEIS: Record<Nivel, { quantidade: number; prefixo: string }> = {
  facil: { quantidade: 120, prefixo: 'f' },
  medio: { quantidade: 100, prefixo: 'm' },
  dificil: { quantidade: 70, prefixo: 'd' },
  milhao: { quantidade: 30, prefixo: 'x' },
};

describe('banco de perguntas do Show do Milhão', () => {
  it('tem pelo menos 320 perguntas', () => {
    expect(banco.length).toBeGreaterThanOrEqual(320);
  });

  it('tem a quantidade certa em cada nível', () => {
    for (const [nivel, { quantidade }] of Object.entries(NIVEIS)) {
      expect(banco.filter((p) => p.nivel === nivel)).toHaveLength(quantidade);
    }
  });

  it('cada pergunta tem o formato certo', () => {
    for (const p of banco) {
      expect(Object.keys(p).sort()).toEqual(['alternativas', 'correta', 'id', 'nivel', 'pergunta']);
      expect(Object.keys(NIVEIS)).toContain(p.nivel);
      expect(p.id).toMatch(new RegExp(`^${NIVEIS[p.nivel].prefixo}\\d{3}$`));
      expect(typeof p.pergunta).toBe('string');
      expect(p.pergunta.trim().length).toBeGreaterThan(5);
      expect(p.pergunta.split(/\s+/).length).toBeLessThanOrEqual(22);
      expect(Number.isInteger(p.correta)).toBe(true);
      expect(p.correta).toBeGreaterThanOrEqual(0);
      expect(p.correta).toBeLessThanOrEqual(3);
    }
  });

  it('cada pergunta tem 4 alternativas diferentes e não vazias', () => {
    for (const p of banco) {
      expect(p.alternativas).toHaveLength(4);
      for (const a of p.alternativas) expect(a.trim().length).toBeGreaterThan(0);
      const normalizadas = p.alternativas.map((a) => a.trim().toLowerCase());
      expect(new Set(normalizadas).size, p.id).toBe(4);
    }
  });

  it('os ids são únicos', () => {
    expect(new Set(banco.map((p) => p.id)).size).toBe(banco.length);
  });

  it('não há perguntas repetidas', () => {
    const textos = banco.map((p) => p.pergunta.trim().toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ''));
    expect(new Set(textos).size).toBe(banco.length);
  });

  it('a posição da alternativa correta é equilibrada em cada nível', () => {
    for (const nivel of Object.keys(NIVEIS) as Nivel[]) {
      const doNivel = banco.filter((p) => p.nivel === nivel);
      const contagem = [0, 1, 2, 3].map((i) => doNivel.filter((p) => p.correta === i).length);
      const ideal = doNivel.length / 4;
      for (const c of contagem) {
        expect(c, `${nivel}: ${contagem.join(', ')}`).toBeGreaterThanOrEqual(Math.floor(ideal * 0.8));
        expect(c, `${nivel}: ${contagem.join(', ')}`).toBeLessThanOrEqual(Math.ceil(ideal * 1.2));
      }
    }
  });
});

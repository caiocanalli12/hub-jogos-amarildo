import { describe, expect, it } from 'vitest';
import bancoJson from '../../data/perguntas-show.json';
import {
  CHANCE_UNIVERSITARIO,
  ELIMINA,
  PREMIOS,
  ajudasBloqueadas,
  eliminarAlternativas,
  embaralharCartas,
  formatarReais,
  nivelDaPergunta,
  novoJogo,
  parar,
  podePular,
  podeUsar,
  porcentagensPlacas,
  pular,
  responder,
  respostasUniversitarios,
  usarAjuda,
  usarCartas,
  valores,
  type Estado,
  type Pergunta,
  type ValorCarta,
} from './logic';

const banco = bancoJson as Pergunta[];
const vazio = new Set<string>();

/** Responde certo até chegar na pergunta `indice`. */
function chegarNa(indice: number): Estado {
  let e = novoJogo(banco, vazio);
  while (e.indice < indice) e = responder(e, e.pergunta.correta, banco, vazio)!.estado;
  return e;
}

describe('escada de prêmios', () => {
  it('tem os 16 valores do formato clássico', () => {
    expect(PREMIOS).toEqual([
      1_000, 2_000, 3_000, 4_000, 5_000, 10_000, 20_000, 30_000, 40_000, 50_000, 100_000, 200_000, 300_000, 400_000, 500_000, 1_000_000,
    ]);
  });

  it('níveis: 1–5 fáceis, 6–10 médias, 11–15 difíceis, 16 do milhão', () => {
    expect([0, 4].map(nivelDaPergunta)).toEqual(['facil', 'facil']);
    expect([5, 9].map(nivelDaPergunta)).toEqual(['medio', 'medio']);
    expect([10, 14].map(nivelDaPergunta)).toEqual(['dificil', 'dificil']);
    expect(nivelDaPergunta(15)).toBe('milhao');
  });

  it('formata os valores em reais', () => {
    expect(formatarReais(1_000)).toBe('R$ 1 mil');
    expect(formatarReais(500_000)).toBe('R$ 500 mil');
    expect(formatarReais(1_000_000)).toBe('R$ 1 MILHÃO');
    expect(formatarReais(2_500)).toBe('R$ 2.500');
    expect(formatarReais(500)).toBe('R$ 500');
    expect(formatarReais(0)).toBe('R$ 0');
  });
});

describe('ACERTAR, PARAR e ERRAR', () => {
  it('na 1ª pergunta: acertar 1 mil, parar 0, errar 0', () => {
    expect(valores(0)).toEqual({ acertar: 1_000, parar: 0, errar: 0 });
  });

  it('na 2ª pergunta: errar é metade de parar', () => {
    expect(valores(1)).toEqual({ acertar: 2_000, parar: 1_000, errar: 500 });
  });

  it('na 6ª pergunta (primeira média)', () => {
    expect(valores(5)).toEqual({ acertar: 10_000, parar: 5_000, errar: 2_500 });
  });

  it('na 15ª pergunta', () => {
    expect(valores(14)).toEqual({ acertar: 500_000, parar: 400_000, errar: 200_000 });
  });

  it('na pergunta do milhão, errar = R$ 0 (perde tudo)', () => {
    expect(valores(15)).toEqual({ acertar: 1_000_000, parar: 500_000, errar: 0 });
  });

  it('errar a resposta encerra com o valor de ERRAR', () => {
    const e = chegarNa(5);
    const errada = [0, 1, 2, 3].find((i) => i !== e.pergunta.correta)!;
    const r = responder(e, errada, banco, vazio)!;
    expect(r.acertou).toBe(false);
    expect(r.estado.fim).toEqual({ motivo: 'errou', premio: 2_500 });
  });

  it('errar no milhão leva R$ 0', () => {
    const e = chegarNa(15);
    const errada = [0, 1, 2, 3].find((i) => i !== e.pergunta.correta)!;
    expect(responder(e, errada, banco, vazio)!.estado.fim).toEqual({ motivo: 'errou', premio: 0 });
  });

  it('acertar todas leva R$ 1 milhão', () => {
    const e = chegarNa(15);
    expect(e.pergunta.nivel).toBe('milhao');
    const r = responder(e, e.pergunta.correta, banco, vazio)!;
    expect(r.acertou).toBe(true);
    expect(r.estado.fim).toEqual({ motivo: 'milhao', premio: 1_000_000 });
  });

  it('parar leva o valor acumulado', () => {
    expect(parar(chegarNa(0))!.fim).toEqual({ motivo: 'parou', premio: 0 });
    expect(parar(chegarNa(10))!.fim).toEqual({ motivo: 'parou', premio: 50_000 });
    expect(parar(chegarNa(15))!.fim).toEqual({ motivo: 'parou', premio: 500_000 });
  });

  it('cada pergunta sorteada é do nível certo e não se repete na partida', () => {
    let e = novoJogo(banco, vazio);
    const vistas = new Set<string>([e.pergunta.id]);
    while (e.indice < 15) {
      e = responder(e, e.pergunta.correta, banco, vazio)!.estado;
      expect(e.pergunta.nivel).toBe(nivelDaPergunta(e.indice));
      expect(vistas.has(e.pergunta.id)).toBe(false);
      vistas.add(e.pergunta.id);
    }
  });

  it('não repete perguntas já usadas na sessão', () => {
    const usadas = new Set(
      banco
        .filter((p) => p.nivel === 'facil')
        .slice(0, 119)
        .map((p) => p.id),
    );
    const e = novoJogo(banco, usadas);
    expect(usadas.has(e.pergunta.id)).toBe(false);
  });

  it('depois do fim não dá para responder nem parar', () => {
    const fim = parar(chegarNa(2))!;
    expect(responder(fim, 0, banco, vazio)).toBeNull();
    expect(parar(fim)).toBeNull();
  });
});

describe('cartas', () => {
  it('Rei elimina 0, Ás 1, 2 elimina 2 e 3 elimina 3', () => {
    expect(ELIMINA).toEqual({ K: 0, A: 1, '2': 2, '3': 3 });
  });

  it('são 4 cartas embaralhadas: Rei, Ás, 2 e 3', () => {
    const vistas = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const c = embaralharCartas();
      expect([...c].sort()).toEqual(['2', '3', 'A', 'K']);
      vistas.add(c.join(''));
    }
    expect(vistas.size).toBeGreaterThan(5);
  });

  it('eliminam a quantidade certa e nunca a correta', () => {
    for (const p of banco.slice(0, 120)) {
      for (const carta of ['K', 'A', '2', '3'] as ValorCarta[]) {
        const fora = eliminarAlternativas(p, ELIMINA[carta]);
        expect(fora).toHaveLength(ELIMINA[carta]);
        expect(fora).not.toContain(p.correta);
        expect(new Set(fora).size).toBe(fora.length);
      }
    }
  });

  it('usar as cartas marca a ajuda e não pode usar de novo', () => {
    const e = usarCartas(chegarNa(3), '3')!;
    expect(e.eliminadas).toHaveLength(3);
    expect(e.usadas.cartas).toBe(true);
    expect(usarCartas(e, 'A')).toBeNull();
  });

  it('não dá para responder uma alternativa eliminada', () => {
    const e = usarCartas(chegarNa(1), '2')!;
    expect(responder(e, e.eliminadas[0], banco, vazio)).toBeNull();
  });

  it('a próxima pergunta volta com as 4 alternativas', () => {
    const e = usarCartas(chegarNa(1), '2')!;
    expect(responder(e, e.pergunta.correta, banco, vazio)!.estado.eliminadas).toEqual([]);
  });
});

describe('pulos', () => {
  it('são no máximo 3 e trocam por outra pergunta do mesmo nível', () => {
    let e = chegarNa(6);
    const antes = e.pergunta.id;
    for (let i = 0; i < 3; i++) {
      const p = pular(e, banco, vazio)!;
      expect(p).not.toBeNull();
      expect(p.pergunta.nivel).toBe('medio');
      expect(p.pergunta.id).not.toBe(e.pergunta.id);
      expect(p.indice).toBe(e.indice);
      e = p;
    }
    expect(e.pergunta.id).not.toBe(antes);
    expect(e.pulos).toBe(0);
    expect(podePular(e)).toBe(false);
    expect(pular(e, banco, vazio)).toBeNull();
  });

  it('pular não muda os valores nem o degrau', () => {
    const e = chegarNa(4);
    const p = pular(e, banco, vazio)!;
    expect(valores(p.indice)).toEqual(valores(e.indice));
  });
});

describe('ajudas no milhão', () => {
  it('nenhuma ajuda pode ser usada na pergunta do milhão', () => {
    const e = chegarNa(15);
    expect(ajudasBloqueadas(e)).toBe(true);
    expect(podePular(e)).toBe(false);
    expect(pular(e, banco, vazio)).toBeNull();
    for (const a of ['cartas', 'universitarios', 'placas'] as const) {
      expect(podeUsar(e, a)).toBe(false);
      expect(usarAjuda(e, a)).toBeNull();
    }
    expect(usarCartas(e, '3')).toBeNull();
  });

  it('na 15ª pergunta as ajudas ainda funcionam', () => {
    const e = chegarNa(14);
    expect(ajudasBloqueadas(e)).toBe(false);
    expect(podeUsar(e, 'placas')).toBe(true);
  });

  it('cada ajuda é usada uma vez só', () => {
    const e = usarAjuda(chegarNa(2), 'universitarios')!;
    expect(usarAjuda(e, 'universitarios')).toBeNull();
    expect(usarAjuda(e, 'placas')).not.toBeNull();
  });
});

describe('universitários e placas', () => {
  const doNivel = (n: string) => banco.find((p) => p.nivel === n)!;

  it('os universitários acertam mais nas fáceis do que nas difíceis', () => {
    const taxa = (p: Pergunta) => {
      let certos = 0;
      for (let i = 0; i < 2000; i++) certos += respostasUniversitarios(p, []).filter((r) => r === p.correta).length;
      return certos / 6000;
    };
    expect(taxa(doNivel('facil'))).toBeCloseTo(CHANCE_UNIVERSITARIO.facil, 1);
    expect(taxa(doNivel('medio'))).toBeCloseTo(CHANCE_UNIVERSITARIO.medio, 1);
    expect(taxa(doNivel('dificil'))).toBeCloseTo(CHANCE_UNIVERSITARIO.dificil, 1);
  });

  it('os universitários nunca escolhem alternativa eliminada', () => {
    const p = doNivel('dificil');
    const fora = eliminarAlternativas(p, 2);
    for (let i = 0; i < 200; i++) for (const r of respostasUniversitarios(p, fora)) expect(fora).not.toContain(r);
  });

  it('as placas somam 100%, dão 0% às eliminadas e puxam para a correta', () => {
    for (const n of ['facil', 'medio', 'dificil']) {
      const p = doNivel(n);
      for (let i = 0; i < 200; i++) {
        const fora = i % 2 ? eliminarAlternativas(p, 1) : [];
        const pct = porcentagensPlacas(p, fora);
        expect(pct.reduce((a, b) => a + b, 0)).toBe(100);
        for (const f of fora) expect(pct[f]).toBe(0);
        for (const v of pct) expect(v).toBeGreaterThanOrEqual(0);
        expect(pct[p.correta]).toBeGreaterThanOrEqual(33);
      }
    }
  });

  it('nas fáceis a plateia vai mais na correta do que nas difíceis', () => {
    const media = (p: Pergunta) => {
      let s = 0;
      for (let i = 0; i < 300; i++) s += porcentagensPlacas(p, [])[p.correta];
      return s / 300;
    };
    expect(media(doNivel('facil'))).toBeGreaterThan(media(doNivel('dificil')) + 15);
  });
});

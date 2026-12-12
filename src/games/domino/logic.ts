/* =====================================================================
   Dominó duplo-seis, 1×1 contra o Caio — regras puras (sem React).

   - 28 peças; 7 para cada jogador; as 14 restantes formam o monte.
   - Começa quem tem a maior carroça (6-6, 5-5…); sem carroça, a peça de maior soma.
   - Sem peça que encaixe: compra do monte, uma por vez, até conseguir jogar.
     Monte vazio → passa a vez.
   - Fim: quem zera a mão "bate" e vence. Jogo trancado (ninguém joga e o monte
     acabou): vence quem tem menos pontos na mão; somas iguais → empate.
   ===================================================================== */

export type Lado = 'jogador' | 'caio';
export type Ponta = 'esq' | 'dir';

export const MAIOR = 6;
export const PECAS_POR_MAO = 7;

export interface Peca {
  /** "menor-maior", por exemplo "3-5". */
  id: string;
  /** a <= b */
  a: number;
  b: number;
}

/** Peça já colocada na mesa, com a orientação em que ficou. */
export interface Colocada {
  peca: Peca;
  /** Número da face esquerda da peça na linha. */
  esq: number;
  /** Número da face direita da peça na linha. */
  dir: number;
  /** Onde ela entrou: a primeira é o "centro". */
  lado: 'centro' | Ponta;
}

export interface Lance {
  pecaId: string;
  ponta: Ponta;
}

export interface Somas {
  jogador: number;
  caio: number;
}

export interface Estado {
  maos: Record<Lado, Peca[]>;
  monte: Peca[];
  /** Da esquerda para a direita. */
  mesa: Colocada[];
  vez: Lado;
  /** Quem começa e com qual peça (a primeira jogada é essa peça). */
  comeca: { lado: Lado; pecaId: string };
  /** Quantas peças o jogador da vez já comprou nesta vez. */
  compradasNaVez: number;
  /** Números que cada um já mostrou NÃO ter (comprou ou passou com essas pontas). */
  faltas: Record<Lado, number[]>;
  vencedor: Lado | 'empate' | null;
  motivo: 'bateu' | 'trancado' | null;
  /** Soma dos pontos na mão de cada um, preenchida quando o jogo termina. */
  somas: Somas | null;
}

/* ----------------------------- Peças ----------------------------- */

export function criarPeca(x: number, y: number): Peca {
  const a = Math.min(x, y);
  const b = Math.max(x, y);
  return { id: `${a}-${b}`, a, b };
}

export function criarPecas(): Peca[] {
  const todas: Peca[] = [];
  for (let a = 0; a <= MAIOR; a++) for (let b = a; b <= MAIOR; b++) todas.push(criarPeca(a, b));
  return todas;
}

export const ehCarroca = (p: Peca) => p.a === p.b;
export const somaPeca = (p: Peca) => p.a + p.b;
export const somaMao = (mao: Peca[]) => mao.reduce((s, p) => s + somaPeca(p), 0);
export const outro = (l: Lado): Lado => (l === 'jogador' ? 'caio' : 'jogador');
export const temNumero = (p: Peca, n: number) => p.a === n || p.b === n;
/** O outro número da peça, dado o que encaixou. */
export const outroNumero = (p: Peca, n: number) => (p.a === n ? p.b : p.a);

export function embaralhar<T>(lista: T[], aleatorio: () => number = Math.random): T[] {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/* ----------------------------- Quem começa ----------------------------- */

/**
 * Maior carroça (6-6, 5-5…). Sem carroça em nenhuma mão, a peça de maior soma
 * (empate de soma: a de maior número).
 */
export function quemComeca(maos: Record<Lado, Peca[]>): { lado: Lado; pecaId: string } {
  let melhor: { lado: Lado; peca: Peca } | null = null;
  const carroca = (p: Peca) => ehCarroca(p);
  for (const lado of ['jogador', 'caio'] as Lado[]) {
    for (const peca of maos[lado].filter(carroca)) {
      if (!melhor || peca.a > melhor.peca.a) melhor = { lado, peca };
    }
  }
  if (!melhor) {
    for (const lado of ['jogador', 'caio'] as Lado[]) {
      for (const peca of maos[lado]) {
        if (!melhor || somaPeca(peca) > somaPeca(melhor.peca) || (somaPeca(peca) === somaPeca(melhor.peca) && peca.b > melhor.peca.b)) {
          melhor = { lado, peca };
        }
      }
    }
  }
  return { lado: melhor!.lado, pecaId: melhor!.peca.id };
}

/* ----------------------------- Mesa ----------------------------- */

export function pontas(e: Pick<Estado, 'mesa'>): { esq: number; dir: number } | null {
  if (e.mesa.length === 0) return null;
  return { esq: e.mesa[0].esq, dir: e.mesa[e.mesa.length - 1].dir };
}

export function lancesLegais(e: Estado, lado: Lado): Lance[] {
  if (e.vencedor) return [];
  const mao = e.maos[lado];
  const pts = pontas(e);
  if (!pts) {
    // Primeira jogada: só a peça que dá o direito de começar.
    return e.comeca.lado === lado && mao.some((p) => p.id === e.comeca.pecaId) ? [{ pecaId: e.comeca.pecaId, ponta: 'dir' }] : [];
  }
  const lances: Lance[] = [];
  for (const p of mao) {
    if (temNumero(p, pts.esq)) lances.push({ pecaId: p.id, ponta: 'esq' });
    if (temNumero(p, pts.dir)) lances.push({ pecaId: p.id, ponta: 'dir' });
  }
  return lances;
}

export function pecasJogaveis(e: Estado, lado: Lado): Peca[] {
  const ids = new Set(lancesLegais(e, lado).map((l) => l.pecaId));
  return e.maos[lado].filter((p) => ids.has(p.id));
}

export const somasDasMaos = (e: Pick<Estado, 'maos'>): Somas => ({ jogador: somaMao(e.maos.jogador), caio: somaMao(e.maos.caio) });

/** Ninguém pode jogar e o monte acabou. */
export function estaTrancado(e: Estado): boolean {
  return e.mesa.length > 0 && e.monte.length === 0 && lancesLegais(e, 'jogador').length === 0 && lancesLegais(e, 'caio').length === 0;
}

/** Aplica "bateu" e "trancado" depois de qualquer ação. */
function verificarFim(e: Estado): Estado {
  for (const lado of ['jogador', 'caio'] as Lado[]) {
    if (e.mesa.length > 0 && e.maos[lado].length === 0) {
      return { ...e, vencedor: lado, motivo: 'bateu', somas: somasDasMaos(e) };
    }
  }
  if (estaTrancado(e)) {
    const somas = somasDasMaos(e);
    const vencedor: Lado | 'empate' = somas.jogador === somas.caio ? 'empate' : somas.jogador < somas.caio ? 'jogador' : 'caio';
    return { ...e, vencedor, motivo: 'trancado', somas };
  }
  return e;
}

/* ----------------------------- Partida ----------------------------- */

export function criarEstado(maos: Record<Lado, Peca[]>, monte: Peca[]): Estado {
  const comeca = quemComeca(maos);
  return {
    maos,
    monte,
    mesa: [],
    vez: comeca.lado,
    comeca,
    compradasNaVez: 0,
    faltas: { jogador: [], caio: [] },
    vencedor: null,
    motivo: null,
    somas: null,
  };
}

export function novaPartida(aleatorio: () => number = Math.random): Estado {
  const pecas = embaralhar(criarPecas(), aleatorio);
  return criarEstado(
    { jogador: pecas.slice(0, PECAS_POR_MAO), caio: pecas.slice(PECAS_POR_MAO, PECAS_POR_MAO * 2) },
    pecas.slice(PECAS_POR_MAO * 2),
  );
}

/** Coloca a peça na ponta escolhida, com a orientação certa. Devolve null se for jogada inválida. */
export function jogar(e: Estado, lado: Lado, pecaId: string, ponta: Ponta): Estado | null {
  if (e.vencedor || e.vez !== lado) return null;
  if (!lancesLegais(e, lado).some((l) => l.pecaId === pecaId && l.ponta === ponta)) return null;
  const peca = e.maos[lado].find((p) => p.id === pecaId)!;
  const pts = pontas(e);

  let colocada: Colocada;
  let mesa: Colocada[];
  if (!pts) {
    colocada = { peca, esq: peca.a, dir: peca.b, lado: 'centro' };
    mesa = [colocada];
  } else if (ponta === 'dir') {
    colocada = { peca, esq: pts.dir, dir: outroNumero(peca, pts.dir), lado: 'dir' };
    mesa = [...e.mesa, colocada];
  } else {
    colocada = { peca, esq: outroNumero(peca, pts.esq), dir: pts.esq, lado: 'esq' };
    mesa = [colocada, ...e.mesa];
  }

  return verificarFim({
    ...e,
    mesa,
    maos: { ...e.maos, [lado]: e.maos[lado].filter((p) => p.id !== pecaId) },
    vez: outro(lado),
    compradasNaVez: 0,
  });
}

function registrarFalta(e: Estado, lado: Lado): Estado {
  const pts = pontas(e);
  if (!pts) return e;
  const faltas = new Set(e.faltas[lado]);
  faltas.add(pts.esq);
  faltas.add(pts.dir);
  return { ...e, faltas: { ...e.faltas, [lado]: [...faltas] } };
}

export function podeComprar(e: Estado, lado: Lado): boolean {
  return !e.vencedor && e.vez === lado && e.monte.length > 0 && lancesLegais(e, lado).length === 0;
}

/** Sem peça que encaixe: compra UMA peça do monte (a vez continua até conseguir jogar). */
export function comprar(e: Estado, lado: Lado): { estado: Estado; peca: Peca } | null {
  if (!podeComprar(e, lado)) return null;
  const [peca, ...resto] = e.monte;
  const com = registrarFalta(e, lado);
  const estado = verificarFim({
    ...com,
    monte: resto,
    maos: { ...com.maos, [lado]: [...com.maos[lado], peca] },
    compradasNaVez: com.compradasNaVez + 1,
  });
  return { estado, peca };
}

export function podePassar(e: Estado, lado: Lado): boolean {
  return !e.vencedor && e.vez === lado && e.monte.length === 0 && lancesLegais(e, lado).length === 0;
}

/** Sem peça que encaixe e monte vazio: passa a vez. */
export function passar(e: Estado, lado: Lado): Estado | null {
  if (!podePassar(e, lado)) return null;
  const com = registrarFalta(e, lado);
  return verificarFim({ ...com, vez: outro(lado), compradasNaVez: 0 });
}

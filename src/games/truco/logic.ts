/* Regras puras do Truco 1×1 (Paulista e Mineiro). Sem React. */
import type { Naipe, Valor } from '../../components/cartasSvg';

export type Variante = 'paulista' | 'mineiro';
export type Lado = 'jogador' | 'caio';
export const outro = (l: Lado): Lado => (l === 'jogador' ? 'caio' : 'jogador');

/* =====================================================================
   CONFIGURAÇÃO POR VARIANTE
   Todos os valores ajustáveis ficam aqui (para ficar do jeito que o
   Amarildo joga): valor inicial, aumentos, mão de onze/dez e mão de ferro.
   ===================================================================== */

export interface Aumento {
  /** Nome gritado: "TRUCO", "SEIS"… */
  nome: string;
  /** Quanto a mão passa a valer se for aceito. */
  valor: number;
}

export interface RegrasTruco {
  variante: Variante;
  nome: string;
  /** Frase curta da tela de escolha. */
  descricao: string;
  pontosParaVencer: number;
  /** Quanto vale uma mão sem pedidos. */
  valorInicial: number;
  /** Sequência de pedidos, em ordem. */
  aumentos: Aumento[];
  /** Mão de onze (paulista) / mão de dez (mineiro): quem chega a `pontos` decide se joga. */
  maoDeX: { nome: string; pontos: number; valorJogar: number; pontosCorrer: number };
  /** Os dois com `maoDeX.pontos`: cartas escondidas para os dois e sem truco. */
  maoDeFerro: { nome: string; valor: number };
  /** Paulista: manilha pela vira. Mineiro: manilhas fixas, da mais forte para a mais fraca. */
  manilhas: { tipo: 'vira' } | { tipo: 'fixas'; cartas: { valor: Valor; naipe: Naipe; nome: string }[] };
}

export const REGRAS_PAULISTA: RegrasTruco = {
  variante: 'paulista',
  nome: 'Truco Paulista',
  descricao: 'Tem vira: a manilha muda a cada mão.',
  pontosParaVencer: 12,
  valorInicial: 1,
  aumentos: [
    { nome: 'TRUCO', valor: 3 },
    { nome: 'SEIS', valor: 6 },
    { nome: 'NOVE', valor: 9 },
    { nome: 'DOZE', valor: 12 },
  ],
  maoDeX: { nome: 'Mão de onze', pontos: 11, valorJogar: 3, pontosCorrer: 1 },
  maoDeFerro: { nome: 'Mão de ferro', valor: 1 },
  manilhas: { tipo: 'vira' },
};

export const REGRAS_MINEIRO: RegrasTruco = {
  variante: 'mineiro',
  nome: 'Truco Mineiro',
  descricao: 'Sem vira: as manilhas são sempre as mesmas.',
  pontosParaVencer: 12,
  valorInicial: 2,
  aumentos: [
    { nome: 'TRUCO', valor: 4 },
    { nome: 'SEIS', valor: 6 },
    { nome: 'DEZ', valor: 10 },
    { nome: 'DOZE', valor: 12 },
  ],
  maoDeX: { nome: 'Mão de dez', pontos: 10, valorJogar: 4, pontosCorrer: 2 },
  maoDeFerro: { nome: 'Mão às cegas', valor: 2 },
  manilhas: {
    tipo: 'fixas',
    cartas: [
      { valor: '4', naipe: 'paus', nome: 'Zap' },
      { valor: '7', naipe: 'copas', nome: 'Copas' },
      { valor: 'A', naipe: 'espadas', nome: 'Espadilha' },
      { valor: '7', naipe: 'ouros', nome: 'Pica-fumo' },
    ],
  },
};

export const REGRAS: Record<Variante, RegrasTruco> = { paulista: REGRAS_PAULISTA, mineiro: REGRAS_MINEIRO };

/* ----------------------------- Cartas ----------------------------- */

export interface Carta {
  id: string;
  valor: Valor;
  naipe: Naipe;
}

/** Cartas comuns, da mais fraca para a mais forte (também é o ciclo da vira). */
export const ORDEM: Valor[] = ['4', '5', '6', '7', 'Q', 'J', 'K', 'A', '2', '3'];
/** Naipes das manilhas do paulista, do mais fraco (pica-fumo) ao mais forte (zap). */
export const NAIPES_MANILHA: Naipe[] = ['ouros', 'espadas', 'copas', 'paus'];
const TODOS_NAIPES: Naipe[] = ['paus', 'copas', 'espadas', 'ouros'];

export function criarBaralho(): Carta[] {
  return ORDEM.flatMap((valor) => TODOS_NAIPES.map((naipe) => ({ id: `${valor}-${naipe}`, valor, naipe })));
}

/** Paulista: a manilha é o valor seguinte ao da vira (… 2 → 3 → 4 …). */
export function manilhaDaVira(vira: Valor): Valor {
  return ORDEM[(ORDEM.indexOf(vira) + 1) % ORDEM.length];
}

/** Força da carta: comuns 0–9 (mesmo valor empata); manilhas 100+; coberta −1. */
export function forcaCarta(c: Carta, regras: RegrasTruco, manilha: Valor | null): number {
  if (regras.manilhas.tipo === 'fixas') {
    const lista = regras.manilhas.cartas;
    const i = lista.findIndex((m) => m.valor === c.valor && m.naipe === c.naipe);
    if (i >= 0) return 100 + (lista.length - 1 - i);
  } else if (manilha !== null && c.valor === manilha) {
    return 100 + NAIPES_MANILHA.indexOf(c.naipe);
  }
  return ORDEM.indexOf(c.valor);
}

export function ehManilha(c: Carta, regras: RegrasTruco, manilha: Valor | null) {
  return forcaCarta(c, regras, manilha) >= 100;
}

/* ----------------------------- Mão ----------------------------- */

export interface Jogada {
  lado: Lado;
  carta: Carta;
  coberta: boolean;
}

export interface Rodada {
  jogadas: Jogada[];
  /** null enquanto falta alguém jogar. */
  vencedor: Lado | 'empate' | null;
}

export interface ResultadoMao {
  /** null = empatou tudo, ninguém pontua. */
  vencedor: Lado | null;
  pontos: number;
  motivo: 'rodadas' | 'correu' | 'empate';
  /** Quem correu (quando motivo = correu). */
  correu?: Lado;
}

export interface Mao {
  maos: Record<Lado, Carta[]>;
  vira: Carta | null;
  manilha: Valor | null;
  rodadas: Rodada[];
  vez: Lado;
  /** Quanto a mão vale agora. */
  valor: number;
  /** Índice do próximo pedido em `regras.aumentos`. */
  proximoAumento: number;
  /** Quem fez o último pedido aceito (não pode pedir de novo). */
  ultimoPedido: Lado | null;
  /** Pedido esperando resposta. */
  pedido: { quem: Lado; nivel: number } | null;
  tipo: 'normal' | 'maoDeX' | 'ferro';
  /** Na mão de onze/dez: quem precisa decidir se joga. */
  decisao: Lado | null;
  resultado: ResultadoMao | null;
}

type Aleatorio = () => number;

function embaralhar<T>(lista: T[], aleatorio: Aleatorio): T[] {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function novaMao(regras: RegrasTruco, placar: Record<Lado, number>, dador: Lado, aleatorio: Aleatorio = Math.random): Mao {
  const b = embaralhar(criarBaralho(), aleatorio);
  const vira = regras.manilhas.tipo === 'vira' ? b[6] : null;
  const x = regras.maoDeX.pontos;
  const noX = (l: Lado) => placar[l] === x;
  let tipo: Mao['tipo'] = 'normal';
  let decisao: Lado | null = null;
  if (noX('jogador') && noX('caio')) tipo = 'ferro';
  else if (noX('jogador') || noX('caio')) {
    tipo = 'maoDeX';
    decisao = noX('jogador') ? 'jogador' : 'caio';
  }
  return {
    maos: { jogador: b.slice(0, 3), caio: b.slice(3, 6) },
    vira,
    manilha: vira ? manilhaDaVira(vira.valor) : null,
    rodadas: [],
    vez: outro(dador),
    valor: tipo === 'ferro' ? regras.maoDeFerro.valor : regras.valorInicial,
    proximoAumento: 0,
    ultimoPedido: null,
    pedido: null,
    tipo,
    decisao,
    resultado: null,
  };
}

/** Quantas rodadas já terminaram (= índice da rodada atual). */
export const rodadaAtual = (m: Mao) => m.rodadas.filter((r) => r.vencedor !== null).length;

/** Quem leva a mão pelos resultados das rodadas (com as regras de empate). null = ainda não decidiu. */
export function vencedorDaMao(r: (Lado | 'empate')[]): Lado | 'empate' | null {
  const [r1, r2, r3] = r;
  if (r1 === undefined || r2 === undefined) return null;
  if (r1 !== 'empate') {
    if (r2 === r1 || r2 === 'empate') return r1; // ganhou a 1ª e a 2ª, ou a 2ª empatou
    if (r3 === undefined) return null;
    return r3 === 'empate' ? r1 : r3; // 3ª empatada: quem ganhou a 1ª
  }
  if (r2 !== 'empate') return r2; // 1ª empatou: quem ganhar a 2ª
  if (r3 === undefined) return null;
  return r3; // a 3ª decide (ou empata tudo)
}

/** Dá para agir na mão agora (jogar carta / pedir)? */
const livre = (m: Mao) => !m.resultado && !m.pedido && !m.decisao;

export function podeJogar(m: Mao, lado: Lado) {
  return livre(m) && m.vez === lado;
}

/** Carta coberta só a partir da 2ª rodada (e não na mão de ferro, que já é às cegas). */
export function podeCobrir(m: Mao) {
  return rodadaAtual(m) >= 1 && m.tipo !== 'ferro';
}

export function jogarCarta(m: Mao, regras: RegrasTruco, lado: Lado, cartaId: string, coberta = false): Mao | null {
  if (!podeJogar(m, lado)) return null;
  if (coberta && !podeCobrir(m)) return null;
  const carta = m.maos[lado].find((c) => c.id === cartaId);
  if (!carta) return null;

  const maos = { ...m.maos, [lado]: m.maos[lado].filter((c) => c.id !== cartaId) };
  const jogada: Jogada = { lado, carta, coberta };
  const ultima = m.rodadas[m.rodadas.length - 1];
  const rodadas =
    ultima && ultima.vencedor === null
      ? [...m.rodadas.slice(0, -1), { ...ultima, jogadas: [...ultima.jogadas, jogada] }]
      : [...m.rodadas, { jogadas: [jogada], vencedor: null }];

  const atual = rodadas[rodadas.length - 1];
  if (atual.jogadas.length < 2) return { ...m, maos, rodadas, vez: outro(lado) };

  // Fecha a rodada.
  const [a, b] = atual.jogadas;
  const fa = a.coberta ? -1 : forcaCarta(a.carta, regras, m.manilha);
  const fb = b.coberta ? -1 : forcaCarta(b.carta, regras, m.manilha);
  const vencedor: Lado | 'empate' = fa === fb ? 'empate' : fa > fb ? a.lado : b.lado;
  rodadas[rodadas.length - 1] = { ...atual, vencedor };

  const daMao = vencedorDaMao(rodadas.map((r) => r.vencedor as Lado | 'empate'));
  if (daMao !== null) {
    const resultado: ResultadoMao =
      daMao === 'empate' ? { vencedor: null, pontos: 0, motivo: 'empate' } : { vencedor: daMao, pontos: m.valor, motivo: 'rodadas' };
    return { ...m, maos, rodadas, resultado };
  }
  // Próxima rodada: começa quem ganhou; no empate, quem abriu a rodada empatada.
  return { ...m, maos, rodadas, vez: vencedor === 'empate' ? a.lado : vencedor };
}

/** A carta que venceu a rodada (para destacar). */
export function jogadaVencedora(r: Rodada): Jogada | null {
  if (!r.vencedor || r.vencedor === 'empate') return null;
  return r.jogadas.find((j) => j.lado === r.vencedor) ?? null;
}

/* ----------------------------- Pedidos ----------------------------- */

/** Nome do próximo pedido possível ("TRUCO", "SEIS"…) ou null. */
export function proximoPedido(m: Mao, regras: RegrasTruco): Aumento | null {
  const nivel = m.pedido ? m.pedido.nivel + 1 : m.proximoAumento;
  return regras.aumentos[nivel] ?? null;
}

export function podePedir(m: Mao, regras: RegrasTruco, lado: Lado) {
  return (
    m.tipo === 'normal' &&
    podeJogar(m, lado) &&
    m.proximoAumento < regras.aumentos.length &&
    m.ultimoPedido !== lado
  );
}

export function pedir(m: Mao, regras: RegrasTruco, lado: Lado): Mao | null {
  if (!podePedir(m, regras, lado)) return null;
  return { ...m, pedido: { quem: lado, nivel: m.proximoAumento } };
}

export type Resposta = 'aceitar' | 'correr' | 'aumentar';

/** Quem responde pode aumentar se ainda houver um nível acima. */
export function podeAumentar(m: Mao, regras: RegrasTruco, lado: Lado) {
  return !!m.pedido && m.pedido.quem !== lado && m.pedido.nivel + 1 < regras.aumentos.length;
}

export function responder(m: Mao, regras: RegrasTruco, lado: Lado, resposta: Resposta): Mao | null {
  const p = m.pedido;
  if (!p || p.quem === lado || m.resultado) return null;
  const valorPedido = regras.aumentos[p.nivel].valor;
  switch (resposta) {
    case 'aceitar':
      return { ...m, valor: valorPedido, proximoAumento: p.nivel + 1, ultimoPedido: p.quem, pedido: null };
    case 'correr':
      // Quem pediu ganha o que a mão valia ANTES do pedido recusado.
      return { ...m, pedido: null, resultado: { vencedor: p.quem, pontos: m.valor, motivo: 'correu', correu: lado } };
    case 'aumentar':
      if (!podeAumentar(m, regras, lado)) return null;
      // Aumentar = aceitar o pedido atual e pedir o próximo.
      return { ...m, valor: valorPedido, proximoAumento: p.nivel + 1, ultimoPedido: p.quem, pedido: { quem: lado, nivel: p.nivel + 1 } };
  }
}

/* ----------------------------- Mão de onze / dez ----------------------------- */

export function decidirMaoDeX(m: Mao, regras: RegrasTruco, lado: Lado, escolha: 'jogar' | 'correr'): Mao | null {
  if (m.decisao !== lado || m.resultado) return null;
  if (escolha === 'jogar') return { ...m, decisao: null, valor: regras.maoDeX.valorJogar };
  return {
    ...m,
    decisao: null,
    resultado: { vencedor: outro(lado), pontos: regras.maoDeX.pontosCorrer, motivo: 'correu', correu: lado },
  };
}

/* ----------------------------- Partida ----------------------------- */

export interface Jogo {
  variante: Variante;
  placar: Record<Lado, number>;
  dador: Lado;
  mao: Mao;
  /** Os pontos da mão atual já foram somados ao placar. */
  contabilizada: boolean;
}

export function novoJogo(variante: Variante, aleatorio: Aleatorio = Math.random): Jogo {
  const placar = { jogador: 0, caio: 0 };
  // O Caio dá as cartas primeiro: o Amarildo começa jogando.
  return { variante, placar, dador: 'caio', mao: novaMao(REGRAS[variante], placar, 'caio', aleatorio), contabilizada: false };
}

/** Soma os pontos da mão terminada (até o limite da partida). */
export function contabilizar(j: Jogo): Jogo {
  const r = j.mao.resultado;
  if (!r || j.contabilizada) return j;
  const alvo = REGRAS[j.variante].pontosParaVencer;
  const placar = { ...j.placar };
  if (r.vencedor) placar[r.vencedor] = Math.min(alvo, placar[r.vencedor] + r.pontos);
  return { ...j, placar, contabilizada: true };
}

export function vencedorDoJogo(j: Jogo): Lado | null {
  const alvo = REGRAS[j.variante].pontosParaVencer;
  if (j.placar.jogador >= alvo) return 'jogador';
  if (j.placar.caio >= alvo) return 'caio';
  return null;
}

/** Distribui a próxima mão; quem dá as cartas alterna. */
export function proximaMao(j: Jogo, aleatorio: Aleatorio = Math.random): Jogo | null {
  if (!j.contabilizada || vencedorDoJogo(j)) return null;
  const dador = outro(j.dador);
  return { ...j, dador, mao: novaMao(REGRAS[j.variante], j.placar, dador, aleatorio), contabilizada: false };
}

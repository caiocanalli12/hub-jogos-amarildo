/* =====================================================================
   UNO 1×1 contra o Caio — regras puras (sem React).
   ===================================================================== */

export type Aleatorio = () => number;
export type Lado = 'jogador' | 'caio';
export type Cor = 'vermelho' | 'amarelo' | 'verde' | 'azul';
export type TipoCarta = 'numero' | 'pular' | 'inverter' | 'mais2' | 'coringa' | 'mais4';

export const CORES: Cor[] = ['vermelho', 'amarelo', 'verde', 'azul'];

export const NOME_COR: Record<Cor, string> = {
  vermelho: 'Vermelho',
  amarelo: 'Amarelo',
  verde: 'Verde',
  azul: 'Azul',
};

export interface Carta {
  id: string;
  tipo: TipoCarta;
  /** null nos coringas. */
  cor: Cor | null;
  /** Só nas cartas de número (0 a 9). */
  numero?: number;
}

export const CARTAS_INICIAIS = 7;

export function outro(lado: Lado): Lado {
  return lado === 'jogador' ? 'caio' : 'jogador';
}

export function ehCoringa(c: Carta): boolean {
  return c.tipo === 'coringa' || c.tipo === 'mais4';
}

/** Baralho de 108 cartas. */
export function criarBaralho(): Carta[] {
  const cartas: Carta[] = [];
  for (const cor of CORES) {
    cartas.push({ id: `${cor}-0`, tipo: 'numero', cor, numero: 0 });
    for (let n = 1; n <= 9; n++) {
      for (const k of [1, 2]) cartas.push({ id: `${cor}-${n}-${k}`, tipo: 'numero', cor, numero: n });
    }
    for (const tipo of ['pular', 'inverter', 'mais2'] as const) {
      for (const k of [1, 2]) cartas.push({ id: `${cor}-${tipo}-${k}`, tipo, cor });
    }
  }
  for (let k = 1; k <= 4; k++) {
    cartas.push({ id: `coringa-${k}`, tipo: 'coringa', cor: null });
    cartas.push({ id: `mais4-${k}`, tipo: 'mais4', cor: null });
  }
  return cartas;
}

export function embaralhar<T>(lista: T[], aleatorio: Aleatorio = Math.random): T[] {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ----------------------------- Estado ----------------------------- */

export interface Estado {
  /** Topo do monte = último item. */
  monte: Carta[];
  /** Topo da pilha = último item. */
  descarte: Carta[];
  /** Cor que vale agora (a da carta do topo, ou a escolhida no coringa). */
  corAtual: Cor;
  maos: Record<Lado, Carta[]>;
  vez: Lado;
  /** Total de +2/+4 acumulado esperando resposta (0 = nada). */
  acumulado: number;
  /** Última carta do acúmulo: depois de um +4 só vale responder com +4. */
  tipoAcumulo: 'mais2' | 'mais4' | null;
  /** Quem comprou uma carta que serve e agora decide: jogar ou passar. */
  comprada: { lado: Lado; cartaId: string } | null;
  /** Já disse "UNO!" nesta reta final. */
  unoDito: Record<Lado, boolean>;
  vencedor: Lado | null;
  /** Quantas vezes o monte foi reembaralhado (para a tela avisar). */
  reembaralhos: number;
}

export function topo(e: Estado): Carta {
  return e.descarte[e.descarte.length - 1];
}

/** Tira n cartas do monte; se ele acabar, reembaralha a pilha (menos o topo). */
function tirar(e: Estado, n: number, aleatorio: Aleatorio): { estado: Estado; cartas: Carta[] } {
  let monte = [...e.monte];
  let descarte = e.descarte;
  let reembaralhos = e.reembaralhos;
  const cartas: Carta[] = [];
  for (let i = 0; i < n; i++) {
    if (monte.length === 0) {
      if (descarte.length <= 1) break; // não tem mais nada para comprar
      const t = descarte[descarte.length - 1];
      monte = embaralhar(descarte.slice(0, -1), aleatorio);
      descarte = [t];
      reembaralhos++;
    }
    cartas.push(monte.pop()!);
  }
  return { estado: { ...e, monte, descarte, reembaralhos }, cartas };
}

export function novaPartida(aleatorio: Aleatorio = Math.random, quemComeca: Lado = 'jogador'): Estado {
  const b = embaralhar(criarBaralho(), aleatorio);
  const jogador = b.splice(0, CARTAS_INICIAIS);
  const caio = b.splice(0, CARTAS_INICIAIS);
  // Vira a primeira carta da mesa; se for especial, vira outra até sair um número.
  const deLado: Carta[] = [];
  let primeira = b.pop()!;
  while (primeira.tipo !== 'numero') {
    deLado.push(primeira);
    primeira = b.pop()!;
  }
  // As especiais viradas voltam para o fundo do monte.
  const monte = [...deLado, ...b];
  return {
    monte,
    descarte: [primeira],
    corAtual: primeira.cor!,
    maos: { jogador, caio },
    vez: quemComeca,
    acumulado: 0,
    tipoAcumulo: null,
    comprada: null,
    unoDito: { jogador: false, caio: false },
    vencedor: null,
    reembaralhos: 0,
  };
}

/* ----------------------------- Validade ----------------------------- */

/** A carta combina com a mesa (ignora de quem é a vez). */
export function cartaServe(e: Estado, c: Carta): boolean {
  if (e.acumulado > 0) {
    if (e.tipoAcumulo === 'mais4') return c.tipo === 'mais4';
    return c.tipo === 'mais2' || c.tipo === 'mais4';
  }
  if (ehCoringa(c)) return true;
  if (c.cor === e.corAtual) return true;
  const t = topo(e);
  if (c.tipo === 'numero') return t.tipo === 'numero' && t.numero === c.numero;
  return c.tipo === t.tipo;
}

/** Este lado pode jogar esta carta agora? */
export function podeJogar(e: Estado, lado: Lado, cartaId: string): boolean {
  if (e.vencedor || e.vez !== lado) return false;
  if (e.comprada && e.comprada.cartaId !== cartaId) return false;
  const c = e.maos[lado].find((x) => x.id === cartaId);
  return !!c && cartaServe(e, c);
}

export function cartasJogaveis(e: Estado, lado: Lado): Carta[] {
  return e.maos[lado].filter((c) => podeJogar(e, lado, c.id));
}

/** Pode comprar: há acúmulo para pagar, ou nenhuma carta serve. */
export function podeComprar(e: Estado, lado: Lado): boolean {
  if (e.vencedor || e.vez !== lado || e.comprada) return false;
  return e.acumulado > 0 || cartasJogaveis(e, lado).length === 0;
}

/* ----------------------------- Jogadas ----------------------------- */

/**
 * Joga uma carta. Coringas precisam da cor escolhida.
 * Devolve null se a jogada não vale.
 */
export function jogar(e: Estado, lado: Lado, cartaId: string, corEscolhida?: Cor): Estado | null {
  if (!podeJogar(e, lado, cartaId)) return null;
  const carta = e.maos[lado].find((c) => c.id === cartaId)!;
  if (ehCoringa(carta) && !corEscolhida) return null;

  const mao = e.maos[lado].filter((c) => c.id !== cartaId);
  let novo: Estado = {
    ...e,
    descarte: [...e.descarte, carta],
    corAtual: ehCoringa(carta) ? corEscolhida! : carta.cor!,
    maos: { ...e.maos, [lado]: mao },
    comprada: null,
  };

  if (mao.length === 0) return { ...novo, vencedor: lado };

  switch (carta.tipo) {
    case 'pular':
    case 'inverter':
      // Com 2 jogadores, Inverter funciona como Pular: quem jogou, joga de novo.
      novo = { ...novo, vez: lado };
      break;
    case 'mais2':
    case 'mais4':
      novo = { ...novo, acumulado: e.acumulado + (carta.tipo === 'mais2' ? 2 : 4), tipoAcumulo: carta.tipo, vez: outro(lado) };
      break;
    default:
      novo = { ...novo, vez: outro(lado) };
  }
  return novo;
}

export interface ResultadoCompra {
  estado: Estado;
  /** Cartas que entraram na mão. */
  cartas: Carta[];
  /** Foi o pagamento de um acúmulo (+2/+4)? */
  pagouAcumulo: boolean;
}

/**
 * Compra do monte:
 * - com acúmulo: compra o total e perde a vez;
 * - sem acúmulo: compra 1. Se servir, o mesmo lado decide (jogar ou passar); se não, passa a vez.
 */
export function comprar(e: Estado, lado: Lado, aleatorio: Aleatorio = Math.random): ResultadoCompra | null {
  if (!podeComprar(e, lado)) return null;
  const quantas = e.acumulado > 0 ? e.acumulado : 1;
  const r = tirar(e, quantas, aleatorio);
  let novo: Estado = {
    ...r.estado,
    maos: { ...r.estado.maos, [lado]: [...r.estado.maos[lado], ...r.cartas] },
    unoDito: { ...r.estado.unoDito, [lado]: false },
  };
  if (e.acumulado > 0) {
    novo = { ...novo, acumulado: 0, tipoAcumulo: null, vez: outro(lado) };
    return { estado: novo, cartas: r.cartas, pagouAcumulo: true };
  }
  const c = r.cartas[0];
  if (c && cartaServe(novo, c)) novo = { ...novo, comprada: { lado, cartaId: c.id } };
  else novo = { ...novo, vez: outro(lado) };
  return { estado: novo, cartas: r.cartas, pagouAcumulo: false };
}

/** Depois de comprar uma carta que serve, escolhe não jogar. */
export function passar(e: Estado, lado: Lado): Estado | null {
  if (e.vencedor || e.vez !== lado || e.comprada?.lado !== lado) return null;
  return { ...e, comprada: null, vez: outro(lado) };
}

/* ----------------------------- UNO! ----------------------------- */

/** Pode dizer UNO agora: com 2 cartas (antes de jogar a penúltima) ou já com 1. */
export function podeDizerUno(e: Estado, lado: Lado): boolean {
  if (e.vencedor || e.unoDito[lado]) return false;
  const n = e.maos[lado].length;
  if (n === 1) return true;
  return n === 2 && e.vez === lado && cartasJogaveis(e, lado).length > 0;
}

export function dizerUno(e: Estado, lado: Lado): Estado | null {
  if (!podeDizerUno(e, lado)) return null;
  return { ...e, unoDito: { ...e.unoDito, [lado]: true } };
}

/** Ficou com 1 carta e não disse UNO? */
export function esqueceuUno(e: Estado, lado: Lado): boolean {
  return !e.vencedor && e.maos[lado].length === 1 && !e.unoDito[lado];
}

export const MULTA_UNO = 2;

/** Multa por esquecer o UNO: compra 2 (não muda a vez). */
export function multarUno(e: Estado, lado: Lado, aleatorio: Aleatorio = Math.random): ResultadoCompra | null {
  if (!esqueceuUno(e, lado)) return null;
  const r = tirar(e, MULTA_UNO, aleatorio);
  const estado: Estado = {
    ...r.estado,
    maos: { ...r.estado.maos, [lado]: [...r.estado.maos[lado], ...r.cartas] },
    unoDito: { ...r.estado.unoDito, [lado]: false },
  };
  return { estado, cartas: r.cartas, pagouAcumulo: false };
}

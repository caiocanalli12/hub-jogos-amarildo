/* =====================================================================
   Bot Caio do Uno.
   - Quando o Amarildo tem poucas cartas, prefere descartar cartas de ação.
   - No coringa, escolhe a cor que mais tem na mão.
   - Guarda o +4 para emergências.
   ===================================================================== */
import { CORES, cartasJogaveis, ehCoringa, podeComprar, type Aleatorio, type Carta, type Cor, type Estado } from './logic';

export type AcaoCaio = { tipo: 'jogar'; cartaId: string; cor?: Cor } | { tipo: 'comprar' } | { tipo: 'passar' };

/** O Amarildo está perto de ganhar? */
export const POUCAS_CARTAS = 3;

/** Cor que o Caio mais tem (sem contar a carta que vai sair). */
export function corPreferida(mao: Carta[], semId?: string, aleatorio: Aleatorio = Math.random): Cor {
  const conta: Record<Cor, number> = { vermelho: 0, amarelo: 0, verde: 0, azul: 0 };
  for (const c of mao) if (c.cor && c.id !== semId) conta[c.cor]++;
  const max = Math.max(...CORES.map((c) => conta[c]));
  if (max === 0) return CORES[Math.floor(aleatorio() * CORES.length)];
  return CORES.find((c) => conta[c] === max)!;
}

function valorDaAcao(c: Carta): number {
  if (c.tipo === 'mais2') return 3;
  if (c.tipo === 'pular' || c.tipo === 'inverter') return 2;
  return 0;
}

/** Escolhe a carta a jogar entre as que servem. */
export function escolherCarta(e: Estado, aleatorio: Aleatorio = Math.random): Carta | null {
  const jogaveis = cartasJogaveis(e, 'caio');
  if (jogaveis.length === 0) return null;
  const mao = e.maos.caio;

  // Respondendo a um acúmulo: +2 antes do +4.
  if (e.acumulado > 0) return jogaveis.find((c) => c.tipo === 'mais2') ?? jogaveis[0];

  const coloridas = jogaveis.filter((c) => !ehCoringa(c));
  const coringas = jogaveis.filter((c) => c.tipo === 'coringa');
  const mais4 = jogaveis.filter((c) => c.tipo === 'mais4');
  const perigo = e.maos.jogador.length <= POUCAS_CARTAS;

  if (coloridas.length > 0) {
    const preferida = corPreferida(mao);
    const ordenadas = [...coloridas].sort((a, b) => {
      // Com o Amarildo perto de ganhar, ações primeiro; senão, guarda as ações.
      const acao = perigo ? valorDaAcao(b) - valorDaAcao(a) : valorDaAcao(a) - valorDaAcao(b);
      if (acao !== 0) return acao;
      // Joga na cor que mais tem (assim continua tendo o que jogar)…
      const cor = Number(b.cor === preferida) - Number(a.cor === preferida);
      if (cor !== 0) return cor;
      // …e solta os números altos primeiro.
      return (b.numero ?? 0) - (a.numero ?? 0);
    });
    // No perigo, se só tiver números, o +4 é a emergência.
    if (perigo && e.maos.jogador.length <= 2 && valorDaAcao(ordenadas[0]) === 0 && mais4.length > 0) return mais4[0];
    // Um toque de imprevisto: às vezes não segue a ordem à risca.
    if (!perigo && ordenadas.length > 1 && aleatorio() < 0.15) return ordenadas[1];
    return ordenadas[0];
  }
  if (coringas.length > 0) return coringas[0];
  return mais4[0] ?? null;
}

/** O que o Caio faz agora (null = não é a vez dele). */
export function decidirAcao(e: Estado, aleatorio: Aleatorio = Math.random): AcaoCaio | null {
  if (e.vencedor || e.vez !== 'caio') return null;

  // Comprou uma carta que serve: joga, a não ser que seja um +4 fora de emergência.
  if (e.comprada?.lado === 'caio') {
    const c = e.maos.caio.find((x) => x.id === e.comprada!.cartaId)!;
    if (c.tipo === 'mais4' && e.maos.jogador.length > POUCAS_CARTAS) return { tipo: 'passar' };
    return { tipo: 'jogar', cartaId: c.id, cor: ehCoringa(c) ? corPreferida(e.maos.caio, c.id, aleatorio) : undefined };
  }

  const c = escolherCarta(e, aleatorio);
  if (!c) return podeComprar(e, 'caio') ? { tipo: 'comprar' } : null;
  return { tipo: 'jogar', cartaId: c.id, cor: ehCoringa(c) ? corPreferida(e.maos.caio, c.id, aleatorio) : undefined };
}

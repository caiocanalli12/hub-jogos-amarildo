export type TemaFoto = 'paisagens' | 'animais' | 'carros' | 'cidades';

export const NOMES_TEMA: Record<TemaFoto, string> = {
  paisagens: 'Paisagens',
  animais: 'Animais',
  carros: 'Carros e Motos',
  cidades: 'Cidades',
};

export const TEMAS_FOTO = Object.keys(NOMES_TEMA) as TemaFoto[];

export interface Foto {
  url: string;
  /** Créditos do Unsplash (só nas fotos de lá). */
  autor?: string;
  autorUrl?: string;
  fotoUrl?: string;
  /** true = foto reserva do Amarildo (a API falhou). */
  reserva: boolean;
}

/** Se a busca falhar, o quebra-cabeça é com o Amarildo. */
export const FOTO_RESERVA: Foto = { url: '/img/pai.webp', reserva: true };

export const MENSAGEM_RESERVA = 'Hoje o quebra-cabeça é com o Amarildo!';

export function sortearTemaFoto(aleatorio: () => number = Math.random): TemaFoto {
  return TEMAS_FOTO[Math.floor(aleatorio() * TEMAS_FOTO.length)];
}

function comTempoLimite<T>(promessa: Promise<T>, ms: number, mensagem: string): Promise<T> {
  return new Promise<T>((ok, erro) => {
    const t = window.setTimeout(() => erro(new Error(mensagem)), ms);
    promessa.then(
      (v) => {
        window.clearTimeout(t);
        ok(v);
      },
      (e) => {
        window.clearTimeout(t);
        erro(e);
      },
    );
  });
}

/** Baixa a imagem antes de montar as peças, para não aparecer em pedaços. */
export function carregarImagem(url: string): Promise<void> {
  return comTempoLimite(
    new Promise<void>((ok, erro) => {
      const img = new Image();
      img.onload = () => ok();
      img.onerror = () => erro(new Error('A imagem não carregou.'));
      img.src = url;
    }),
    20000,
    'A imagem demorou demais.',
  );
}

/** Pede uma foto ao nosso servidor (a chave do Unsplash nunca passa pelo navegador). */
export async function buscarFoto(tema: TemaFoto): Promise<Foto> {
  const r = await comTempoLimite(fetch(`/api/foto?tema=${tema}`, { cache: 'no-store' }), 12000, 'A busca demorou demais.');
  if (!r.ok) throw new Error(`Erro ${r.status}`);
  const d = (await r.json()) as Partial<Record<'url' | 'autor' | 'autorUrl' | 'fotoUrl', unknown>>;
  if (typeof d.url !== 'string' || typeof d.autor !== 'string' || typeof d.autorUrl !== 'string' || typeof d.fotoUrl !== 'string') {
    throw new Error('Resposta inesperada.');
  }
  await carregarImagem(d.url);
  return { url: d.url, autor: d.autor, autorUrl: d.autorUrl, fotoUrl: d.fotoUrl, reserva: false };
}

/** Foto do tema ou, se algo falhar, a foto do Amarildo. Nunca lança erro. */
export async function fotoOuReserva(tema: TemaFoto): Promise<Foto> {
  try {
    return await buscarFoto(tema);
  } catch {
    try {
      await carregarImagem(FOTO_RESERVA.url);
    } catch {
      /* mesmo assim usa: é um arquivo local */
    }
    return FOTO_RESERVA;
  }
}

/* Função serverless (Vercel) que busca uma foto aleatória no Unsplash.
   A chave UNSPLASH_ACCESS_KEY fica SOMENTE aqui, no servidor: nunca vai para o navegador.
   No `npm run dev`, o vite.config.ts chama este mesmo handler (middleware). */
import type { IncomingMessage, ServerResponse } from 'node:http';

export type TemaFoto = 'paisagens' | 'animais' | 'carros' | 'cidades';

const TERMOS: Record<TemaFoto, string[]> = {
  paisagens: ['landscape nature'],
  animais: ['animals wildlife'],
  carros: ['classic car', 'motorcycle'],
  cidades: ['city landmark'],
};

const UTM = 'utm_source=hub_de_jogos_amarildo&utm_medium=referral';
const API = 'https://api.unsplash.com/photos/random';

export interface RespostaFoto {
  status: number;
  corpo: Record<string, unknown>;
}

export function ehTema(valor: unknown): valor is TemaFoto {
  return typeof valor === 'string' && Object.prototype.hasOwnProperty.call(TERMOS, valor);
}

/** "carros" sorteia entre carro clássico e moto; os outros têm um termo só. */
export function escolherTermo(tema: TemaFoto, aleatorio: () => number = Math.random): string {
  const termos = TERMOS[tema];
  return termos[Math.floor(aleatorio() * termos.length)];
}

/** Acrescenta parâmetros a uma URL que pode ou não ter "?" . */
function comParametros(url: string, parametros: string): string {
  return url + (url.includes('?') ? '&' : '?') + parametros;
}

function texto(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null;
}

/** Faz o trabalho todo (sem depender de Node/Vercel, para ser fácil de testar). */
export async function buscarFoto(
  tema: TemaFoto,
  chave: string | undefined,
  opcoes: { aleatorio?: () => number; buscar?: typeof fetch } = {},
): Promise<RespostaFoto> {
  const { aleatorio = Math.random, buscar = fetch } = opcoes;
  if (!chave) return { status: 502, corpo: { erro: 'Chave do Unsplash não configurada.' } };

  const cabecalhos = { Authorization: `Client-ID ${chave}`, 'Accept-Version': 'v1' };
  const parametros = new URLSearchParams({
    query: escolherTermo(tema, aleatorio),
    orientation: 'landscape',
    content_filter: 'high',
  });

  try {
    const r = await buscar(`${API}?${parametros}`, { headers: cabecalhos, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return { status: 502, corpo: { erro: `O Unsplash respondeu ${r.status}.` } };

    const foto = (await r.json()) as {
      urls?: { raw?: unknown };
      user?: { name?: unknown; links?: { html?: unknown } };
      links?: { html?: unknown; download_location?: unknown };
    };
    const raw = texto(foto.urls?.raw);
    const autor = texto(foto.user?.name);
    const autorHtml = texto(foto.user?.links?.html);
    const fotoHtml = texto(foto.links?.html);
    if (!raw || !autor || !autorHtml || !fotoHtml) return { status: 502, corpo: { erro: 'Resposta inesperada do Unsplash.' } };

    // Diretriz do Unsplash: avisar que a foto foi usada. Dispara sem esperar a resposta.
    const download = texto(foto.links?.download_location);
    if (download) void buscar(download, { headers: cabecalhos, signal: AbortSignal.timeout(8000) }).catch(() => undefined);

    return {
      status: 200,
      corpo: {
        url: comParametros(raw, 'w=1500&h=1000&fit=crop&q=80'), // 3:2
        autor,
        autorUrl: comParametros(autorHtml, UTM),
        fotoUrl: comParametros(fotoHtml, UTM),
        tema,
      },
    };
  } catch {
    return { status: 502, corpo: { erro: 'Não foi possível buscar a foto agora.' } };
  }
}

function responder(res: ServerResponse, { status, corpo }: RespostaFoto) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(corpo));
}

/** GET /api/foto?tema=paisagens|animais|carros|cidades */
export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return responder(res, { status: 405, corpo: { erro: 'Use GET.' } });
  }
  const tema = new URL(req.url ?? '/', 'http://localhost').searchParams.get('tema');
  if (!ehTema(tema)) return responder(res, { status: 400, corpo: { erro: 'Tema inválido.' } });

  const resposta = await buscarFoto(tema, process.env.UNSPLASH_ACCESS_KEY);
  // Dá um instante para o aviso de download sair antes de a função serverless "congelar".
  if (resposta.status === 200) await new Promise((ok) => setTimeout(ok, 250));
  responder(res, resposta);
}

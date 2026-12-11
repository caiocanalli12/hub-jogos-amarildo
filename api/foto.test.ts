// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { buscarFoto, ehTema, escolherTermo } from './foto';

const FOTO = {
  urls: { raw: 'https://images.unsplash.com/photo-1?ixid=abc' },
  user: { name: 'Maria Silva', links: { html: 'https://unsplash.com/@maria' } },
  links: { html: 'https://unsplash.com/photos/xyz', download_location: 'https://api.unsplash.com/photos/xyz/download?ixid=abc' },
};

const resposta = (corpo: unknown, ok = true, status = 200) => ({ ok, status, json: async () => corpo }) as Response;

describe('escolherTermo', () => {
  it('usa o termo certo de cada tema', () => {
    expect(escolherTermo('paisagens')).toBe('landscape nature');
    expect(escolherTermo('animais')).toBe('animals wildlife');
    expect(escolherTermo('cidades')).toBe('city landmark');
  });
  it('carros sorteia entre carro clássico e moto', () => {
    expect(escolherTermo('carros', () => 0)).toBe('classic car');
    expect(escolherTermo('carros', () => 0.99)).toBe('motorcycle');
  });
  it('só aceita os 4 temas', () => {
    expect(ehTema('animais')).toBe(true);
    expect(ehTema('toString')).toBe(false);
    expect(ehTema(null)).toBe(false);
  });
});

describe('buscarFoto', () => {
  it('chama o Unsplash com a chave e os parâmetros certos e devolve os créditos', async () => {
    const buscar = vi.fn(async () => resposta(FOTO));
    const r = await buscarFoto('animais', 'CHAVE-TESTE', { buscar: buscar as unknown as typeof fetch });
    expect(r.status).toBe(200);

    const [url, init] = buscar.mock.calls[0] as unknown as [string, RequestInit];
    const u = new URL(url);
    expect(u.origin + u.pathname).toBe('https://api.unsplash.com/photos/random');
    expect(u.searchParams.get('query')).toBe('animals wildlife');
    expect(u.searchParams.get('orientation')).toBe('landscape');
    expect(u.searchParams.get('content_filter')).toBe('high');
    expect(init.headers).toMatchObject({ Authorization: 'Client-ID CHAVE-TESTE', 'Accept-Version': 'v1' });

    expect(r.corpo.url).toBe('https://images.unsplash.com/photo-1?ixid=abc&w=1500&h=1000&fit=crop&q=80');
    expect(r.corpo.autor).toBe('Maria Silva');
    expect(r.corpo.autorUrl).toBe('https://unsplash.com/@maria?utm_source=hub_de_jogos_amarildo&utm_medium=referral');
    expect(r.corpo.fotoUrl).toBe('https://unsplash.com/photos/xyz?utm_source=hub_de_jogos_amarildo&utm_medium=referral');
    expect(r.corpo.tema).toBe('animais');
    // A chave nunca aparece na resposta.
    expect(JSON.stringify(r.corpo)).not.toContain('CHAVE-TESTE');
  });

  it('avisa o Unsplash do download (sem esperar a resposta)', async () => {
    const buscar = vi.fn(async (url: string) => (url.includes('/download') ? new Promise<Response>(() => undefined) : resposta(FOTO)));
    const r = await buscarFoto('cidades', 'K', { buscar: buscar as unknown as typeof fetch });
    expect(r.status).toBe(200); // terminou mesmo com o download pendente
    const chamadas = buscar.mock.calls.map((c) => (c as unknown as [string, RequestInit])[0]);
    expect(chamadas[1]).toBe('https://api.unsplash.com/photos/xyz/download?ixid=abc');
    expect((buscar.mock.calls[1] as unknown as [string, RequestInit])[1].headers).toMatchObject({ Authorization: 'Client-ID K' });
  });

  it('responde 502 sem chave, com erro do Unsplash, com resposta estranha ou com falha de rede', async () => {
    expect((await buscarFoto('animais', undefined)).status).toBe(502);
    expect((await buscarFoto('animais', '')).status).toBe(502);
    const limite = vi.fn(async () => resposta({}, false, 403));
    expect((await buscarFoto('animais', 'K', { buscar: limite as unknown as typeof fetch })).status).toBe(502);
    const estranha = vi.fn(async () => resposta({ urls: {} }));
    expect((await buscarFoto('animais', 'K', { buscar: estranha as unknown as typeof fetch })).status).toBe(502);
    const semRede = vi.fn(async () => {
      throw new Error('offline');
    });
    const r = await buscarFoto('animais', 'K', { buscar: semRede as unknown as typeof fetch });
    expect(r.status).toBe(502);
    expect(typeof r.corpo.erro).toBe('string');
  });
});

// Script de uso único: gera public/img/pai.webp e os favicons a partir de arte-original/pai.png.
// O sharp NÃO é dependência do app. Para rodar de novo:
//   npx -p sharp node scripts/gerar-imagens.mjs   (ou instale o sharp numa pasta temporária)
import sharp from 'sharp';
import fs from 'node:fs';

const src = 'arte-original/pai.png';
// Corta a área transparente de cima; a base (tronco cortado) continua na borda de baixo.
const trimmed = await sharp(src).trim({ threshold: 1 }).toBuffer();
let q = 82;
let buf;
do {
  buf = await sharp(trimmed).resize({ height: 800 }).webp({ quality: q, alphaQuality: 90, effort: 6 }).toBuffer();
  q -= 4;
} while (buf.length > 145_000 && q > 40);
fs.writeFileSync('public/img/pai.webp', buf);

// Favicon: recorte quadrado da cabeça (coordenadas do original 1752×2336).
const cabeca = { left: 560, top: 320, width: 840, height: 840 };
for (const s of [32, 64]) {
  await sharp(src).extract(cabeca).resize(s, s).png({ compressionLevel: 9 }).toFile(`public/favicon-${s}.png`);
}

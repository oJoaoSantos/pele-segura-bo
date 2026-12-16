// Gera os ícones PNG (gota com visto) sem dependências: node scripts/gerar-icones.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const TEAL = [0x17, 0x60, 0x5e], MINT = [0xcd, 0xeb, 0xe6];

// Contorno da metade direita da gota (curva de Bézier do SVG), em unidades 0–46.
const bez = [];
for (let i = 0; i <= 400; i++) {
  const t = i / 400, u = 1 - t;
  const x = u ** 3 * 23 + 3 * u * u * t * 28 + 3 * u * t * t * 32 + t ** 3 * 32;
  const y = u ** 3 * 9 + 3 * u * u * t * 16 + 3 * u * t * t * 21 + t ** 3 * 26;
  bez.push([x, y]);
}
function meiaLargura(y) {
  for (let i = 1; i < bez.length; i++) if (bez[i][1] >= y) return bez[i][0] - 23;
  return 9;
}
function naGota(x, y) {
  if (y < 9) return false;
  if (y >= 26) return (x - 23) ** 2 + (y - 26) ** 2 <= 81;
  return Math.abs(x - 23) <= meiaLargura(y);
}
function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
const noVisto = (x, y) => Math.min(distSeg(x, y, 19, 27, 22, 30), distSeg(x, y, 22, 30, 28, 23)) <= 1.5;
function noQuadrado(x, y, r) {
  const cx = Math.min(Math.max(x, r), 46 - r), cy = Math.min(Math.max(y, r), 46 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

function cor(x, y, mascaravel) {
  // Versão mascarável: fundo total e desenho reduzido à zona segura (80%).
  if (mascaravel) { x = 23 + (x - 23) / 0.8; y = 23 + (y - 23) / 0.8; }
  else if (!noQuadrado(x, y, 12)) return null;
  if (naGota(x, y)) return noVisto(x, y) ? TEAL : MINT;
  return TEAL;
}

function png(tam, mascaravel) {
  const ss = 4, linhas = [];
  for (let py = 0; py < tam; py++) {
    const l = Buffer.alloc(1 + tam * 4);
    for (let px = 0; px < tam; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
        const c = cor(((px + (sx + 0.5) / ss) / tam) * 46, ((py + (sy + 0.5) / ss) / tam) * 46, mascaravel);
        if (c) { r += c[0]; g += c[1]; b += c[2]; a++; }
      }
      const o = 1 + px * 4;
      if (a) { l[o] = r / a; l[o + 1] = g / a; l[o + 2] = b / a; }
      l[o + 3] = Math.round((a / (ss * ss)) * 255);
    }
    linhas.push(l);
  }
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = (buf) => { let c = -1; for (const b of buf) c = crcT[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const bloco = (tipo, dados) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(dados.length);
    const td = Buffer.concat([Buffer.from(tipo), dados]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(tam, 0); ihdr.writeUInt32BE(tam, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr), bloco('IDAT', deflateSync(Buffer.concat(linhas))), bloco('IEND', Buffer.alloc(0)),
  ]);
}

const dir = new URL('../icons/', import.meta.url);
writeFileSync(new URL('icon-192.png', dir), png(192, false));
writeFileSync(new URL('icon-512.png', dir), png(512, false));
writeFileSync(new URL('icon-maskable-512.png', dir), png(512, true));
writeFileSync(new URL('apple-touch-icon.png', dir), png(180, true));
console.log('Ícones gerados em icons/');

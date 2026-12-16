// Gera o QR Code da app: node scripts/gerar-qr.mjs [url] [pasta]
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { resolve } from 'node:path';
import { gerarQR, lerQR } from './qr.mjs';

const URL_APP = process.argv[2] ?? 'https://ojoaosantos.github.io/pele-segura-bo/';
const PASTA = resolve(process.argv[3] ?? '../QR_Code');
const TEAL = '#17605e', INK = '#0f3433';
const MARGEM = 4; // zona de silêncio obrigatória (4 módulos)

const qr = gerarQR(URL_APP, 'Q');
const v = lerQR(qr.modulos);
if (v.texto !== URL_APP || !v.sindromesOK || v.distanciaFormato !== 0) {
  console.error('Verificação falhou:', v);
  process.exit(1);
}

// Caminho SVG com um retângulo por sequência horizontal de módulos escuros.
function caminho(m, ox, oy, t) {
  let d = '';
  m.forEach((linha, y) => {
    for (let x = 0; x < linha.length; x++) {
      if (!linha[x]) continue;
      let w = 1;
      while (linha[x + w]) w++;
      d += `M${ox + x * t} ${oy + y * t}h${w * t}v${t}h${-w * t}z`;
      x += w - 1;
    }
  });
  return d;
}

// 1) SVG simples (para imprimir em qualquer tamanho)
const lado = qr.n + 2 * MARGEM;
const svgSimples = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}" shape-rendering="crispEdges">
<title>QR Code: ${URL_APP}</title><rect width="${lado}" height="${lado}" fill="#fff"/>
<path fill="${INK}" d="${caminho(qr.modulos, MARGEM, MARGEM, 1)}"/></svg>\n`;

// 2) Cartão SVG (logótipo, título, QR e endereço), formato A6 vertical 105×148
const W = 1050, H = 1480, t = Math.floor(760 / lado), qrPx = t * lado, qx = (W - qrPx) / 2, qy = 390;
const logo = `<g transform="translate(${W / 2 - 60} 60) scale(2.6)"><rect width="46" height="46" rx="12" fill="${TEAL}"/><path d="M23 9c5 7 9 12 9 17a9 9 0 0 1-18 0c0-5 4-10 9-17z" fill="#cdebe6"/><path d="M19 27l3 3 6-7" stroke="${TEAL}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const cartao = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="105mm" height="148mm">
<title>Pele Segura BO · QR Code</title>
<style>.a{font-family:Anton,Impact,'Arial Narrow',sans-serif}.b{font-family:'Atkinson Hyperlegible',Verdana,Arial,sans-serif}</style>
<rect width="${W}" height="${H}" rx="40" fill="#dff1ee"/>
${logo}
<text class="a" x="${W / 2}" y="260" font-size="64" fill="${TEAL}" text-anchor="middle">Pele Segura BO</text>
<text class="b" x="${W / 2}" y="310" font-size="30" fill="#4d6b69" text-anchor="middle">O antissético certo, no local certo, no tempo certo</text>
<rect x="${qx - 20}" y="${qy - 20}" width="${qrPx + 40}" height="${qrPx + 40}" rx="28" fill="#fff"/>
<path fill="${INK}" shape-rendering="crispEdges" d="${caminho(qr.modulos, qx + MARGEM * t, qy + MARGEM * t, t)}"/>
<text class="b" x="${W / 2}" y="${qy + qrPx + 90}" font-size="38" font-weight="700" fill="${INK}" text-anchor="middle">Aponte a câmara para abrir a app</text>
<text class="b" x="${W / 2}" y="${qy + qrPx + 145}" font-size="30" fill="#4d6b69" text-anchor="middle">${URL_APP.replace(/^https:\/\//, '')}</text>
<text class="b" x="${W / 2}" y="${H - 70}" font-size="24" fill="#4d6b69" text-anchor="middle">Projeto PPCIACS · Não substitui o protocolo do serviço, a LVSC nem o RCM</text>
</svg>\n`;

// 3) PNG (1200 px aprox., para diapositivos e documentos)
function png(m, escala) {
  const tam = (m.length + 2 * MARGEM) * escala;
  const linhas = [];
  for (let py = 0; py < tam; py++) {
    const l = Buffer.alloc(1 + tam);
    const y = Math.floor(py / escala) - MARGEM;
    for (let px = 0; px < tam; px++) {
      const x = Math.floor(px / escala) - MARGEM;
      l[1 + px] = m[y]?.[x] ? 0x0f : 0xff;
    }
    linhas.push(l);
  }
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const bloco = (tipo, d) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(d.length);
    const td = Buffer.concat([Buffer.from(tipo), d]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(tam, 0); ihdr.writeUInt32BE(tam, 4); ihdr[8] = 8; ihdr[9] = 0; // escala de cinzentos
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr), bloco('IDAT', deflateSync(Buffer.concat(linhas))), bloco('IEND', Buffer.alloc(0))]);
}

mkdirSync(PASTA, { recursive: true });
writeFileSync(resolve(PASTA, 'QR_Pele_Segura_BO.svg'), svgSimples);
writeFileSync(resolve(PASTA, 'QR_Pele_Segura_BO.png'), png(qr.modulos, Math.ceil(1200 / lado)));
writeFileSync(resolve(PASTA, 'Cartao_QR_Pele_Segura_BO.svg'), cartao);
console.log(`QR v${qr.versao}-${qr.nivel}, máscara ${qr.mascara}, ${qr.n}×${qr.n} módulos`);
console.log(`Verificado: "${v.texto}" · síndromes RS a zero · formato sem erros`);
console.log(`Ficheiros em ${PASTA}`);

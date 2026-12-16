// Gerador de QR Code sem dependências (ISO/IEC 18004), modo byte, versões 1–10.
// Também tem um leitor simples (lerQR) para verificar o resultado.

const NIVEIS = { L: { i: 0, f: 1 }, M: { i: 1, f: 0 }, Q: { i: 2, f: 3 }, H: { i: 3, f: 2 } };
// Por versão (índice 1–10): codewords de correção por bloco e n.º de blocos.
const ECC_POR_BLOCO = [
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18],
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26],
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24],
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28],
];
const N_BLOCOS = [
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4],
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5],
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8],
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8],
];

function modulosDados(v) {
  let r = (16 * v + 128) * v + 64;
  if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
  return r;
}
const codewordsDados = (v, n) => Math.floor(modulosDados(v) / 8) - ECC_POR_BLOCO[n][v] * N_BLOCOS[n][v];

// --- Aritmética em GF(256) e Reed-Solomon ------------------------------------
function gfMul(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; }
  return z & 0xff;
}
function rsDivisor(grau) {
  const r = new Array(grau).fill(0); r[grau - 1] = 1;
  let raiz = 1;
  for (let i = 0; i < grau; i++) {
    for (let j = 0; j < r.length; j++) { r[j] = gfMul(r[j], raiz); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
    raiz = gfMul(raiz, 0x02);
  }
  return r;
}
function rsResto(dados, div) {
  const r = new Array(div.length).fill(0);
  for (const b of dados) {
    const f = b ^ r.shift(); r.push(0);
    div.forEach((c, i) => { r[i] ^= gfMul(c, f); });
  }
  return r;
}

// --- Matriz ------------------------------------------------------------------
function posicoesAlinhamento(v) {
  if (v === 1) return [];
  const n = Math.floor(v / 7) + 2;
  const passo = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2;
  const r = [6];
  for (let p = v * 4 + 17 - 7; r.length < n; p -= passo) r.splice(1, 0, p);
  return r;
}

const MASCARAS = [
  (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

export function bitsFormato(nivel, mascara) {
  const d = (NIVEIS[nivel].f << 3) | mascara;
  let r = d;
  for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
  return ((d << 10) | r) ^ 0x5412;
}

/** Estrutura base (padrões fixos) de uma versão: módulos, máscara de função. */
export function estrutura(v) {
  const n = v * 4 + 17;
  const m = Array.from({ length: n }, () => new Array(n).fill(false));
  const f = Array.from({ length: n }, () => new Array(n).fill(false));
  const set = (x, y, b) => { m[y][x] = b; f[y][x] = true; };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const localizador = (cx, cy) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
      if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4);
    }
  };
  localizador(3, 3); localizador(n - 4, 3); localizador(3, n - 4);
  const al = posicoesAlinhamento(v);
  al.forEach((a, i) => al.forEach((b, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  // Reservar a zona do formato (preenchida depois) e o módulo escuro.
  for (let i = 0; i < 9; i++) { if (!f[8][i]) set(i, 8, false); if (!f[i][8]) set(8, i, false); }
  for (let i = 0; i < 8; i++) { set(n - 1 - i, 8, false); set(8, n - 1 - i, false); }
  set(8, n - 8, true);
  if (v >= 7) {
    let r = v;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const bits = (v << 12) | r;
    for (let i = 0; i < 18; i++) {
      const b = ((bits >>> i) & 1) === 1, a = n - 11 + (i % 3), c = Math.floor(i / 3);
      set(a, c, b); set(c, a, b);
    }
  }
  return { n, m, f };
}

function desenharFormato(m, n, nivel, mascara) {
  const bits = bitsFormato(nivel, mascara);
  const b = (i) => ((bits >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) m[i][8] = b(i);
  m[7][8] = b(6); m[8][8] = b(7); m[8][7] = b(8);
  for (let i = 9; i < 15; i++) m[8][14 - i] = b(i);
  for (let i = 0; i < 8; i++) m[8][n - 1 - i] = b(i);
  for (let i = 8; i < 15; i++) m[n - 15 + i][8] = b(i);
  m[n - 8][8] = true;
}

/** Ordem de leitura (zigue-zague) dos módulos de dados. */
export function ordemDados(n, f) {
  const ordem = [];
  for (let dir = n - 1; dir >= 1; dir -= 2) {
    if (dir === 6) dir = 5;
    for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) {
      const x = dir - j, subir = ((dir + 1) & 2) === 0, y = subir ? n - 1 - k : k;
      if (!f[y][x]) ordem.push([x, y]);
    }
  }
  return ordem;
}

function penalizacao(m, n) {
  let p = 0;
  const linhas = [...m, ...m[0].map((_, x) => m.map((l) => l[x]))];
  for (const l of linhas) {
    let corrida = 1;
    for (let i = 1; i <= n; i++) {
      if (i < n && l[i] === l[i - 1]) corrida++;
      else { if (corrida >= 5) p += 3 + corrida - 5; corrida = 1; }
    }
    const s = l.map((b) => (b ? 1 : 0)).join('');
    for (const pad of ['10111010000', '00001011101']) for (let i = s.indexOf(pad); i !== -1; i = s.indexOf(pad, i + 1)) p += 40;
  }
  for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) {
    const c = m[y][x];
    if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3;
  }
  const escuros = m.flat().filter(Boolean).length;
  p += Math.floor(Math.abs(escuros * 20 - n * n * 10) / (n * n)) * 10;
  return p;
}

/** Codifica texto (UTF-8, modo byte). Devolve {versao, nivel, mascara, n, modulos}. */
export function gerarQR(texto, nivel = 'Q') {
  const bytes = [...new TextEncoder().encode(texto)];
  const ni = NIVEIS[nivel].i;
  let v = 1;
  while (v <= 10 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > codewordsDados(v, ni) * 8) v++;
  if (v > 10) throw new Error('Texto demasiado longo para versões 1–10');
  const cap = codewordsDados(v, ni) * 8;

  const bits = [];
  const por = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  por(0b0100, 4); por(bytes.length, v < 10 ? 8 : 16); bytes.forEach((b) => por(b, 8));
  por(0, Math.min(4, cap - bits.length));
  por(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) por(pad, 8);
  const dados = [];
  for (let i = 0; i < bits.length; i += 8) dados.push(parseInt(bits.slice(i, i + 8).join(''), 2));

  // Blocos, correção de erros e intercalação.
  const nb = N_BLOCOS[ni][v], ecc = ECC_POR_BLOCO[ni][v];
  const total = Math.floor(modulosDados(v) / 8), curtos = nb - (total % nb), lenCurto = Math.floor(total / nb);
  const div = rsDivisor(ecc), blocos = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const d = dados.slice(k, k + lenCurto - ecc + (i < curtos ? 0 : 1));
    k += d.length;
    const e = rsResto(d, div);
    if (i < curtos) d.push(0);
    blocos.push(d.concat(e));
  }
  const final = [];
  for (let i = 0; i < blocos[0].length; i++) blocos.forEach((b, j) => {
    if (i !== lenCurto - ecc || j >= curtos) final.push(b[i]);
  });

  const { n, m, f } = estrutura(v);
  ordemDados(n, f).forEach(([x, y], i) => { if (i < final.length * 8) m[y][x] = ((final[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; });

  const aplicar = (k) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!f[y][x] && MASCARAS[k](x, y)) m[y][x] = !m[y][x]; };
  let melhor = 0, menor = Infinity;
  for (let k = 0; k < 8; k++) {
    aplicar(k); desenharFormato(m, n, nivel, k);
    const p = penalizacao(m, n);
    if (p < menor) { menor = p; melhor = k; }
    aplicar(k);
  }
  aplicar(melhor); desenharFormato(m, n, nivel, melhor);
  return { versao: v, nivel, mascara: melhor, n, modulos: m };
}

// --- Leitor de verificação --------------------------------------------------
// Lê a matriz: formato (com correção BCH), máscara, codewords, síndromes RS
// (têm de ser zero) e o texto. Independente da forma como o RS foi calculado.
export function lerQR(m) {
  const n = m.length, v = (n - 17) / 4;
  let lido = 0;
  for (let i = 0; i <= 5; i++) lido |= (m[i][8] ? 1 : 0) << i;
  lido |= (m[7][8] ? 1 : 0) << 6 | (m[8][8] ? 1 : 0) << 7 | (m[8][7] ? 1 : 0) << 8;
  for (let i = 9; i < 15; i++) lido |= (m[8][14 - i] ? 1 : 0) << i;
  let nivel = null, mascara = null, dist = 99;
  for (const nv of Object.keys(NIVEIS)) for (let k = 0; k < 8; k++) {
    let x = bitsFormato(nv, k) ^ lido, c = 0;
    while (x) { c += x & 1; x >>>= 1; }
    if (c < dist) { dist = c; nivel = nv; mascara = k; }
  }
  const { f } = estrutura(v);
  const bits = ordemDados(n, f).map(([x, y]) => (m[y][x] !== MASCARAS[mascara](x, y) ? 1 : 0));
  const cw = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));

  const ni = NIVEIS[nivel].i, nb = N_BLOCOS[ni][v], ecc = ECC_POR_BLOCO[ni][v];
  const total = Math.floor(modulosDados(v) / 8), curtos = nb - (total % nb), lenCurto = Math.floor(total / nb);
  const blocos = Array.from({ length: nb }, (_, j) => new Array(lenCurto + (j < curtos ? 0 : 1)));
  let k = 0;
  for (let i = 0; i < lenCurto + 1; i++) for (let j = 0; j < nb; j++) {
    const lenDados = blocos[j].length - ecc;
    if (i < lenDados) blocos[j][i] = cw[k++];
  }
  for (let i = 0; i < ecc; i++) for (let j = 0; j < nb; j++) blocos[j][blocos[j].length - ecc + i] = cw[k++];

  // Síndromes: o polinómio do bloco avaliado em α^0..α^(ecc-1) tem de dar 0.
  let sindromesOK = true;
  for (const b of blocos) {
    for (let i = 0, a = 1; i < ecc; i++, a = gfMul(a, 2)) {
      let s = 0;
      for (const c of b) s = gfMul(s, a) ^ c;
      if (s !== 0) sindromesOK = false;
    }
  }
  const dados = blocos.flatMap((b) => b.slice(0, b.length - ecc));
  const db = dados.flatMap((b) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => (b >>> i) & 1));
  const ler = (p, l) => parseInt(db.slice(p, p + l).join(''), 2);
  const modo = ler(0, 4), lc = v < 10 ? 8 : 16, len = ler(4, lc);
  const bytes = Array.from({ length: len }, (_, i) => ler(4 + lc + i * 8, 8));
  return { versao: v, nivel, mascara, distanciaFormato: dist, sindromesOK, modo, texto: new TextDecoder().decode(new Uint8Array(bytes)) };
}

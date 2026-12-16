// Utilitários sem dependências do DOM (usados também nos testes).

const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escapa texto para HTML. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ENT[c]);

/** Segundos → "m:ss". `arredondarParaCima` serve a contagem decrescente. */
export function mmss(seg, arredondarParaCima = false) {
  if (!Number.isFinite(seg)) return '—';
  const s = Math.max(0, arredondarParaCima ? Math.ceil(seg) : Math.floor(seg));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** ISO → "hh:mm" (hora local). */
export function hhmm(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Data local em "aaaa-mm-dd". */
export function dataLocal(d = new Date()) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

/** "aaaa-mm-dd" → "dd/mm/aaaa". */
export const dataPT = (s) => (s ? s.split('-').reverse().join('/') : '—');

export function novoId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return 'r-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

export const pct = (v) => (v == null ? '—' : `${v}%`);

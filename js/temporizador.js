// Temporizador de secagem calculado pelo relógio (Date.now), não por contagem
// de intervalos: continua certo com o ecrã bloqueado ou noutro separador.
// Funções puras sobre um objeto serializável (guardado com a preparação).

/** @typedef {{inicioMs:number, pausadoDesdeMs:number|null, pausaTotalMs:number, alvoSeg:number, extraSeg:number}} Timer */

/** @returns {Timer} */
export function criarTimer(alvoSeg, agora = Date.now()) {
  return { inicioMs: agora, pausadoDesdeMs: null, pausaTotalMs: 0, alvoSeg, extraSeg: 0 };
}

/** Segundos contados (sem as pausas). */
export function decorridoSeg(t, agora = Date.now()) {
  const ref = t.pausadoDesdeMs ?? agora;
  return Math.max(0, (ref - t.inicioMs - t.pausaTotalMs) / 1000);
}

export const totalSeg = (t) => t.alvoSeg + t.extraSeg;
export const restanteSeg = (t, agora = Date.now()) => totalSeg(t) - decorridoSeg(t, agora);
export const terminou = (t, agora = Date.now()) => restanteSeg(t, agora) <= 0;
export const emPausa = (t) => t.pausadoDesdeMs != null;

export function pausar(t, agora = Date.now()) {
  return emPausa(t) ? t : { ...t, pausadoDesdeMs: agora };
}
export function retomar(t, agora = Date.now()) {
  if (!emPausa(t)) return t;
  return { ...t, pausaTotalMs: t.pausaTotalMs + (agora - t.pausadoDesdeMs), pausadoDesdeMs: null };
}
/**
 * Acrescenta tempo. Se o tempo já tinha acabado, os segundos extra contam a
 * partir de agora (ex.: "Ainda húmida · +1 min" dá mais 1 minuto real).
 */
export function acrescentar(t, seg, agora = Date.now()) {
  const falta = restanteSeg(t, agora);
  const extra = falta < 0 ? t.extraSeg - falta + seg : t.extraSeg + seg;
  return { ...t, extraSeg: extra };
}

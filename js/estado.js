// Preferências do dispositivo e preparação em curso (localStorage, para sobreviver
// a um recarregamento da página a meio da secagem).

const K_PREF = 'psbo-preferencias';
const K_PREP = 'psbo-preparacao';

const ler = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

export function lerPreferencias(config) {
  const p = ler(K_PREF) ?? {};
  return {
    sala: config.salaPorDefeito,
    perfil: 'equipa',
    tema: 'auto',
    ...p,
    linhaBase: { ...config.linhaBase, ...(p.linhaBase ?? {}) },
  };
}
export function guardarPreferencias(p) {
  localStorage.setItem(K_PREF, JSON.stringify(p));
}

export const lerPreparacao = () => ler(K_PREP);
export const guardarPreparacao = (p) => localStorage.setItem(K_PREP, JSON.stringify(p));
export const limparPreparacao = () => localStorage.removeItem(K_PREP);

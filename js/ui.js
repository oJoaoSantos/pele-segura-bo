// Peças de interface partilhadas pelos ecrãs.
import { esc } from './util.js';

export const LOGO = `<svg width="44" height="44" viewBox="0 0 46 46" aria-hidden="true"><rect width="46" height="46" rx="12" fill="#17605e"/><path d="M23 9c5 7 9 12 9 17a9 9 0 0 1-18 0c0-5 4-10 9-17z" fill="#cdebe6"/><path d="M19 27l3 3 6-7" stroke="#17605e" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export const AVISO_CURTO = 'Não substitui o protocolo do serviço, a Lista de Verificação de Segurança Cirúrgica (LVSC) nem o RCM de cada produto.';
export const RODAPE = `<p class="rodape">${AVISO_CURTO}</p>`;

/** Cabeçalho de ecrã: barra de estado, progresso (passos 1–4) e título. */
export function cabecalho(ctx, { titulo, sub = '', passo = null, logo = false, direita = '' }) {
  const sala = esc(ctx.prefs.sala);
  const sb = passo
    ? `<span>Passo ${passo} de 4 · ${sala}</span><button type="button" data-acao="cancelar-prep">Cancelar preparação</button>`
    : `<span>${sala}</span>${direita}`;
  const barra = passo
    ? `<div class="passos" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="${i <= passo ? 'on' : ''}"></i>`).join('')}</div>`
    : '';
  return `<div class="sb">${sb}</div>${barra}
  <div class="hd">${logo ? LOGO : ''}<div><h1 tabindex="-1">${esc(titulo)}</h1>${sub ? `<small>${sub}</small>` : ''}</div></div>`;
}

/** Botão-caixa acessível (role=checkbox). */
export function caixa({ id, titulo, detalhe = '', marcado = false, auto = false }) {
  return `<button type="button" class="li" role="checkbox" aria-checked="${marcado}" data-caixa="${esc(id)}" data-foco="${esc(id)}"${auto ? ' aria-disabled="true"' : ''}>
    <span class="cb" aria-hidden="true"></span><span>${esc(titulo)}${auto ? ' <span class="auto">automático</span>' : ''}${detalhe ? `<small>${esc(detalhe)}</small>` : ''}</span></button>`;
}

/** Linha só de leitura com caixa marcada/não marcada/cruz. */
export function linhaEstado(estado, titulo, detalhe = '') {
  const cls = estado === true ? 'on' : estado === false ? 'x' : '';
  const sr = estado === true ? 'Conforme. ' : estado === false ? 'Não conforme. ' : '';
  return `<div class="li"><span class="cb ${cls}" aria-hidden="true"></span><div><span class="sr">${sr}</span>${titulo}${detalhe ? `<small>${detalhe}</small>` : ''}</div></div>`;
}

export const ICONES = {
  inicio: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="currentColor"/></svg>',
  preparar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c4 5.5 7 9.3 7 13a7 7 0 0 1-14 0c0-3.7 3-7.5 7-13z" fill="currentColor"/></svg>',
  registos: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h9l5 5v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zm2 9v2h8v-2zm0 4v2h8v-2z" fill="currentColor"/></svg>',
  protocolo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h7a3 3 0 0 1 1 .2V21a3 3 0 0 0-1-.2H4zM20 3h-7a3 3 0 0 0-1 .2V21a3 3 0 0 1 1-.2h7z" fill="currentColor"/></svg>',
  painel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10h4v10zm6 0V4h4v16zm6 0v-7h4v7z" fill="currentColor"/></svg>',
};

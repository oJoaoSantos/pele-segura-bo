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
export function linhaEstado(estado, titulo, detalhe = '', href = null) {
  const cls = estado === true ? 'on' : estado === false ? 'x' : '';
  const sr = estado === true ? 'Conforme. ' : estado === false ? 'Não conforme. ' : '';
  const corpo = `<span class="cb ${cls}" aria-hidden="true"></span><div><span class="sr">${sr}</span>${titulo}${detalhe ? `<small>${detalhe}</small>` : ''}</div>`;
  return href
    ? `<a class="li ligacao" href="${href}">${corpo}<span class="seta" aria-hidden="true">›</span></a>`
    : `<div class="li">${corpo}</div>`;
}

// Ícones da barra inferior: traço de 2 px (cor e espessura no CSS).
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
export const ICONES = {
  // casa
  inicio: svg('<path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9v11h4.5v-6h4v6h4.5V9"/>'),
  // gota com visto (o mesmo símbolo do logótipo)
  preparar: svg('<path d="M12 2.8c3.9 5 6.6 8.5 6.6 12a6.6 6.6 0 0 1-13.2 0c0-3.5 2.7-7 6.6-12z"/><path d="m9 14.8 2.1 2.1 3.9-4.4"/>'),
  // prancheta com linhas
  registos: svg('<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 3h6v3H9z"/><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4"/>'),
  // livro aberto
  protocolo: svg('<path d="M12 6.5C9.5 4.8 6.2 4.4 3 5v14c3.2-.6 6.5-.2 9 1.5 2.5-1.7 5.8-2.1 9-1.5V5c-3.2-.6-6.5-.2-9 1.5z"/><path d="M12 6.5v14"/>'),
  // roda dentada
  definicoes: svg('<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>'),
  // gráfico de barras
  painel: svg('<path d="M3.5 20.5h17"/><path d="M7 17v-5M12 17V6.5M17 17v-8"/>'),
};

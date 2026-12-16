// Arranque da app: carrega regras e configuração, router por hash, barra
// inferior, temporizador global e service worker.
import { repositorio } from './armazenamento.js';
import { lerPreferencias, guardarPreferencias, lerPreparacao, guardarPreparacao, limparPreparacao } from './estado.js';
import { terminou } from './temporizador.js';
import { tocarAlarme, vibrar } from './alarme.js';
import { ICONES, LOGO } from './ui.js';
import { dataLocal, novoId, esc } from './util.js';

import inicio from './ecras/1-inicio.js';
import local from './ecras/2-local.js';
import resultado from './ecras/3-resultado.js';
import secagem from './ecras/4-secagem.js';
import seca from './ecras/5-pele-seca.js';
import checklist from './ecras/6-checklist.js';
import registos from './ecras/7-registos.js';
import painel from './ecras/8-painel.js';
import protocolo from './ecras/9-protocolo.js';
import definicoes from './ecras/definicoes.js';

const ROTAS = { inicio, local, resultado, secagem, seca, checklist, registos, painel, protocolo, definicoes };
const PASSOS = ['local', 'resultado', 'secagem', 'seca', 'checklist'];
const main = document.getElementById('conteudo');
const nav = document.getElementById('tabs');
let limparEcra = null;
let rotaAtual = null;

const carregarJSON = (u) => fetch(u, { cache: 'no-cache' }).then((r) => {
  if (!r.ok) throw new Error(`${u}: ${r.status}`);
  return r.json();
});

const ctx = {
  regras: null, config: null, prefs: null, repo: repositorio,
  ui: {},                                  // estado de interface (filtros, datas)
  prep: () => lerPreparacao(),
  guardarPrep: (p) => guardarPreparacao(p),
  ir: (rota) => {
    if (location.hash === `#/${rota}`) mostrar();
    else location.hash = `#/${rota}`;
  },
  recarregar: () => mostrar({ manterFoco: true }),
  guardarPrefs(p) {
    this.prefs = p;
    guardarPreferencias(p);
    aplicarTema();
  },
  novaPreparacao() {
    const p = {
      id: novoId(), sala: this.prefs.sala, data: dataLocal(), criadaEm: new Date().toISOString(),
      especialidade: '', local: null,
      perguntas: { alergiaCHD: false, alergiaIodo: false, alcoolContra: false, O2: false },
      passo: 'local',
    };
    guardarPreparacao(p);
    return p;
  },
  cancelarPreparacao: () => limparPreparacao(),
  toast(msg) {
    const t = Object.assign(document.createElement('div'), { className: 'toast', textContent: msg });
    t.setAttribute('role', 'status');
    document.body.append(t);
    setTimeout(() => t.remove(), 3500);
  },
  anunciar(msg) {
    const a = document.getElementById('anuncio');
    a.textContent = '';
    setTimeout(() => { a.textContent = msg; }, 50);
  },
};

function aplicarTema() {
  document.documentElement.dataset.tema = ctx.prefs.tema || 'auto';
}

function desenharTabs(ecra) {
  const tabs = [
    ['inicio', 'Início'], ['preparar', 'Preparar'], ['registos', 'Registos'], ['protocolo', 'Protocolo'],
    ...(ctx.prefs.perfil === 'elo' ? [['painel', 'Painel']] : []),
    ['definicoes', 'Definições'],
  ];
  // Só redesenha quando muda o separador ativo (a animação da "pílula" não se repete).
  const chave = `${ecra.tab}|${ctx.prefs.perfil}`;
  if (nav.dataset.chave === chave) return;
  nav.dataset.chave = chave;
  nav.innerHTML = `<div class="marca" aria-hidden="true">${LOGO}<span>Pele Segura BO</span></div>` +
    tabs.map(([id, nome]) =>
      `<a href="#/${id}"${ecra.tab === id ? ' aria-current="page"' : ''}><span class="ic">${ICONES[id]}</span><span>${esc(nome)}</span></a>`).join('');
}

async function mostrar({ manterFoco = false } = {}) {
  let rota = location.hash.replace(/^#\/?/, '') || 'inicio';
  const prep = lerPreparacao();

  // "Preparar" leva ao passo em curso ou começa uma nova preparação.
  if (rota === 'preparar') {
    const p = prep ?? ctx.novaPreparacao();
    return ctx.ir(p.passo || 'local');
  }
  if (!ROTAS[rota]) return ctx.ir('inicio');
  if (rota === 'painel' && ctx.prefs.perfil !== 'elo') return ctx.ir('inicio');
  if (PASSOS.includes(rota)) {
    if (!prep) return ctx.ir('inicio');
    // Depois da aplicação não se volta a escolher local nem antissético.
    const i = PASSOS.indexOf(rota), j = PASSOS.indexOf(prep.passo);
    if (i !== j && (i > j || prep.horaAplicacao)) return ctx.ir(prep.passo);
  }

  const focoId = manterFoco ? document.activeElement?.dataset?.foco : null;
  const scroll = manterFoco ? main.scrollTop : 0;
  limparEcra?.();
  limparEcra = null;
  const ecra = ROTAS[rota];
  try {
    // Animação de entrada só ao mudar de ecrã, não ao atualizar o mesmo ecrã.
    const classes = ['vista', ecra.largura ?? '', manterFoco ? '' : 'entrar'].filter(Boolean).join(' ');
    main.innerHTML = `<div class="${classes}">${await ecra.render(ctx)}</div>`;
  } catch (e) {
    console.error(e);
    main.innerHTML = `<div class="fire" role="alert"><b>Erro ao mostrar o ecrã.</b> ${esc(e.message)}</div>`;
  }
  desenharTabs(ecra);
  limparEcra = ecra.montar?.(main, ctx) ?? null;
  const h1 = main.querySelector('h1')?.textContent ?? '';
  document.title = h1 && h1 !== 'Pele Segura BO' ? `${h1} · Pele Segura BO` : 'Pele Segura BO';

  if (manterFoco) {
    main.scrollTop = scroll;
    if (focoId) main.querySelector(`[data-foco="${CSS.escape(focoId)}"]`)?.focus();
  } else {
    main.scrollTop = 0;
    if (rotaAtual !== null) main.querySelector('h1')?.focus({ preventScroll: true });
  }
  rotaAtual = rota;
}

// Cancelar a preparação (botão no cabeçalho dos passos).
main.addEventListener('click', (e) => {
  if (!e.target.closest('[data-acao="cancelar-prep"]')) return;
  if (confirm('Cancelar esta preparação? Nada será registado.')) {
    limparPreparacao();
    ctx.ir('inicio');
  }
});

// Temporizador global: o fim da secagem é detetado em qualquer ecrã.
function verificarSecagem() {
  const p = lerPreparacao();
  if (!p || p.passo !== 'secagem' || !p.timer || !terminou(p.timer)) return;
  p.passo = 'seca';
  p.terminouEm = new Date().toISOString();
  guardarPreparacao(p);
  tocarAlarme();
  vibrar();
  ctx.anunciar('Tempo cumprido. Pele seca: pode aplicar os campos após confirmação em equipa.');
  ctx.ir('seca');
}
setInterval(verificarSecagem, 500);
document.addEventListener('visibilitychange', verificarSecagem);

async function arrancar() {
  try {
    [ctx.regras, ctx.config] = await Promise.all([
      carregarJSON('data/regras-clinicas.json'),
      carregarJSON('data/config.json'),
    ]);
  } catch (e) {
    main.innerHTML = `<div class="fire" role="alert"><b>Não foi possível carregar as regras clínicas.</b> ${esc(e.message)}</div>`;
    return;
  }
  ctx.prefs = lerPreferencias(ctx.config);
  aplicarTema();
  window.addEventListener('hashchange', () => mostrar());
  await mostrar();
  verificarSecagem();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // Quando uma versão nova toma conta da página, recarrega uma vez para a mostrar.
    // (Na primeira instalação não há versão anterior, por isso não recarrega.)
    const tinhaVersao = !!navigator.serviceWorker.controller;
    let recarregou = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!tinhaVersao || recarregou) return;
      recarregou = true;
      sessionStorage.setItem('psbo-atualizada', '1');
      location.reload();
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      // Procurar atualizações sempre que a app volta a ficar visível.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    }).catch((e) => console.warn('Service worker:', e));
  }
  if (sessionStorage.getItem('psbo-atualizada')) {
    sessionStorage.removeItem('psbo-atualizada');
    ctx.toast('App atualizada para a versão mais recente');
  }
}

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ctx.ui.instalar = e; });

arrancar();

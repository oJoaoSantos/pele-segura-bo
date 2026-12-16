// Ecrã 2 · Local e segurança (passo 1 de 4)
import { cabecalho, RODAPE } from '../ui.js';
import { esc } from '../util.js';
import { recomendar } from '../motor-decisao.js';

export default {
  tab: 'preparar',
  render(ctx) {
    const p = ctx.prep();
    const { regras, config } = ctx;
    const chips = regras.locais.map((l) => `
      <button type="button" class="chip" aria-pressed="${p.local === l.id}" data-local="${l.id}" data-foco="local-${l.id}">
        ${esc(l.rotulo)}<small>${esc(l.detalhe)}</small></button>`).join('');
    const perguntas = regras.perguntas.map((q) => {
      const v = p.perguntas[q.id];
      return `<div class="q" role="group" aria-labelledby="q-${q.id}"><span id="q-${q.id}">${esc(q.texto)}</span>
        <div class="yn">
          <button type="button" class="sim" aria-pressed="${v === true}" data-pergunta="${q.id}" data-valor="1" data-foco="${q.id}-s">Sim</button>
          <button type="button" aria-pressed="${v === false}" data-pergunta="${q.id}" data-valor="0" data-foco="${q.id}-n">Não</button>
        </div></div>`;
    }).join('');
    const esp = ['<option value="">Escolher…</option>',
      ...config.especialidades.map((e) => `<option${p.especialidade === e ? ' selected' : ''}>${esc(e)}</option>`)].join('');

    return `${cabecalho(ctx, { titulo: 'Onde vai ser a incisão?', passo: 1 })}
      <section class="card" aria-labelledby="t-local"><h2 id="t-local">Local ou situação</h2>
        <div class="chips" role="group" aria-labelledby="t-local">${chips}</div></section>
      <div class="duas">
        <section class="card" aria-labelledby="t-seg"><h2 id="t-seg">Segurança</h2>${perguntas}</section>
        <section class="card"><label class="campo" for="esp">Especialidade (para os indicadores)</label>
          <select id="esp" data-foco="esp">${esp}</select>
          <p class="vazio" style="margin-top:8px">Não registar nome, n.º de processo nem data de nascimento do doente.</p></section>
      </div>
      <button type="button" class="btn" data-acao="ver" ${p.local ? '' : 'disabled aria-describedby="dica-local"'}>Ver antissético</button>
      ${p.local ? '' : '<p id="dica-local" class="vazio">Escolha primeiro o local da incisão.</p>'}
      ${RODAPE}`;
  },
  montar(el, ctx) {
    const atualizar = (f) => { const p = ctx.prep(); f(p); ctx.guardarPrep(p); ctx.recarregar(); };
    el.querySelectorAll('[data-local]').forEach((b) => b.addEventListener('click', () =>
      atualizar((p) => { p.local = b.dataset.local; })));
    el.querySelectorAll('[data-pergunta]').forEach((b) => b.addEventListener('click', () =>
      atualizar((p) => { p.perguntas[b.dataset.pergunta] = b.dataset.valor === '1'; })));
    el.querySelector('#esp').addEventListener('change', (e) => {
      const p = ctx.prep(); p.especialidade = e.target.value; ctx.guardarPrep(p);
    });
    el.querySelector('[data-acao="ver"]').addEventListener('click', () => {
      const p = ctx.prep();
      if (!p.local) return;
      const rec = recomendar(ctx.regras, { local: p.local, perguntas: p.perguntas });
      p.antisseticoUsado = rec.antissetico;
      p.tecnica = ctx.regras.tecnica.map(() => false);
      p.passo = 'resultado';
      ctx.guardarPrep(p);
      ctx.ir('resultado');
    });
  },
};

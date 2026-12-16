// Ecrã 8 · Painel do elo de ligação (indicadores do plano)
import { cabecalho, RODAPE } from '../ui.js';
import { esc, dataLocal } from '../util.js';
import { calcularIndicadores, filtrarRegistos, variacao, resumoTexto } from '../indicadores.js';
import { registosParaCSV, descarregar } from '../csv.js';

const PERIODOS = { hoje: 'Hoje', 7: 'Últimos 7 dias', 30: 'Últimos 30 dias', todos: 'Todos os registos' };

function kpi(valor, nome, base, meta) {
  if (valor == null) return `<div><b>—</b><small>${nome}</small><span class="vazio">sem dados</span></div>`;
  const v = variacao(valor, base);
  const ok = valor >= meta;
  const delta = v == null ? '' : `${v > 0 ? '+' : ''}${v} pontos (base ${base}%)`;
  return `<div><b>${valor}%</b><small>${nome}</small>
    <span class="${ok ? 'up' : 'dn'}">${ok ? 'Meta atingida' : `Abaixo da meta ${meta}%`}</span>
    <small>${delta}</small></div>`;
}

async function dados(ctx) {
  const f = ctx.ui.painel ?? { periodo: '30', sala: '' };
  const todos = await ctx.repo.listar();
  const lista = filtrarRegistos(todos, f);
  return { f, lista, ind: calcularIndicadores(lista) };
}

function texto(ctx, f, ind) {
  return resumoTexto(ind, {
    linhaBase: ctx.prefs.linhaBase, meta: ctx.config.metaPercentagem,
    periodo: `${PERIODOS[f.periodo]} (até ${dataLocal().split('-').reverse().join('/')})`,
    sala: f.sala, hospital: ctx.config.hospital,
  });
}

export default {
  tab: 'painel',
  async render(ctx) {
    const { config, prefs } = ctx;
    const meta = config.metaPercentagem;
    const b = prefs.linhaBase;
    const { f, lista, ind } = await dados(ctx);
    const opt = (o, v) => Object.entries(o).map(([k, t]) => `<option value="${k}"${String(v) === k ? ' selected' : ''}>${esc(t)}</option>`).join('');
    const salas = { '': 'Todas as salas', ...Object.fromEntries(config.salas.map((s) => [s, s])) };
    const barras = ind.porEspecialidade.length
      ? ind.porEspecialidade.map((e) => `<div class="row" style="--meta:${meta}%"><span>${esc(e.especialidade)}</span>
          <div class="bar" role="img" aria-label="${esc(e.especialidade)}: ${e.pct}%"><i style="width:${e.pct}%${e.pct < meta ? ';background:var(--acc)' : ''}"></i></div>
          <em>${e.pct}% <small>(${e.n})</small></em></div>`).join('')
      : '<p class="vazio">Sem registos no período.</p>';

    return `${cabecalho(ctx, { titulo: 'Indicadores do BO', sub: `Linha de base (M1) → atual · meta ≥ ${meta}% · ${ind.n} preparações` })}
      <div class="card lado">
        <div><label class="campo" for="per">Período</label><select id="per" data-foco="per">${opt(PERIODOS, f.periodo)}</select></div>
        <div><label class="campo" for="sal">Sala</label><select id="sal" data-foco="sal">${opt(salas, f.sala)}</select></div>
      </div>
      <div class="kpi">
        ${kpi(ind.secagemPct, 'Secagem cumprida', b.secagem, meta)}
        ${kpi(ind.antisseticoPct, 'Antissético adequado', b.antisseticoAdequado, meta)}
        ${kpi(ind.completosPct, 'Registos completos', b.registosCompletos, meta)}
        <div><b>${ind.incendios + ind.queimaduras}</b><small>Incêndios / queimaduras</small>
          <span class="${ind.incendios + ind.queimaduras ? 'dn' : 'up'}">${ind.incendios} incêndios · ${ind.queimaduras} queimaduras</span></div>
      </div>
      <div class="kpi">
        ${kpi(ind.confirmacaoPct, 'Confirmação em equipa antes do bisturi', null, meta)}
        ${kpi(ind.conformesPct, 'Preparações conformes (todos os critérios)', null, meta)}
      </div>
      <section class="card" aria-labelledby="t-esp"><h2 id="t-esp">Secagem por especialidade</h2>${barras}
        <p class="vazio">Linha tracejada: meta de ${meta}%.</p></section>
      <details class="card"><summary style="min-height:44px;cursor:pointer">Editar linha de base</summary>
        <p class="vazio">${esc(config.linhaBase.descricao)}</p>
        <div class="lado">
          <div><label class="campo" for="b1">Secagem (%)</label><input id="b1" type="number" min="0" max="100" value="${b.secagem}" data-campo="secagem"></div>
          <div><label class="campo" for="b2">Antissético (%)</label><input id="b2" type="number" min="0" max="100" value="${b.antisseticoAdequado}" data-campo="antisseticoAdequado"></div>
          <div><label class="campo" for="b3">Registos (%)</label><input id="b3" type="number" min="0" max="100" value="${b.registosCompletos}" data-campo="registosCompletos"></div>
        </div>
        <button type="button" class="btn s" data-acao="base">Guardar linha de base</button></details>
      <button type="button" class="btn" data-acao="relatorio" ${ind.n ? '' : 'disabled'}>Relatório para o GCL-PPCIRA (copiar)</button>
      <button type="button" class="btn s" data-acao="csv" ${lista.length ? '' : 'disabled'}>Descarregar CSV dos registos do período</button>
      <details class="card" style="margin-top:12px"><summary style="min-height:44px;cursor:pointer">Ver o resumo</summary>
        <pre id="resumo" style="white-space:pre-wrap;font:inherit;font-size:15px;margin:0">${esc(texto(ctx, f, ind))}</pre></details>
      ${RODAPE}`;
  },
  montar(el, ctx) {
    const filtro = () => { ctx.ui.painel = { periodo: el.querySelector('#per').value, sala: el.querySelector('#sal').value }; ctx.recarregar(); };
    el.querySelector('#per').addEventListener('change', filtro);
    el.querySelector('#sal').addEventListener('change', filtro);
    el.querySelector('[data-acao="base"]').addEventListener('click', () => {
      const lb = { ...ctx.prefs.linhaBase };
      el.querySelectorAll('[data-campo]').forEach((i) => {
        const v = Math.round(Number(i.value));
        if (Number.isFinite(v) && v >= 0 && v <= 100) lb[i.dataset.campo] = v;
      });
      ctx.guardarPrefs({ ...ctx.prefs, linhaBase: lb });
      ctx.toast('Linha de base guardada');
      ctx.recarregar();
    });
    el.querySelector('[data-acao="relatorio"]').addEventListener('click', async () => {
      const t = el.querySelector('#resumo').textContent;
      try {
        await navigator.clipboard.writeText(t);
        ctx.toast('Resumo copiado: cole no email ou no relatório');
      } catch {
        const d = el.querySelector('#resumo').closest('details');
        d.open = true;
        getSelection().selectAllChildren(el.querySelector('#resumo'));
        ctx.toast('Selecione e copie o resumo');
      }
    });
    el.querySelector('[data-acao="csv"]').addEventListener('click', async () => {
      const { f, lista } = await dados(ctx);
      descarregar(`pele-segura-bo_relatorio_${f.sala ? f.sala.replace(/\s+/g, '-') + '_' : ''}${f.periodo}_${dataLocal()}.csv`, registosParaCSV(lista, ctx.regras));
    });
  },
};

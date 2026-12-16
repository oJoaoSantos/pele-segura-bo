// Ecrã 7 · Registos da sala
import { cabecalho, linhaEstado, RODAPE } from '../ui.js';
import { esc, hhmm, mmss, dataLocal, dataPT } from '../util.js';
import { calcularConforme, secagemCumprida, motivosNaoConforme } from '../conformidade.js';
import { registosParaCSV, descarregar } from '../csv.js';

export default {
  tab: 'registos',
  largura: 'estreita',
  async render(ctx) {
    const { regras, prefs } = ctx;
    const data = ctx.ui.dataRegistos ?? dataLocal();
    const lista = await ctx.repo.listar({ sala: prefs.sala, data });
    const conformes = lista.filter(calcularConforme).length;
    const nome = (id) => regras.antisseticos[id]?.curto ?? id;
    const local = (id) => regras.locais.find((l) => l.id === id)?.rotulo.toLowerCase() ?? '';
    const hoje = data === dataLocal();

    const linhas = lista.length
      ? lista.map((r) => {
          const ok = calcularConforme(r);
          const n = (r.checklist ?? []).filter(Boolean).length;
          const tag = secagemCumprida(r) ? '' : ` <span class="tag nc">secagem ${mmss(r.tempoRealSeg)} &lt; ${mmss(r.tempoAlvoSeg)}</span>`;
          const det = ok
            ? `${regras.antisseticos[r.antisseticoUsado]?.tipoTempo === 'contacto' ? 'Contacto' : 'Secagem'} ${mmss(r.tempoRealSeg)} · ${n}/6 · ${esc(r.responsavel || 'sem responsável')}`
            : `${esc(motivosNaoConforme(r).join(' · '))} · ${n}/6`;
          return linhaEstado(ok, `${hhmm(r.horaAplicacao)} · ${esc(nome(r.antisseticoUsado))} · ${esc(local(r.local))}${tag}`,
            `${det}${r.especialidade ? ' · ' + esc(r.especialidade) : ''}${r.simulado ? ' · simulado' : ''}`);
        }).join('')
      : '<p class="vazio">Sem registos neste dia.</p>';

    return `${cabecalho(ctx, { titulo: hoje ? 'Registos de hoje' : `Registos de ${dataPT(data)}`, sub: `${lista.length} preparações · ${conformes} conformes` })}
      <div class="card"><label class="campo" for="dia">Dia</label><input id="dia" type="date" value="${data}" max="${dataLocal()}" data-foco="dia"></div>
      <section class="card" aria-label="Lista de preparações">${linhas}</section>
      <button type="button" class="btn s" data-acao="csv" ${lista.length ? '' : 'disabled'}>Exportar CSV para o elo de ligação</button>
      ${prefs.perfil === 'elo' ? '<button type="button" class="btn l" data-acao="csv-todos">Exportar todos os registos (todas as salas)</button>' : ''}
      ${RODAPE}`;
  },
  montar(el, ctx) {
    el.querySelector('#dia').addEventListener('change', (e) => {
      ctx.ui.dataRegistos = e.target.value || dataLocal();
      ctx.recarregar();
    });
    el.querySelector('[data-acao="csv"]')?.addEventListener('click', async () => {
      const data = ctx.ui.dataRegistos ?? dataLocal();
      const lista = await ctx.repo.listar({ sala: ctx.prefs.sala, data });
      descarregar(`pele-segura-bo_${ctx.prefs.sala.replace(/\s+/g, '-')}_${data}.csv`, registosParaCSV(lista, ctx.regras));
      ctx.toast('CSV exportado');
    });
    el.querySelector('[data-acao="csv-todos"]')?.addEventListener('click', async () => {
      const lista = await ctx.repo.listar();
      descarregar(`pele-segura-bo_todos_${dataLocal()}.csv`, registosParaCSV(lista, ctx.regras));
      ctx.toast(`CSV exportado (${lista.length} registos)`);
    });
  },
};

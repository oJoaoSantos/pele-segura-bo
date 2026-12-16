// Definições do dispositivo: sala, perfil, tema e dados de demonstração.
import { cabecalho, RODAPE } from '../ui.js';
import { esc } from '../util.js';
import { gerarDadosExemplo } from '../dados-exemplo.js';

export default {
  tab: 'definicoes',
  largura: 'estreita',
  render(ctx) {
    const { config, prefs } = ctx;
    const opt = (lista, v) => lista.map(([k, t]) => `<option value="${esc(k)}"${v === k ? ' selected' : ''}>${esc(t)}</option>`).join('');
    return `${cabecalho(ctx, { titulo: 'Definições', sub: 'Sala, perfil e aspeto deste dispositivo' })}
      <div class="card">
        <label class="campo" for="sala">Sala operatória</label>
        <select id="sala">${opt(config.salas.map((s) => [s, s]), prefs.sala)}</select>
        <label class="campo" for="perfil">Perfil</label>
        <select id="perfil">${opt([['equipa', 'Equipa da sala (anestesia, circulante, instrumentista)'], ['elo', 'Elo de ligação do PPCIRA (vê o Painel)']], prefs.perfil)}</select>
        <label class="campo" for="tema">Aspeto</label>
        <select id="tema">${opt([['auto', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']], prefs.tema)}</select>
        <button type="button" class="btn t" data-acao="guardar">Guardar</button>
      </div>
      <div class="card"><h2>Instalar</h2>
        <p style="margin:0">Instale a app no ecrã principal do dispositivo: funciona sem internet depois da primeira abertura.</p>
        <button type="button" class="btn s" data-acao="instalar">Instalar a app</button></div>
      <div class="card"><h2>Demonstração</h2>
        <p style="margin:0">Dados simulados para apresentar o painel (30 dias, várias salas e especialidades). Ficam marcados como “simulado”.</p>
        <button type="button" class="btn s" data-acao="exemplo">Carregar dados de exemplo</button>
        <button type="button" class="btn l" data-acao="sem-exemplo">Apagar só os dados de exemplo</button>
        <button type="button" class="btn l" data-acao="apagar">Apagar todos os registos deste dispositivo</button></div>
      <p class="vazio">Regras clínicas v${esc(ctx.regras.versao)} (${esc(ctx.regras.dataRevisao)}). Os registos ficam guardados apenas neste dispositivo.</p>
      ${RODAPE}`;
  },
  montar(el, ctx) {
    el.querySelector('[data-acao="guardar"]').addEventListener('click', () => {
      ctx.guardarPrefs({
        ...ctx.prefs,
        sala: el.querySelector('#sala').value,
        perfil: el.querySelector('#perfil').value,
        tema: el.querySelector('#tema').value,
      });
      ctx.toast('Definições guardadas');
      ctx.ir('inicio');
    });
    el.querySelector('[data-acao="instalar"]').addEventListener('click', async () => {
      const p = ctx.ui.instalar;
      if (!p) {
        alert('Use o menu do browser: “Instalar app” ou “Adicionar ao ecrã principal”.');
        return;
      }
      p.prompt();
      await p.userChoice;
      ctx.ui.instalar = null;
    });
    el.querySelector('[data-acao="exemplo"]').addEventListener('click', async () => {
      const r = gerarDadosExemplo(ctx.regras, { salas: ctx.config.salas, salaHoje: ctx.prefs.sala });
      await ctx.repo.guardarVarios(r);
      ctx.toast(`${r.length} registos simulados carregados`);
    });
    el.querySelector('[data-acao="sem-exemplo"]').addEventListener('click', async () => {
      await ctx.repo.apagarSimulados();
      ctx.toast('Dados de exemplo apagados');
    });
    el.querySelector('[data-acao="apagar"]').addEventListener('click', async () => {
      if (!confirm('Apagar TODOS os registos deste dispositivo? Exporte primeiro o CSV. Esta ação não pode ser desfeita.')) return;
      await ctx.repo.apagarTudo();
      ctx.toast('Registos apagados');
    });
  },
};

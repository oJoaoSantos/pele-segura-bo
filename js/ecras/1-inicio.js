// Ecrã 1 · Início
import { cabecalho, linhaEstado, RODAPE } from '../ui.js';
import { esc, hhmm, mmss, dataLocal } from '../util.js';
import { calcularConforme, secagemCumprida } from '../conformidade.js';

function lembreteDoDia(ctx, ontem) {
  const lista = ctx.config.lembretes;
  const dia = Math.floor(Date.now() / 86400000);
  const fixo = lista[dia % lista.length];
  const antes = ontem.filter((r) => !secagemCumprida(r)).length;
  if (ontem.length && antes) {
    return `Ontem, ${antes} de ${ontem.length} cirurgias do BO aplicaram campos antes do fim da secagem. ${fixo}`;
  }
  if (ontem.length) return `Ontem, todas as ${ontem.length} preparações do BO cumpriram a secagem. ${fixo}`;
  return fixo;
}

export default {
  tab: 'inicio',
  async render(ctx) {
    const sala = ctx.prefs.sala;
    const d = new Date(); d.setDate(d.getDate() - 1);
    const [hoje, ontem] = await Promise.all([
      ctx.repo.listar({ sala, data: dataLocal() }),
      ctx.repo.listar({ data: dataLocal(d) }),
    ]);
    const prep = ctx.prep();
    const nome = (id) => ctx.regras.antisseticos[id]?.curto ?? id;

    const principal = prep
      ? `<div class="res"><div class="k">${esc(sala)} · preparação em curso</div>
          <div class="ag">${prep.horaAplicacao ? 'Secagem em curso' : 'Preparação por concluir'}</div>
          <p>Sem dados identificativos do doente</p>
          <button type="button" class="btn" data-acao="continuar">Continuar preparação</button></div>`
      : `<div class="res"><div class="k">${esc(sala)} · ${hoje.length + 1}.ª cirurgia do dia</div>
          <div class="ag">Nova preparação da pele</div>
          <p>Sem dados identificativos do doente</p>
          <button type="button" class="btn" data-acao="nova">Nova preparação da pele</button></div>`;

    const lista = hoje.length
      ? hoje.map((r) => {
          const ok = calcularConforme(r);
          const n = (r.checklist ?? []).filter(Boolean).length;
          const tag = secagemCumprida(r) ? '' : ` <span class="tag nc">secagem ${mmss(r.tempoRealSeg)}</span>`;
          return linhaEstado(ok, `${hhmm(r.horaAplicacao)} · ${esc(nome(r.antisseticoUsado))}${tag}`,
            `${!secagemCumprida(r) ? 'Campos aos' : ctx.regras.antisseticos[r.antisseticoUsado]?.tipoTempo === 'contacto' ? 'Contacto' : 'Secagem'} ${mmss(r.tempoRealSeg)} · checklist ${n}/6`);
        }).join('')
      : '<p class="vazio">Ainda não há preparações registadas hoje nesta sala.</p>';

    return `${cabecalho(ctx, {
        titulo: 'Pele Segura BO', sub: 'O antissético certo, no local certo, no tempo certo', logo: true,
        direita: '<a class="lnk" href="#/definicoes">Sala e perfil</a>',
      })}
      ${principal}
      <div class="duas">
        <section class="card" aria-labelledby="t-lemb"><h2 id="t-lemb">Lembrete do dia</h2><p style="margin:0">${esc(lembreteDoDia(ctx, ontem))}</p></section>
        <section class="card" aria-labelledby="t-hoje"><h2 id="t-hoje">Hoje nesta sala</h2>${lista}
          ${prep ? linhaEstado(null, 'Em curso', prep.horaAplicacao ? `Aplicado às ${hhmm(prep.horaAplicacao)}` : '—') : ''}</section>
      </div>
      ${RODAPE}`;
  },
  montar(el, ctx) {
    el.querySelector('[data-acao="nova"]')?.addEventListener('click', () => {
      ctx.novaPreparacao();
      ctx.ir('local');
    });
    el.querySelector('[data-acao="continuar"]')?.addEventListener('click', () => ctx.ir(ctx.prep().passo));
  },
};

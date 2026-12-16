// Ecrã 6 · Checklist 3 C + S e registo (passo 4 de 4)
import { cabecalho, caixa, RODAPE } from '../ui.js';
import { esc, hhmm, mmss } from '../util.js';
import { antisseticoAdequado, secagemCumprida, registoCompleto, calcularConforme } from '../conformidade.js';

/** Monta o registo final a partir da preparação (sem dados do doente). */
export function construirRegisto(p) {
  const base = {
    id: p.id, sala: p.sala, data: p.data, especialidade: p.especialidade || '', local: p.local,
    perguntas: { ...p.perguntas },
    antisseticoRecomendado: p.antisseticoRecomendado ?? null,
    antisseticosAceites: p.antisseticosAceites ?? [],
    antisseticoUsado: p.antisseticoUsado,
    horaAplicacao: p.horaAplicacao,
    tempoAlvoSeg: p.tempoAlvoSeg,
    tempoRealSeg: p.tempoRealSeg,
    confirmadoEquipa: p.confirmadoEquipa === true,
    horaConfirmacao: p.horaConfirmacao ?? null,
    responsavel: (p.responsavel ?? '').trim(),
    incidente: p.incidente ?? 'nenhum',
  };
  const m = p.checkManual ?? {};
  base.checklist = [
    antisseticoAdequado(base),                                        // 1 automático
    m[1] ?? true,                                                     // 2 local confirmado
    m[2] ?? !!(p.tecnica?.[1] && p.tecnica?.[2]),                     // 3 centro → periferia, sem acumulação
    m[3] ?? false,                                                    // 4 aplicador de dose única
    secagemCumprida(base) && base.confirmadoEquipa,                   // 5 automático
    base.responsavel !== '',                                          // 6 automático (registado)
  ];
  base.conforme = calcularConforme(base);
  return base;
}

const AUTO = [true, false, false, false, true, true];

export default {
  tab: 'preparar',
  render(ctx) {
    const { regras } = ctx;
    const p = ctx.prep();
    const r = construirRegisto(p);
    const n = r.checklist.filter(Boolean).length;
    const itens = regras.checklist.map((t, i) => caixa({ id: `c${i}`, titulo: t, marcado: r.checklist[i], auto: AUTO[i] })).join('');
    const local = regras.locais.find((l) => l.id === p.local)?.rotulo ?? '';
    const incid = [['nenhum', 'Nenhum'], ['incendio', 'Incêndio cirúrgico'], ['queimadura', 'Queimadura (química ou elétrica)']]
      .map(([v, t]) => `<option value="${v}"${r.incidente === v ? ' selected' : ''}>${t}</option>`).join('');

    return `${cabecalho(ctx, { titulo: 'Checklist', sub: `<span id="resumo">${n} de 6 · ${r.conforme ? 'conforme' : 'não conforme'}</span>`, passo: 4 })}
      <div class="duas">
      <section class="card" aria-labelledby="t-chk"><h2 id="t-chk">3 C + S</h2>
        <div class="bar" aria-hidden="true"><i id="barra" style="width:${(n / 6) * 100}%"></i></div>${itens}</section>
      <section class="card" aria-labelledby="t-reg"><h2 id="t-reg">Registo intraoperatório</h2>
        <div class="fld"><span>Antissético</span>${esc(regras.antisseticos[r.antisseticoUsado]?.curto)}</div>
        <div class="fld"><span>Local</span>${esc(local)}</div>
        <div class="fld"><span>Especialidade</span>${esc(r.especialidade || '—')}</div>
        <div class="fld"><span>Aplicação</span>${hhmm(r.horaAplicacao)}</div>
        <div class="fld"><span>${p.camposAntesDoTempo ? 'Campos aplicados aos' : 'Secagem'}</span>
          <span style="color:inherit">${mmss(r.tempoRealSeg)} (alvo ${mmss(r.tempoAlvoSeg)})${r.confirmadoEquipa ? ` · confirmada ${hhmm(r.horaConfirmacao)}` : ' · <b class="dn">sem confirmação</b>'}</span></div>
        <label class="campo" for="resp">Responsável (iniciais)</label>
        <input id="resp" type="text" inputmode="text" autocomplete="off" maxlength="6" placeholder="Ex.: A.R." value="${esc(p.responsavel ?? '')}">
        <label class="campo" for="incid">Incidente</label>
        <select id="incid">${incid}</select>
      </section></div>
      <button type="button" class="btn" data-acao="guardar">Guardar registo</button>
      ${RODAPE}`;
  },
  montar(el, ctx) {
    const atualizarResumo = () => {
      const r = construirRegisto(ctx.prep());
      const n = r.checklist.filter(Boolean).length;
      el.querySelector('#resumo').textContent = `${n} de 6 · ${r.conforme ? 'conforme' : 'não conforme'}`;
      el.querySelector('#barra').style.width = `${(n / 6) * 100}%`;
      el.querySelectorAll('[data-caixa]').forEach((b, i) => b.setAttribute('aria-checked', String(r.checklist[i])));
    };
    el.querySelectorAll('[data-caixa]').forEach((b, i) => b.addEventListener('click', () => {
      if (AUTO[i]) { ctx.anunciar('Item preenchido automaticamente.'); return; }
      const p = ctx.prep();
      const atual = construirRegisto(p).checklist[i];
      p.checkManual = { ...(p.checkManual ?? {}), [i]: !atual };
      ctx.guardarPrep(p);
      atualizarResumo();
    }));
    el.querySelector('#resp').addEventListener('input', (e) => {
      const p = ctx.prep(); p.responsavel = e.target.value.toUpperCase(); ctx.guardarPrep(p);
      atualizarResumo();
    });
    el.querySelector('#incid').addEventListener('change', (e) => {
      const p = ctx.prep(); p.incidente = e.target.value; ctx.guardarPrep(p);
    });
    el.querySelector('[data-acao="guardar"]').addEventListener('click', async () => {
      const r = construirRegisto(ctx.prep());
      if (!registoCompleto(r)) {
        const falta = [!r.responsavel && 'responsável', !r.especialidade && 'especialidade'].filter(Boolean).join(' e ');
        if (!confirm(`Registo incompleto (falta: ${falta || 'dados'}). Guardar mesmo assim?`)) return;
      }
      try {
        await ctx.repo.guardar({ ...r, guardadoEm: new Date().toISOString() });
      } catch (e) {
        alert('Não foi possível guardar o registo: ' + e.message);
        return;
      }
      ctx.cancelarPreparacao();
      ctx.toast(r.conforme ? 'Registo guardado · conforme' : 'Registo guardado · não conforme');
      ctx.ir('registos');
    });
  },
};

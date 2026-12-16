// Ecrã 3 · Antissético recomendado (passo 2 de 4)
import { cabecalho, caixa, RODAPE } from '../ui.js';
import { esc, mmss } from '../util.js';
import { recomendar, opcoesManuais, tempoAlvo, componentesExcluidos, antisseticoPermitido } from '../motor-decisao.js';
import { criarTimer } from '../temporizador.js';
import { prepararAudio } from '../alarme.js';

function resumoEntrada(regras, p) {
  const local = regras.locais.find((l) => l.id === p.local)?.rotulo ?? '';
  const sim = regras.perguntas.filter((q) => p.perguntas[q.id]).map((q) => q.texto.replace('?', '').toLowerCase());
  return `${local} · ${sim.length ? sim.join(', ') : 'sem alergias nem contraindicações'}`;
}

function blocoIncendio(regras, p, dados) {
  if (!dados?.inflamavel) return '';
  const o2 = p.perguntas.O2;
  return `<div class="fire${o2 ? ' forte' : ''}" role="alert">
    <p><b>Inflamável.</b> Secagem completa antes dos campos e do bisturi elétrico: mínimo ${mmss(tempoAlvo(regras, p.antisseticoUsado, p.perguntas))} min (até 1 h em zonas com cabelo).</p>
    ${o2 ? `<p><strong>${esc(regras.modificadores.o2ComAlcool.alerta)}</strong> Tempo-alvo com +1 min.</p>` : ''}</div>`;
}

export default {
  tab: 'preparar',
  render(ctx) {
    const { regras } = ctx;
    const p = ctx.prep();
    const rec = recomendar(regras, { local: p.local, perguntas: p.perguntas });
    const cab = cabecalho(ctx, { titulo: rec.estado === 'recomendado' ? 'Usar' : rec.estado === 'sem-opcao' ? 'Atenção' : 'Decisão clínica', passo: 2 });
    const alertas = rec.alertas.length
      ? `<div class="aviso" role="note"><ul>${rec.alertas.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : '';

    if (rec.estado === 'sem-opcao') {
      return `${cab}
        <div class="fire forte" role="alert"><p><b>${esc(rec.mensagem)}</b></p><p>${esc(resumoEntrada(regras, p))}</p></div>
        ${alertas}
        <a class="btn t" href="#/protocolo">Ver protocolo</a>
        <button type="button" class="btn s" data-acao="voltar">Voltar e rever respostas</button>
        ${RODAPE}`;
    }

    const dados = regras.antisseticos[p.antisseticoUsado] ?? null;
    const tecnica = regras.tecnica.map((t, i) =>
      caixa({ id: `t${i}`, titulo: t.titulo, detalhe: t.detalhe, marcado: !!p.tecnica?.[i] })).join('');
    const tempo = dados
      ? `<p class="k" style="margin-top:8px">${dados.tipoTempo === 'secagem' ? 'Secagem' : 'Tempo de contacto'}: <b>${mmss(tempoAlvo(regras, p.antisseticoUsado, p.perguntas))}</b> · ${esc(dados.notaTempo)}</p>` : '';

    let topo;
    let escolha = '';
    if (rec.estado === 'recomendado') {
      const fontes = rec.fontes.map((f) => esc(regras.fontes[f]?.split('.')[0] ?? f)).join(' · ');
      topo = `<div class="res"><div class="k">${esc(resumoEntrada(regras, p))}</div>
        <div class="ag">${esc(rec.dados.nome)}</div>
        <p>${esc(rec.dados.apresentacao)}. ${esc(rec.porque)}</p>${tempo}
        <p class="fontes">${fontes}</p></div>`;
      const excl = componentesExcluidos(regras, p.perguntas);
      for (const x of rec.local.proibidos) excl.add(x);
      const opts = Object.entries(regras.antisseticos).map(([id, a]) => {
        const nota = rec.aceites.includes(id) ? '' : antisseticoPermitido(regras, id, excl) ? ' (não recomendado)' : ' (contraindicado!)';
        return `<option value="${id}"${p.antisseticoUsado === id ? ' selected' : ''}>${esc(a.nome)}${nota}</option>`;
      }).join('');
      const diferente = !rec.aceites.includes(p.antisseticoUsado);
      escolha = `<details class="card"${diferente ? ' open' : ''}><summary style="min-height:44px;cursor:pointer">Usei outro antissético</summary>
        <label class="campo" for="usado">Antissético usado</label><select id="usado" data-foco="usado">${opts}</select>
        ${diferente ? '<p class="dn" role="alert">Diferente do recomendado: o registo ficará não conforme.</p>' : ''}</details>`;
    } else {
      // Caso a caso (recém-nascido) ou protocolo (outro local): escolha manual.
      const opts = ['<option value="">Escolher o antissético usado…</option>',
        ...opcoesManuais(regras, p.local, p.perguntas).map((id) =>
          `<option value="${id}"${p.antisseticoUsado === id ? ' selected' : ''}>${esc(regras.antisseticos[id].nome)}</option>`)].join('');
      topo = `<div class="res"><div class="k">${esc(resumoEntrada(regras, p))}</div>
        <div class="ag">${rec.estado === 'caso-a-caso' ? 'Decidir caso a caso' : 'Seguir o protocolo do serviço'}</div>
        <ul>${rec.orientacoes.map((o) => `<li>${esc(o)}</li>`).join('')}</ul></div>
        ${rec.estado === 'protocolo' ? '<a class="lnk" href="#/protocolo">Abrir o protocolo</a>' : ''}`;
      escolha = `<div class="card"><label class="campo" for="usado">Antissético usado (decisão da equipa)</label>
        <select id="usado" data-foco="usado">${opts}</select>${dados ? tempo : ''}</div>`;
    }

    return `${cab}<div class="duas"><div>${topo}${blocoIncendio(regras, p, dados)}${alertas}${escolha}</div>
      <div><section class="card" aria-labelledby="t-tec"><h2 id="t-tec">Como aplicar</h2>${tecnica}</section>
      <button type="button" class="btn" data-acao="aplicar" ${p.antisseticoUsado ? '' : 'disabled'}>Apliquei · iniciar ${dados?.tipoTempo === 'contacto' ? 'contagem' : 'secagem'}</button>
      <button type="button" class="btn l" data-acao="voltar">Voltar ao local</button></div></div>
      ${RODAPE}`;
  },
  montar(el, ctx) {
    el.querySelectorAll('[data-acao="voltar"]').forEach((b) => b.addEventListener('click', () => {
      const p = ctx.prep(); p.passo = 'local'; ctx.guardarPrep(p); ctx.ir('local');
    }));
    el.querySelectorAll('[data-caixa]').forEach((b) => b.addEventListener('click', () => {
      const p = ctx.prep();
      const i = Number(b.dataset.caixa.slice(1));
      p.tecnica[i] = !p.tecnica[i];
      ctx.guardarPrep(p);
      b.setAttribute('aria-checked', String(p.tecnica[i]));
    }));
    el.querySelector('#usado')?.addEventListener('change', (e) => {
      const p = ctx.prep(); p.antisseticoUsado = e.target.value || null; ctx.guardarPrep(p); ctx.recarregar();
    });
    el.querySelector('[data-acao="aplicar"]')?.addEventListener('click', () => {
      prepararAudio(); // autoriza o som do alarme no fim
      const p = ctx.prep();
      if (!p.antisseticoUsado) return;
      const rec = recomendar(ctx.regras, { local: p.local, perguntas: p.perguntas });
      p.antisseticoRecomendado = rec.antissetico;
      p.antisseticosAceites = rec.estado === 'recomendado' ? rec.aceites : [p.antisseticoUsado];
      p.tempoAlvoSeg = tempoAlvo(ctx.regras, p.antisseticoUsado, p.perguntas);
      p.horaAplicacao = new Date().toISOString();
      p.timer = criarTimer(p.tempoAlvoSeg);
      p.passo = 'secagem';
      ctx.guardarPrep(p);
      ctx.ir('secagem');
    });
  },
};

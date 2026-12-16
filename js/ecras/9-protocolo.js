// Ecrã 9 · Protocolo: tabela de decisão completa, técnica, fogo, fontes e aviso legal.
import { cabecalho, RODAPE } from '../ui.js';
import { esc, mmss } from '../util.js';

export default {
  tab: 'protocolo',
  render(ctx) {
    const { regras } = ctx;
    const A = regras.antisseticos;
    const linhas = regras.locais.map((l) => {
      if (!l.opcoes.length) {
        return `<tr><th scope="row">${esc(l.rotulo)}<br><small>${esc(l.detalhe)}</small></th><td colspan="3">${(l.orientacoes ?? []).map(esc).join('<br>')}</td></tr>`;
      }
      return l.opcoes.map((o, i) => `<tr>${i === 0 ? `<th scope="row" rowspan="${l.opcoes.length}">${esc(l.rotulo)}<br><small>${esc(l.detalhe)}</small>${l.proibidos.length ? `<br><small class="dn">Nunca: ${l.proibidos.map((p) => ({ chd: 'CHD', alcool: 'álcool', iodo: 'iodo' }[p])).join(', ')}</small>` : ''}</th>` : ''}
        <td><b>${esc(A[o.antissetico].nome)}</b>${o.quando ? `<br><small>${esc(o.quando)}</small>` : l.opcoesEquivalentes && i > 0 ? '<br><small>ou</small>' : ''}${A[o.antissetico].inflamavel ? '<br><span class="tag nc">Inflamável</span>' : ''}</td>
        <td>${esc(o.porque)}</td>
        <td>${A[o.antissetico].tipoTempo === 'secagem' ? 'Secagem' : 'Contacto'} ${mmss(A[o.antissetico].tempoSeg)}</td></tr>`).join('');
    }).join('');

    // Telemóvel: a mesma tabela em cartões, um por local (a tabela não cabe).
    const nunca = (l) => l.proibidos.length ? `<span class="tag nc">Nunca: ${l.proibidos.map((p) => ({ chd: 'CHD', alcool: 'álcool', iodo: 'iodo' }[p])).join(', ')}</span>` : '';
    const cartoes = regras.locais.map((l) => `
      <section class="local-protocolo" aria-label="${esc(l.rotulo)}">
        <h3>${esc(l.rotulo)} <small>${esc(l.detalhe)}</small></h3>${nunca(l)}
        ${l.opcoes.length ? l.opcoes.map((o, i) => {
          const a = A[o.antissetico];
          return `<div class="opcao">
            <div class="opcao-topo"><b>${l.opcoesEquivalentes && i > 0 ? 'ou ' : ''}${esc(a.nome)}</b>
              <span class="opcao-tempo">${a.tipoTempo === 'secagem' ? 'Secagem' : 'Contacto'} ${mmss(a.tempoSeg)}</span></div>
            ${o.quando ? `<small class="quando">${esc(o.quando)}</small>` : ''}${a.inflamavel ? ' <span class="tag nc">Inflamável</span>' : ''}
            <p>${esc(o.porque)}</p></div>`;
        }).join('') : `<p class="opcao">${(l.orientacoes ?? []).map(esc).join('<br>')}</p>`}
      </section>`).join('');

    const mod = regras.modificadores;
    return `${cabecalho(ctx, { titulo: 'Protocolo', sub: `Regras v${esc(regras.versao)} · revistas em ${esc(regras.dataRevisao.split('-').reverse().join('/'))} · ${esc(regras.estadoRevisao)}` })}
      <div class="fire" role="note"><b>Aviso.</b> ${esc(regras.avisoLegal)}</div>

      <section class="card" aria-labelledby="t-tab"><h2 id="t-tab">Tabela de decisão</h2>
        <div class="so-movel">${cartoes}</div>
        <div class="tabela so-pc"><table>
          <thead><tr><th scope="col">Local ou situação</th><th scope="col">Antissético</th><th scope="col">Porquê</th><th scope="col">Tempo</th></tr></thead>
          <tbody>${linhas}</tbody></table></div></section>

      <section class="card" aria-labelledby="t-comb"><h2 id="t-comb">Combinações e alertas</h2>
        <ul>
          <li><b>Alergia ao iodo + alergia à CHD:</b> ${esc(regras.semOpcao.mensagem)}</li>
          <li><b>Alergia ao iodo:</b> nunca PVP-I; propõe-se a alternativa aquosa com CHD quando possível. Olho, ouvido médio e meninges: sem opção segura na app.</li>
          <li><b>O₂ ou N₂O junto ao campo + antissético alcoólico:</b> alerta reforçado de incêndio e +${mmss(mod.o2ComAlcool.tempoExtraSeg)} min no tempo-alvo.</li>
          <li><b>Zonas com cabelo:</b> ${esc(mod.pelos.nota)} Botão “${esc(mod.pelos.rotulo)}” no temporizador.</li>
          <li><b>Recém-nascido ou prematuro:</b> decidir caso a caso; a app regista o antissético escolhido pela equipa.</li>
        </ul></section>

      <div class="duas">
      <section class="card" aria-labelledby="t-tec"><h2 id="t-tec">Técnica de aplicação</h2>
        <ol>${regras.tecnica.map((t) => `<li><b>${esc(t.titulo)}.</b> ${esc(t.detalhe)}</li>`).join('')}</ol></section>

      <section class="fire" aria-labelledby="t-fogo"><h2 id="t-fogo">Risco de incêndio cirúrgico</h2>
        <p>${esc(regras.incendio.aplicaA)}.</p>
        <div class="tri">${regras.incendio.triangulo.map((t) => `<div><b>${esc(t.elemento)}</b><br>${esc(t.exemplos)}</div>`).join('')}</div>
        <p style="margin-top:8px">${esc(regras.incendio.mecanismo)}</p>
        <p><b>${esc(regras.incendio.regra)}</b></p></section>
      </div>

      <section class="card" aria-labelledby="t-chk"><h2 id="t-chk">Checklist 3 C + S</h2>
        <ol>${regras.checklist.map((c) => `<li>${esc(c)}</li>`).join('')}</ol>
        <p class="vazio">Conforme = antissético recomendado + tempo real ≥ tempo-alvo + confirmação em equipa + checklist 6/6.</p></section>

      <section class="card" aria-labelledby="t-fontes"><h2 id="t-fontes">Fontes</h2>
        <ul>${Object.values(regras.fontes).map((f) => `<li>${esc(f)}</li>`).join('')}</ul></section>
      ${RODAPE}`;
  },
};

// Ecrã 4 · Secagem em curso (passo 3 de 4)
// O fim do tempo é detetado pelo temporizador global em app.js.
import { cabecalho, RODAPE } from '../ui.js';
import { esc, hhmm, mmss } from '../util.js';
import { restanteSeg, totalSeg, emPausa, pausar, retomar, acrescentar } from '../temporizador.js';
import { manterEcraLigado, libertarEcra } from '../alarme.js';

const C = 2 * Math.PI * 52;

export default {
  tab: 'preparar',
  render(ctx) {
    const { regras } = ctx;
    const p = ctx.prep();
    const a = regras.antisseticos[p.antisseticoUsado];
    const secagem = a.tipoTempo === 'secagem';
    const fogo = a.inflamavel
      ? `<section class="fire${p.perguntas.O2 ? ' forte' : ''}" aria-labelledby="t-fogo">
          <p id="t-fogo"><b>Risco de incêndio cirúrgico</b> · vapores retidos sob os campos</p>
          ${p.perguntas.O2 ? `<p><strong>${esc(regras.modificadores.o2ComAlcool.alerta)}</strong></p>` : ''}
          <div class="tri">${regras.incendio.triangulo.map((t) => `<div><b>${esc(t.elemento)}</b><br>${esc(t.exemplos)}</div>`).join('')}</div>
          <p style="margin-top:8px">${esc(regras.incendio.regra)}</p></section>`
      : `<div class="aviso">${esc(regras.tecnica[3].titulo)}: ${esc(regras.tecnica[3].detalhe)}</div>`;

    return `${cabecalho(ctx, {
        titulo: secagem ? 'A secar' : 'Tempo de contacto',
        sub: `${esc(a.curto)} · aplicada às ${hhmm(p.horaAplicacao)} · alvo ${mmss(p.tempoAlvoSeg)}`, passo: 3,
      })}
      <div class="duas"><div class="card">
        <div class="ring" id="anel">
          <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--mint)" stroke-width="10"/>
          <circle id="arco" cx="60" cy="60" r="52" fill="none" stroke="var(--teal)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="0"/></svg>
          <div class="c"><div class="contagem" id="tempo" role="timer" aria-label="Tempo restante">—</div><div class="st" id="estado">Não aplicar campos</div></div>
        </div>
        <div class="lado">
          <button type="button" class="btn s" data-acao="pausa" data-foco="pausa">${emPausa(p.timer) ? 'Retomar' : 'Pausa'}</button>
          <button type="button" class="btn s" data-acao="mais" data-foco="mais">${esc(regras.modificadores.pelos.rotulo)}</button>
        </div>
        <p class="vazio" id="ecra" style="text-align:center"></p>
      </div>
      <div>${fogo}
      <button type="button" class="btn l" data-acao="antes">Os campos foram aplicados antes do tempo</button></div></div>
      ${RODAPE}`;
  },
  montar(el, ctx) {
    const tempo = el.querySelector('#tempo');
    const arco = el.querySelector('#arco');
    const anel = el.querySelector('#anel');
    let ultimoMin = null;

    const tic = () => {
      const p = ctx.prep();
      if (!p?.timer) return;
      const r = restanteSeg(p.timer);
      tempo.textContent = mmss(r, true);
      arco.setAttribute('stroke-dashoffset', (C * (1 - Math.max(0, r) / totalSeg(p.timer))).toFixed(1));
      anel.classList.toggle('pausa', emPausa(p.timer));
      const min = Math.ceil(r / 60);
      if (min !== ultimoMin && r > 0) {
        if (ultimoMin !== null) ctx.anunciar(`Faltam ${min} minuto${min > 1 ? 's' : ''}. Não aplicar campos.`);
        ultimoMin = min;
      }
      document.title = `${mmss(r, true)} · Não aplicar campos`;
    };
    tic();
    const intervalo = setInterval(tic, 250);

    manterEcraLigado().then((ok) => {
      el.querySelector('#ecra').textContent = ok ? 'Ecrã mantido ligado durante a contagem.' : 'Este dispositivo não impede o ecrã de adormecer: o tempo continua a contar na mesma.';
    });

    const mudarTimer = (f) => { const p = ctx.prep(); p.timer = f(p.timer); ctx.guardarPrep(p); };
    el.querySelector('[data-acao="pausa"]').addEventListener('click', (e) => {
      mudarTimer((t) => (emPausa(t) ? retomar(t) : pausar(t)));
      const pausado = emPausa(ctx.prep().timer);
      e.currentTarget.textContent = pausado ? 'Retomar' : 'Pausa';
      ctx.anunciar(pausado ? 'Contagem em pausa.' : 'Contagem retomada.');
      tic();
    });
    el.querySelector('[data-acao="mais"]').addEventListener('click', () => {
      mudarTimer((t) => acrescentar(t, ctx.regras.modificadores.pelos.tempoExtraSeg));
      ctx.anunciar('Mais 1 minuto.');
      tic();
    });
    el.querySelector('[data-acao="antes"]').addEventListener('click', () => {
      if (!confirm('Registar que os campos foram aplicados antes do fim do tempo? A preparação fica não conforme.')) return;
      const p = ctx.prep();
      p.tempoRealSeg = Math.floor((Date.now() - Date.parse(p.horaAplicacao)) / 1000);
      p.camposAntesDoTempo = true;
      p.confirmadoEquipa = false;
      p.horaConfirmacao = null;
      p.passo = 'checklist';
      ctx.guardarPrep(p);
      ctx.ir('checklist');
    });

    return () => { clearInterval(intervalo); libertarEcra(); };
  },
};

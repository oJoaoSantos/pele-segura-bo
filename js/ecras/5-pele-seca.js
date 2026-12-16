// Ecrã 5 · Pele seca: alarme (em app.js) + confirmação verbal em equipa.
import { cabecalho, caixa, RODAPE } from '../ui.js';
import { esc, mmss } from '../util.js';
import { terminou, totalSeg, acrescentar } from '../temporizador.js';

export default {
  tab: 'preparar',
  render(ctx) {
    const { regras } = ctx;
    const p = ctx.prep();
    const a = regras.antisseticos[p.antisseticoUsado];
    const verbal = p.verbal ?? regras.confirmacaoVerbal.map(() => false);
    const fim = terminou(p.timer);
    const pronto = fim && verbal.every(Boolean);
    const caixas = regras.confirmacaoVerbal.map((c, i) =>
      caixa({ id: `v${i}`, titulo: c.titulo, detalhe: c.detalhe, marcado: verbal[i] })).join('');

    return `${cabecalho(ctx, {
        titulo: 'Tempo cumprido',
        sub: `${mmss(totalSeg(p.timer))} de ${a.tipoTempo === 'secagem' ? 'secagem natural' : 'contacto'} · ${esc(a.curto)}`, passo: 3,
      })}
      <div class="ok" role="alert">Pele seca<br>Pode aplicar os campos</div>
      <div class="duas"><section class="card" aria-labelledby="t-voz"><h2 id="t-voz">Confirmar em voz alta</h2>${caixas}</section>
      <div><button type="button" class="btn g" data-acao="confirmar" ${pronto ? '' : 'disabled aria-describedby="dica-conf"'}>Confirmado em equipa</button>
      <p id="dica-conf" class="vazio"${pronto ? ' hidden' : ''}>${fim ? 'Marque os três pontos depois de os confirmar em voz alta.' : 'Disponível no fim do tempo.'}</p>
      <button type="button" class="btn s" data-acao="humida">Ainda húmida · +1 min</button></div></div>
      ${RODAPE}`;
  },
  montar(el, ctx) {
    const p0 = ctx.prep();
    if (!terminou(p0.timer)) { p0.passo = 'secagem'; ctx.guardarPrep(p0); ctx.ir('secagem'); return null; }
    document.title = '✓ Pele seca · Pele Segura BO';

    el.querySelectorAll('[data-caixa]').forEach((b) => b.addEventListener('click', () => {
      const p = ctx.prep();
      p.verbal ??= ctx.regras.confirmacaoVerbal.map(() => false);
      const i = Number(b.dataset.caixa.slice(1));
      p.verbal[i] = !p.verbal[i];
      ctx.guardarPrep(p);
      // Atualiza no próprio ecrã (sem redesenhar), para a animação ficar só nesta caixa.
      b.setAttribute('aria-checked', String(p.verbal[i]));
      const pronto = terminou(p.timer) && p.verbal.every(Boolean);
      const conf = el.querySelector('[data-acao="confirmar"]');
      conf.disabled = !pronto;
      el.querySelector('#dica-conf').hidden = pronto;
      if (pronto) ctx.anunciar('Pode confirmar em equipa.');
    }));
    el.querySelector('[data-acao="confirmar"]').addEventListener('click', () => {
      const p = ctx.prep();
      if (!terminou(p.timer) || !(p.verbal ?? []).every(Boolean)) return;
      const agora = Date.now();
      p.confirmadoEquipa = true;
      p.horaConfirmacao = new Date(agora).toISOString();
      p.tempoRealSeg = Math.floor((agora - Date.parse(p.horaAplicacao)) / 1000);
      p.passo = 'checklist';
      ctx.guardarPrep(p);
      ctx.ir('checklist');
    });
    el.querySelector('[data-acao="humida"]').addEventListener('click', () => {
      const p = ctx.prep();
      p.timer = acrescentar(p.timer, 60);
      p.passo = 'secagem';
      ctx.guardarPrep(p);
      ctx.ir('secagem');
    });
    return null;
  },
};

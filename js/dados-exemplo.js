// Registos simulados para demonstração (marcados com simulado: true).
import { recomendar, tempoAlvo } from './motor-decisao.js';
import { calcularConforme } from './conformidade.js';
import { dataLocal } from './util.js';

// Gerador pseudoaleatório determinístico (mesmos dados em cada demonstração).
function aleatorio(semente) {
  let s = semente >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

const CASOS = [
  ['Cirurgia Geral', 'pele-integra', 0.94], ['Ortopedia', 'pele-integra', 0.92],
  ['Urgência', 'pele-integra', 0.8], ['Ginecologia', 'mucosas', 0.95],
  ['Urologia', 'mucosas', 0.93], ['Oftalmologia', 'olho', 0.97],
  ['ORL', 'ouvido-medio', 0.92], ['Neurocirurgia', 'meninges', 0.9],
];

export function gerarDadosExemplo(regras, { salas, dias = 30, porDia = 4, salaHoje, hoje = new Date() }) {
  const rnd = aleatorio(20261216);
  const registos = [];
  for (let d = dias - 1; d >= 0; d--) {
    const dia = new Date(hoje);
    dia.setDate(dia.getDate() - d);
    const n = d === 0 ? 3 : porDia;
    for (let i = 0; i < n; i++) {
      const [especialidade, local, taxa] = CASOS[Math.floor(rnd() * CASOS.length)];
      const perguntas = { alergiaCHD: rnd() < 0.05, alergiaIodo: false, alcoolContra: false, O2: local === 'pele-integra' && rnd() < 0.1 };
      const rec = recomendar(regras, { local, perguntas });
      if (rec.estado !== 'recomendado') continue;
      const aplic = new Date(dia);
      aplic.setHours(8 + i * 2, Math.floor(rnd() * 50), 0, 0);
      if (d === 0 && aplic > hoje) aplic.setTime(hoje.getTime() - (n - i) * 40 * 60000);
      const cumpre = rnd() < taxa;
      const alvo = tempoAlvo(regras, rec.antissetico, perguntas);
      const real = cumpre ? alvo + Math.floor(rnd() * 60) : Math.floor(alvo * (0.5 + rnd() * 0.4));
      const adequado = rnd() < 0.95;
      const usado = adequado ? rec.antissetico : (rec.inflamavel ? 'chd-aq' : 'chd-alc');
      const confirmado = cumpre && rnd() < 0.97;
      const checklist = [adequado, true, rnd() < 0.97, rnd() < 0.96, cumpre && confirmado, true];
      const r = {
        id: `sim-${dataLocal(dia)}-${i}`,
        sala: d === 0 ? salaHoje : salas[Math.floor(rnd() * salas.length)],
        data: dataLocal(dia),
        especialidade,
        local,
        perguntas,
        antisseticoRecomendado: rec.antissetico,
        antisseticosAceites: rec.aceites,
        antisseticoUsado: usado,
        horaAplicacao: aplic.toISOString(),
        tempoAlvoSeg: alvo,
        tempoRealSeg: real,
        confirmadoEquipa: confirmado,
        horaConfirmacao: confirmado ? new Date(aplic.getTime() + real * 1000).toISOString() : null,
        checklist,
        responsavel: rnd() < 0.9 ? ['A.R.', 'M.S.', 'J.C.', 'E.P.'][Math.floor(rnd() * 4)] : '',
        incidente: 'nenhum',
        simulado: true,
      };
      r.conforme = calcularConforme(r);
      registos.push(r);
    }
  }
  return registos;
}

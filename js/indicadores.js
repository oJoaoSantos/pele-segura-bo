// Indicadores do plano, calculados a partir dos registos.
import { antisseticoAdequado, secagemCumprida, registoCompleto, calcularConforme } from './conformidade.js';
import { dataLocal } from './util.js';

const percent = (k, n) => (n ? Math.round((100 * k) / n) : null);

export function calcularIndicadores(registos) {
  const n = registos.length;
  const contar = (f) => registos.filter(f).length;
  const grupos = new Map();
  for (const r of registos) {
    const e = r.especialidade || 'Não indicada';
    const g = grupos.get(e) ?? { especialidade: e, n: 0, secagem: 0 };
    g.n++;
    if (secagemCumprida(r)) g.secagem++;
    grupos.set(e, g);
  }
  return {
    n,
    secagemPct: percent(contar(secagemCumprida), n),
    antisseticoPct: percent(contar(antisseticoAdequado), n),
    completosPct: percent(contar(registoCompleto), n),
    confirmacaoPct: percent(contar((r) => r.confirmadoEquipa === true), n),
    conformesPct: percent(contar(calcularConforme), n),
    incendios: contar((r) => r.incidente === 'incendio'),
    queimaduras: contar((r) => r.incidente === 'queimadura'),
    porEspecialidade: [...grupos.values()]
      .map((g) => ({ ...g, pct: percent(g.secagem, g.n) }))
      .sort((a, b) => b.n - a.n || a.especialidade.localeCompare(b.especialidade, 'pt')),
  };
}

/** Filtra registos por período ('hoje' | '7' | '30' | 'todos') e sala ('' = todas). */
export function filtrarRegistos(registos, { periodo = '30', sala = '' } = {}, hoje = new Date()) {
  let desde = null;
  if (periodo === 'hoje') desde = dataLocal(hoje);
  else if (periodo !== 'todos') {
    const d = new Date(hoje);
    d.setDate(d.getDate() - Number(periodo) + 1);
    desde = dataLocal(d);
  }
  return registos.filter((r) => (!desde || r.data >= desde) && (!sala || r.sala === sala));
}

export function variacao(atual, base) {
  if (atual == null || base == null || base === '') return null;
  return atual - Number(base);
}

const sinal = (v) => (v == null ? '—' : `${v > 0 ? '+' : ''}${v} pontos`);

/** Resumo em texto simples para colar num email ou relatório. */
export function resumoTexto(ind, { linhaBase, meta, periodo, sala, hospital }) {
  const linha = (nome, v, b) =>
    `- ${nome}: ${v == null ? '—' : v + '%'} (linha de base ${b}%; ${sinal(variacao(v, b))}; meta ≥ ${meta}%: ${v != null && v >= meta ? 'atingida' : 'não atingida'})`;
  return [
    `Pele Segura BO · Relatório para o GCL-PPCIRA`,
    `${hospital} · Bloco Operatório${sala ? ' · ' + sala : ''} · ${periodo}`,
    `Preparações registadas: ${ind.n}`,
    '',
    linha('Secagem cumprida', ind.secagemPct, linhaBase.secagem),
    linha('Antissético adequado', ind.antisseticoPct, linhaBase.antisseticoAdequado),
    linha('Registos completos', ind.completosPct, linhaBase.registosCompletos),
    `- Confirmação em equipa antes do bisturi elétrico: ${ind.confirmacaoPct ?? '—'}%`,
    `- Preparações conformes (todos os critérios): ${ind.conformesPct ?? '—'}%`,
    `- Incêndios cirúrgicos: ${ind.incendios} · queimaduras: ${ind.queimaduras}`,
    '',
    'Secagem cumprida por especialidade:',
    ...ind.porEspecialidade.map((e) => `- ${e.especialidade}: ${e.pct}% (${e.n})`),
    '',
    'Dados registados na app, sem dados identificativos do doente.',
  ].join('\n');
}

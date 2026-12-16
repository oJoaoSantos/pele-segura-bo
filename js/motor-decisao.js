// Motor de decisão do antissético.
// Função pura: não conhece o DOM nem o armazenamento. Toda a lógica clínica
// vem de data/regras-clinicas.json; aqui só se aplica a tabela.

/**
 * @typedef {{alergiaCHD:boolean, alergiaIodo:boolean, alcoolContra:boolean, O2:boolean}} Perguntas
 * @typedef {{
 *   estado: 'recomendado'|'sem-opcao'|'caso-a-caso'|'protocolo',
 *   local: object,
 *   antissetico: string|null,
 *   dados: object|null,
 *   aceites: string[],
 *   porque: string|null,
 *   fontes: string[],
 *   tempoBaseSeg: number,
 *   tempoAlvoSeg: number,
 *   inflamavel: boolean,
 *   alertas: string[],
 *   mensagem: string|null,
 *   orientacoes: string[]
 * }} Recomendacao
 */

/** Componentes excluídos pelas respostas de segurança. */
export function componentesExcluidos(regras, perguntas) {
  const excl = new Set();
  for (const [pergunta, ci] of Object.entries(regras.contraindicacoes)) {
    if (perguntas?.[pergunta]) excl.add(ci.exclui);
  }
  return excl;
}

/** true se o antissético pode ser usado com estas exclusões. */
export function antisseticoPermitido(regras, id, excluidos) {
  const a = regras.antisseticos[id];
  if (!a) return false;
  return !a.contem.some((c) => excluidos.has(c));
}

/** Tempo-alvo (s) de um antissético, com os modificadores aplicáveis. */
export function tempoAlvo(regras, id, perguntas) {
  const a = regras.antisseticos[id];
  if (!a) return 0;
  const m = regras.modificadores.o2ComAlcool;
  const extra = perguntas?.O2 && a.inflamavel && m.aplicarAoTempoAlvo ? m.tempoExtraSeg : 0;
  return a.tempoSeg + extra;
}

/** Antisséticos que o utilizador pode escolher manualmente (caso a caso). */
export function opcoesManuais(regras, localId, perguntas) {
  const local = regras.locais.find((l) => l.id === localId);
  const excl = componentesExcluidos(regras, perguntas);
  for (const p of local?.proibidos ?? []) excl.add(p);
  return Object.keys(regras.antisseticos).filter((id) => antisseticoPermitido(regras, id, excl));
}

/**
 * @param {object} regras conteúdo de regras-clinicas.json
 * @param {{local:string, perguntas:Perguntas}} entrada
 * @returns {Recomendacao}
 */
export function recomendar(regras, { local: localId, perguntas = {} }) {
  const local = regras.locais.find((l) => l.id === localId);
  if (!local) throw new Error(`Local desconhecido: ${localId}`);

  const base = {
    local, antissetico: null, dados: null, aceites: [], porque: null, fontes: [],
    tempoBaseSeg: 0, tempoAlvoSeg: 0, inflamavel: false, alertas: [], mensagem: null,
    orientacoes: local.orientacoes ?? [],
  };

  // Alertas das perguntas de segurança respondidas "Sim".
  for (const [pergunta, ci] of Object.entries(regras.contraindicacoes)) {
    if (perguntas[pergunta]) base.alertas.push(ci.alerta);
  }

  if (local.tipo === 'protocolo') return { ...base, estado: 'protocolo' };
  if (local.tipo === 'caso-a-caso') return { ...base, estado: 'caso-a-caso' };

  const excluidos = componentesExcluidos(regras, perguntas);
  for (const p of local.proibidos ?? []) excluidos.add(p);

  const validas = local.opcoes.filter((o) => antisseticoPermitido(regras, o.antissetico, excluidos));

  if (validas.length === 0) {
    return { ...base, estado: 'sem-opcao', mensagem: regras.semOpcao.mensagem };
  }

  const escolhida = validas[0];
  const dados = regras.antisseticos[escolhida.antissetico];
  const aceites = local.opcoesEquivalentes ? validas.map((o) => o.antissetico) : [escolhida.antissetico];
  const alertas = [...base.alertas];
  if (perguntas.O2 && dados.inflamavel) alertas.push(regras.modificadores.o2ComAlcool.alerta);
  if (local.notaLocal) alertas.push(local.notaLocal);

  return {
    ...base,
    estado: 'recomendado',
    antissetico: escolhida.antissetico,
    dados,
    aceites,
    porque: escolhida.porque,
    fontes: escolhida.fontes ?? [],
    tempoBaseSeg: dados.tempoSeg,
    tempoAlvoSeg: tempoAlvo(regras, escolhida.antissetico, perguntas),
    inflamavel: dados.inflamavel,
    alertas,
  };
}

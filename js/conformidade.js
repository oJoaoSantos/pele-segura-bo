// Regras de conformidade de um registo (secção 4 do caderno de encargos).
// "Conforme" = antissético usado igual ao recomendado (ou a uma opção
// equivalente) + tempo real ≥ tempo-alvo + confirmação em equipa + checklist 6/6.

export function antisseticoAdequado(r) {
  const aceites = r.antisseticosAceites?.length ? r.antisseticosAceites : [r.antisseticoRecomendado];
  return !!r.antisseticoUsado && aceites.includes(r.antisseticoUsado);
}

export function secagemCumprida(r) {
  return Number.isFinite(r.tempoRealSeg) && Number.isFinite(r.tempoAlvoSeg) && r.tempoRealSeg >= r.tempoAlvoSeg;
}

export function checklistCompleta(r) {
  return Array.isArray(r.checklist) && r.checklist.length === 6 && r.checklist.every((x) => x === true);
}

export function calcularConforme(r) {
  return antisseticoAdequado(r) && secagemCumprida(r) && r.confirmadoEquipa === true && checklistCompleta(r);
}

const preenchido = (v) => v != null && String(v).trim() !== '';

/** Registo completo = todos os campos do registo intraoperatório preenchidos. */
export function registoCompleto(r) {
  const campos = ['sala', 'data', 'especialidade', 'local', 'antisseticoUsado', 'horaAplicacao', 'responsavel'];
  return (
    campos.every((c) => preenchido(r[c])) &&
    Number.isFinite(r.tempoAlvoSeg) &&
    Number.isFinite(r.tempoRealSeg) &&
    typeof r.confirmadoEquipa === 'boolean' &&
    (!r.confirmadoEquipa || preenchido(r.horaConfirmacao)) &&
    Array.isArray(r.checklist) && r.checklist.length === 6
  );
}

/** Motivos de não conformidade, para mostrar no histórico. */
export function motivosNaoConforme(r) {
  const m = [];
  if (!antisseticoAdequado(r)) m.push('Antissético diferente do recomendado');
  if (!secagemCumprida(r)) m.push('Campos antes do tempo');
  if (r.confirmadoEquipa !== true) m.push('Sem confirmação em equipa');
  if (!checklistCompleta(r)) m.push('Checklist incompleta');
  return m;
}

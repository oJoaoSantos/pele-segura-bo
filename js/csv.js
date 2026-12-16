// Exportação CSV para o Excel (PT): UTF-8 com BOM, separador ";" e CRLF.
import { calcularConforme, secagemCumprida } from './conformidade.js';
import { hhmm, mmss } from './util.js';

export const BOM = '﻿';

export function campoCSV(v) {
  if (v == null) return '';
  const s = String(v);
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function gerarCSV(cabecalho, linhas, sep = ';') {
  return BOM + [cabecalho, ...linhas].map((l) => l.map(campoCSV).join(sep)).join('\r\n') + '\r\n';
}

const simNao = (b) => (b === true ? 'Sim' : b === false ? 'Não' : '');

export function registosParaCSV(registos, regras) {
  const nome = (id) => regras.antisseticos[id]?.nome ?? id ?? '';
  const local = (id) => regras.locais.find((l) => l.id === id)?.rotulo ?? id ?? '';
  const cab = [
    'ID', 'Sala', 'Data', 'Especialidade', 'Local',
    'Alergia CHD', 'Alergia iodo', 'Álcool contraindicado', 'O2/N2O junto ao campo',
    'Antissético recomendado', 'Antissético usado', 'Hora de aplicação',
    'Tempo-alvo (s)', 'Tempo real (s)', 'Tempo real (m:ss)', 'Secagem cumprida',
    'Confirmado em equipa', 'Hora de confirmação',
    'Checklist 1', 'Checklist 2', 'Checklist 3', 'Checklist 4', 'Checklist 5', 'Checklist 6',
    'Checklist (n/6)', 'Responsável', 'Incidente', 'Conforme', 'Simulado',
  ];
  const linhas = [...registos]
    .sort((a, b) => (a.horaAplicacao ?? '').localeCompare(b.horaAplicacao ?? ''))
    .map((r) => [
      r.id, r.sala, r.data, r.especialidade, local(r.local),
      simNao(r.perguntas?.alergiaCHD), simNao(r.perguntas?.alergiaIodo), simNao(r.perguntas?.alcoolContra), simNao(r.perguntas?.O2),
      r.antisseticoRecomendado ? nome(r.antisseticoRecomendado) : 'Caso a caso / protocolo',
      nome(r.antisseticoUsado), hhmm(r.horaAplicacao),
      r.tempoAlvoSeg, r.tempoRealSeg, mmss(r.tempoRealSeg), simNao(secagemCumprida(r)),
      simNao(r.confirmadoEquipa), r.horaConfirmacao ? hhmm(r.horaConfirmacao) : '',
      ...(r.checklist ?? []).map(simNao),
      `${(r.checklist ?? []).filter(Boolean).length}/6`,
      r.responsavel, { incendio: 'Incêndio', queimadura: 'Queimadura' }[r.incidente] ?? 'Nenhum',
      simNao(calcularConforme(r)), simNao(!!r.simulado),
    ]);
  return gerarCSV(cab, linhas);
}

/** Descarrega um texto como ficheiro (só no browser). */
export function descarregar(nomeFicheiro, texto, tipo = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nomeFicheiro });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

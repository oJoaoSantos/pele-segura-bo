import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcularConforme, registoCompleto, secagemCumprida, motivosNaoConforme } from '../js/conformidade.js';
import { calcularIndicadores, filtrarRegistos } from '../js/indicadores.js';
import { registosParaCSV, campoCSV, BOM } from '../js/csv.js';
import { criarTimer, restanteSeg, pausar, retomar, acrescentar, terminou } from '../js/temporizador.js';
import { construirRegisto } from '../js/ecras/6-checklist.js';
import { gerarDadosExemplo } from '../js/dados-exemplo.js';

const regras = JSON.parse(readFileSync(new URL('../data/regras-clinicas.json', import.meta.url), 'utf8'));

const base = () => ({
  id: 'x', sala: 'Sala 3', data: '2026-12-16', especialidade: 'Cirurgia Geral', local: 'pele-integra',
  perguntas: { alergiaCHD: false, alergiaIodo: false, alcoolContra: false, O2: false },
  antisseticoRecomendado: 'chd-alc', antisseticosAceites: ['chd-alc'], antisseticoUsado: 'chd-alc',
  horaAplicacao: '2026-12-16T09:42:00.000Z', tempoAlvoSeg: 180, tempoRealSeg: 185,
  confirmadoEquipa: true, horaConfirmacao: '2026-12-16T09:45:05.000Z',
  checklist: [true, true, true, true, true, true], responsavel: 'A.R.', incidente: 'nenhum',
});

// --- Conformidade -----------------------------------------------------------
test('Registo completo e dentro do tempo é conforme', () => {
  assert.equal(calcularConforme(base()), true);
  assert.equal(registoCompleto(base()), true);
});

test('Secagem abaixo do tempo → não conforme, com motivo "Campos antes do tempo"', () => {
  const r = { ...base(), tempoRealSeg: 110 };
  assert.equal(secagemCumprida(r), false);
  assert.equal(calcularConforme(r), false);
  assert.ok(motivosNaoConforme(r).includes('Campos antes do tempo'));
});

test('Antissético diferente, sem confirmação ou checklist 5/6 → não conforme', () => {
  assert.equal(calcularConforme({ ...base(), antisseticoUsado: 'pvpi-alc' }), false);
  assert.equal(calcularConforme({ ...base(), confirmadoEquipa: false }), false);
  assert.equal(calcularConforme({ ...base(), checklist: [true, true, true, false, true, true] }), false);
});

test('Opções equivalentes (mucosas) contam como antissético adequado', () => {
  const r = { ...base(), local: 'mucosas', antisseticoRecomendado: 'chd-aq', antisseticosAceites: ['chd-aq', 'pvpi-aq'], antisseticoUsado: 'pvpi-aq' };
  assert.equal(calcularConforme(r), true);
});

test('Sem responsável ou sem especialidade → registo incompleto', () => {
  assert.equal(registoCompleto({ ...base(), responsavel: '' }), false);
  assert.equal(registoCompleto({ ...base(), especialidade: '' }), false);
});

// --- Registo construído a partir da preparação ------------------------------
test('construirRegisto: checklist automática e campos sem dados do doente', () => {
  const p = { ...base(), tecnica: [true, true, true, true], checkManual: { 3: true }, responsavel: 'A.R.' };
  delete p.checklist;
  const r = construirRegisto(p);
  assert.deepEqual(r.checklist, [true, true, true, true, true, true]);
  assert.equal(r.conforme, true);
  const chaves = Object.keys(r).join(' ').toLowerCase();
  for (const proibido of ['nome', 'processo', 'nascimento']) assert.ok(!chaves.includes(proibido));
});

test('construirRegisto: campos antes do tempo → item 5 falha e não conforme', () => {
  const p = { ...base(), tempoRealSeg: 100, confirmadoEquipa: false, horaConfirmacao: null, tecnica: [1, 1, 1, 1], checkManual: { 3: true } };
  const r = construirRegisto(p);
  assert.equal(r.checklist[4], false);
  assert.equal(r.conforme, false);
});

// --- Indicadores ------------------------------------------------------------
test('Indicadores: um registo abaixo do tempo baixa a % de secagem e aparece por especialidade', () => {
  const rs = [base(), { ...base(), id: 'y', tempoRealSeg: 110 }, { ...base(), id: 'z', especialidade: 'Urgência', incidente: 'queimadura' }];
  const i = calcularIndicadores(rs);
  assert.equal(i.n, 3);
  assert.equal(i.secagemPct, 67);
  assert.equal(i.antisseticoPct, 100);
  assert.equal(i.queimaduras, 1);
  assert.deepEqual(i.porEspecialidade.find((e) => e.especialidade === 'Cirurgia Geral'), { especialidade: 'Cirurgia Geral', n: 2, secagem: 1, pct: 50 });
});

test('Indicadores sem registos → nulos, sem divisão por zero', () => {
  const i = calcularIndicadores([]);
  assert.equal(i.secagemPct, null);
  assert.equal(i.incendios, 0);
});

test('Filtro por período e sala', () => {
  const rs = [{ ...base(), data: '2026-12-16' }, { ...base(), data: '2026-11-01' }, { ...base(), data: '2026-12-15', sala: 'Sala 1' }];
  const hoje = new Date(2026, 11, 16, 12);
  assert.equal(filtrarRegistos(rs, { periodo: 'hoje' }, hoje).length, 1);
  assert.equal(filtrarRegistos(rs, { periodo: '7' }, hoje).length, 2);
  assert.equal(filtrarRegistos(rs, { periodo: 'todos', sala: 'Sala 1' }, hoje).length, 1);
});

// --- CSV --------------------------------------------------------------------
test('CSV: UTF-8 com BOM, separador ";", CRLF e acentos', () => {
  const csv = registosParaCSV([base(), { ...base(), id: 'y', tempoRealSeg: 110, especialidade: 'Urgência; noite' }], regras);
  assert.ok(csv.startsWith(BOM));
  assert.ok(csv.includes('\r\n'));
  const [cab, l1, l2] = csv.slice(1).split('\r\n');
  assert.ok(cab.includes('Antissético usado'));
  assert.ok(l1.includes('Clorexidina 2% em álcool 70%'));
  assert.ok(l1.includes('Pele íntegra'));
  assert.ok(l2.includes('"Urgência; noite"'));
  assert.ok(l2.endsWith('Não;Não'), 'não conforme e não simulado');
  assert.equal(cab.split(';').length, l1.split(';').length);
  // O BOM em bytes: EF BB BF
  assert.deepEqual([...Buffer.from(csv, 'utf8').subarray(0, 3)], [0xef, 0xbb, 0xbf]);
});

test('campoCSV escapa aspas', () => {
  assert.equal(campoCSV('a"b'), '"a""b"');
  assert.equal(campoCSV(null), '');
});

// --- Temporizador pelo relógio ---------------------------------------------
test('Temporizador calcula pelo relógio, com pausa e +1 min', () => {
  let t = criarTimer(180, 0);
  assert.equal(restanteSeg(t, 60_000), 120);
  t = pausar(t, 60_000);
  assert.equal(restanteSeg(t, 600_000), 120, 'em pausa não conta');
  t = retomar(t, 600_000);
  assert.equal(restanteSeg(t, 660_000), 60);
  t = acrescentar(t, 60, 660_000);
  assert.equal(restanteSeg(t, 660_000), 120);
  assert.equal(terminou(t, 780_000), true);
});

test('"Ainda húmida · +1 min" depois do fim dá mais 1 minuto real', () => {
  let t = criarTimer(180, 0);
  t = acrescentar(t, 60, 200_000); // 20 s depois do fim
  assert.equal(restanteSeg(t, 200_000), 60);
});

// --- Dados de exemplo -------------------------------------------------------
test('Dados de exemplo: simulados, coerentes e sem dados do doente', () => {
  const rs = gerarDadosExemplo(regras, { salas: ['Sala 1', 'Sala 3'], salaHoje: 'Sala 3', hoje: new Date(2026, 11, 16, 18) });
  assert.ok(rs.length > 50);
  assert.ok(rs.every((r) => r.simulado && r.checklist.length === 6));
  const i = calcularIndicadores(rs);
  assert.ok(i.secagemPct > 70 && i.secagemPct < 100);
});

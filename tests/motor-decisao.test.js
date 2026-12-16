import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { recomendar, opcoesManuais } from '../js/motor-decisao.js';

const regras = JSON.parse(readFileSync(new URL('../data/regras-clinicas.json', import.meta.url), 'utf8'));
const NAO = { alergiaCHD: false, alergiaIodo: false, alcoolContra: false, O2: false };
const r = (local, p = {}) => recomendar(regras, { local, perguntas: { ...NAO, ...p } });
const temCHD = (id) => regras.antisseticos[id].contem.includes('chd');
const temIodo = (id) => regras.antisseticos[id].contem.includes('iodo');

// --- Tabela 2.2, linha a linha -------------------------------------------
test('Pele íntegra sem contraindicações → CHD 2% alcoólica, 3:00, inflamável', () => {
  const x = r('pele-integra');
  assert.equal(x.estado, 'recomendado');
  assert.equal(x.antissetico, 'chd-alc');
  assert.equal(x.dados.nome, 'Clorexidina 2% em álcool 70%');
  assert.equal(x.tempoAlvoSeg, 180);
  assert.equal(x.inflamavel, true);
});

test('Alergia à CHD (pele íntegra) → PVP-I alcoólica, 3:00, inflamável', () => {
  const x = r('pele-integra', { alergiaCHD: true });
  assert.equal(x.antissetico, 'pvpi-alc');
  assert.equal(x.tempoAlvoSeg, 180);
  assert.equal(x.inflamavel, true);
});

test('Mucosas → solução aquosa (CHD aquosa ou PVP-I aquosa), 2:00', () => {
  const x = r('mucosas');
  assert.equal(x.antissetico, 'chd-aq');
  assert.deepEqual(x.aceites.sort(), ['chd-aq', 'pvpi-aq']);
  assert.equal(x.tempoAlvoSeg, 120);
  assert.equal(x.inflamavel, false);
});

test('Olho → PVP-I aquosa 5%, nunca CHD', () => {
  const x = r('olho');
  assert.equal(x.antissetico, 'pvpi-aq-5');
  assert.equal(x.tempoAlvoSeg, 120);
  for (const p of [{}, { alergiaIodo: true }, { alcoolContra: true }]) {
    const y = r('olho', p);
    assert.ok(!y.aceites.some(temCHD));
  }
});

test('Ouvido médio → PVP-I aquosa, nunca CHD', () => {
  assert.equal(r('ouvido-medio').antissetico, 'pvpi-aq');
  for (const p of [{}, { alergiaIodo: true }, { alergiaCHD: true }]) {
    assert.ok(!r('ouvido-medio', p).aceites.some(temCHD));
  }
});

test('Meninges expostas → PVP-I, sem CHD, com nota do protocolo da especialidade', () => {
  const x = r('meninges');
  assert.equal(x.antissetico, 'pvpi-aq');
  assert.ok(x.alertas.some((a) => a.includes('protocolo da especialidade')));
  assert.ok(!x.aceites.some(temCHD));
});

test('Feridas, queimados ou pele não íntegra → solução aquosa', () => {
  const x = r('pele-nao-integra');
  assert.deepEqual(x.aceites.sort(), ['chd-aq', 'pvpi-aq']);
  assert.equal(x.inflamavel, false);
});

test('Recém-nascido → caso a caso, com orientações de volume mínimo e queimaduras', () => {
  const x = r('recem-nascido');
  assert.equal(x.estado, 'caso-a-caso');
  assert.equal(x.antissetico, null);
  assert.ok(x.orientacoes.some((o) => o.includes('volume mínimo')));
  assert.ok(x.orientacoes.some((o) => o.includes('queimaduras')));
});

test('Outro → encaminha para o protocolo', () => {
  assert.equal(r('outro').estado, 'protocolo');
});

test('Álcool contraindicado (pele íntegra) → CHD aquosa', () => {
  const x = r('pele-integra', { alcoolContra: true });
  assert.equal(x.antissetico, 'chd-aq');
  assert.equal(x.inflamavel, false);
});

test('Álcool e CHD contraindicados (pele íntegra) → PVP-I aquosa', () => {
  assert.equal(r('pele-integra', { alcoolContra: true, alergiaCHD: true }).antissetico, 'pvpi-aq');
});

// --- Combinações ------------------------------------------------------------
test('Alergia ao iodo + alergia à CHD → sem opção segura (todos os locais com antissético)', () => {
  for (const l of regras.locais.filter((l) => l.tipo === 'antissetico')) {
    const x = r(l.id, { alergiaIodo: true, alergiaCHD: true });
    assert.equal(x.estado, 'sem-opcao', l.id);
    assert.match(x.mensagem, /Sem opção segura na app/);
  }
});

test('Alergia ao iodo → nunca PVP-I, com aviso, em qualquer local e combinação', () => {
  const combos = [{}, { alcoolContra: true }, { O2: true }, { alcoolContra: true, O2: true }];
  for (const l of regras.locais) {
    for (const c of combos) {
      const x = r(l.id, { alergiaIodo: true, ...c });
      assert.ok(!x.aceites.some(temIodo), `${l.id} ${JSON.stringify(c)}`);
      assert.ok(x.alertas.some((a) => a.includes('Alergia ao iodo')));
      assert.ok(!opcoesManuais(regras, l.id, { alergiaIodo: true, ...c }).some(temIodo));
    }
  }
});

test('Alergia ao iodo → propõe alternativa aquosa com CHD quando possível', () => {
  assert.deepEqual(r('mucosas', { alergiaIodo: true }).aceites, ['chd-aq']);
  assert.deepEqual(r('pele-nao-integra', { alergiaIodo: true }).aceites, ['chd-aq']);
  assert.equal(r('pele-integra', { alergiaIodo: true, alcoolContra: true }).antissetico, 'chd-aq');
});

test('Alergia ao iodo em olho, ouvido médio ou meninges → sem opção segura', () => {
  for (const l of ['olho', 'ouvido-medio', 'meninges']) {
    assert.equal(r(l, { alergiaIodo: true }).estado, 'sem-opcao', l);
  }
});

test('O₂ junto ao campo + alcoólico → alerta reforçado e +1 min', () => {
  const x = r('pele-integra', { O2: true });
  assert.equal(x.tempoAlvoSeg, 240);
  assert.ok(x.alertas.some((a) => a.includes('Alerta reforçado de incêndio')));
  const y = r('pele-integra', { O2: true, alergiaCHD: true });
  assert.equal(y.antissetico, 'pvpi-alc');
  assert.equal(y.tempoAlvoSeg, 240);
});

test('O₂ junto ao campo + aquoso → sem alerta reforçado nem tempo extra', () => {
  const x = r('mucosas', { O2: true });
  assert.equal(x.tempoAlvoSeg, 120);
  assert.ok(!x.alertas.some((a) => a.includes('Alerta reforçado')));
});

test('Nenhuma recomendação aquosa para mucosas, pele não íntegra, olho, ouvido ou meninges leva álcool', () => {
  for (const l of ['mucosas', 'pele-nao-integra', 'olho', 'ouvido-medio', 'meninges']) {
    assert.equal(r(l).inflamavel, false, l);
  }
});

// --- Integridade do ficheiro de regras -------------------------------------
test('Todas as opções referem antisséticos e fontes existentes', () => {
  for (const l of regras.locais) {
    for (const o of l.opcoes) {
      assert.ok(regras.antisseticos[o.antissetico], `${l.id}: ${o.antissetico}`);
      for (const f of o.fontes ?? []) assert.ok(regras.fontes[f], `${l.id}: fonte ${f}`);
    }
  }
  assert.equal(regras.checklist.length, 6);
});

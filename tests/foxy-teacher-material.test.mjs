import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { foxyMaterialBrief, foxyMaterialFormat, foxyMaterialInstruction, foxyMaterialRequest, teacherMaterialFormats, teacherMaterialKindLabel } from '../src/core/domain/foxy/foxy-material.ts';
import { isFoxMindMarkdown } from '../src/core/domain/documents/foxmind-document.ts';
import { GeminiFoxyTextAdapter } from '../apps/api/src/modules/foxy/turns/infrastructure/providers/foxy-adapter.ts';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const document = () => ({
  title: 'La luz se desvía al cambiar de medio',
  dek: 'Cuando la luz pasa del aire al agua cambia de velocidad y de dirección.',
  objectives: ['Explicar por qué se desvía la luz.', 'Reconocer la refracción en situaciones cotidianas.'],
  sections: [{ heading: 'La velocidad cambia con el medio', notes: [], blocks: [
    { type: 'paragraph', text: 'La luz viaja más lento en el agua que en el aire, y por eso cambia de dirección al entrar.' },
    { type: 'key', text: 'La refracción es el cambio de dirección de la luz al pasar de un medio a otro.' },
    { type: 'check', question: '¿Qué cambia cuando la luz entra al agua?', answer: 'Su velocidad y su dirección.' },
  ] }],
  checks: [{ question: '¿Por qué una cuchara parece quebrada en un vaso?', answer: 'Porque la luz se refracta al salir del agua.' }],
  sources: ['Apunte de la cátedra, Unidad 2.'],
});
const answer = (changes = {}) => ({ schemaVersion: 'foxy-text-response-v1', status: 'READY', title: 'Refracción', markdown: '',
  references: [], warnings: [], missingInformation: [], document: document(), ...changes });
const input = message => ({ mode: 'GENERAL', purpose: 'STUDY_MATERIAL', message, curriculum: null, sources: [], documents: [], warnings: [],
  signal: new AbortController().signal });
function adapter(json) {
  const calls = [];
  const client = { models: {
    countTokens: async () => ({ totalTokens: 20 }),
    generateContent: async params => { calls.push(params); return { text: JSON.stringify(json), candidates: [{ finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 20, candidatesTokenCount: 30 } }; },
  } };
  return { calls, adapter: new GeminiFoxyTextAdapter({ client, configuration: { model: 'gemini-synthetic', maxInputTokens: 100_000, maxOutputTokens: 4096, deadlineMs: 1000 } }) };
}

test('F3: el pedido lleva el formato del material y se lee de vuelta', () => {
  for (const format of teacherMaterialFormats) {
    const message = foxyMaterialRequest(format, 'Refracción para 4.° año');
    assert.equal(foxyMaterialFormat(message), format);
    assert.equal(foxyMaterialBrief(message), 'Refracción para 4.° año');
  }
  assert.equal(foxyMaterialRequest('guia-lectura', 'Capítulo 2'), 'Formato del material: guía de lectura.\nCapítulo 2');
  assert.equal(foxyMaterialFormat('Prepará un apunte sobre refracción.'), null);
  assert.equal(foxyMaterialFormat('Mirá esto.\nFormato del material: ficha.'), null, 'sólo cuenta la primera línea');
  assert.deepEqual(teacherMaterialFormats.map(teacherMaterialKindLabel), ['Apunte', 'Guía teórica', 'Guía de lectura', 'Ficha de repaso']);
  assert.match(foxyMaterialInstruction('guia-lectura'), /antes de leer.*source con la cita exacta/s);
  assert.match(foxyMaterialInstruction('ficha'), /Sin párrafos largos/);
});

test('F3: con formato, Foxy pide un documento FoxMind y guarda su Markdown canónico', async () => {
  const f = adapter(answer());
  const result = await f.adapter.generate(input(foxyMaterialRequest('guia-teorica', 'Refracción')));
  assert.equal(result.json.title, 'La luz se desvía al cambiar de medio');
  assert.ok(isFoxMindMarkdown(result.json.markdown));
  assert.match(result.json.markdown, /^## La velocidad cambia con el medio$/m);
  const call = f.calls.at(-1);
  assert.match(call.config.systemInstruction, /formato FoxMind.*material teórico por secciones/s);
  assert.ok(call.config.responseJsonSchema.required.includes('document'));
  // Incumplir la guía de redacción rechaza el documento.
  const rough = document();
  rough.sections[0].heading = 'Introducción';
  await assert.rejects(adapter(answer({ document: rough })).adapter.generate(input(foxyMaterialRequest('apunte', 'Refracción'))), { code: 'INVALID_AI_OUTPUT' });
  await assert.rejects(adapter(answer({ document: null })).adapter.generate(input(foxyMaterialRequest('apunte', 'Refracción'))), { code: 'INVALID_AI_OUTPUT' });
  const insufficient = await adapter(answer({ status: 'INSUFFICIENT_CONTENT', document: null, missingInformation: ['Falta la fuente.'] }))
    .adapter.generate(input(foxyMaterialRequest('apunte', 'Refracción')));
  assert.equal(insufficient.json.markdown, '');
});

test('F3: sin la línea de formato, el apunte sigue en Markdown libre', async () => {
  const { document: _document, ...legacy } = answer({ markdown: '## Refracción\n\nLa luz se desvía.' });
  const f = adapter(legacy);
  const result = await f.adapter.generate(input('Prepará un apunte sobre refracción.'));
  assert.match(result.json.markdown, /La luz se desvía/);
  assert.ok(!f.calls.at(-1).config.responseJsonSchema.required.includes('document'));
  await assert.rejects(adapter(answer({ markdown: 'Texto' })).adapter.generate(input('Prepará un apunte sobre refracción.')), { code: 'INVALID_AI_OUTPUT' });
});

test('F3: «Preparar un apunte» ofrece los cuatro formatos y la conversación muestra cuál se pidió', async () => {
  const { FoxyToolDialog } = componentWithPorts('apps/web/src/features/foxy/tools/foxy-tool-dialog.tsx', {});
  const sent = [];
  const view = hookView(FoxyToolDialog, { title: 'Preparar un apunte', contextName: 'General', materialCount: 0, topics: [], inline: true,
    initialBrief: foxyMaterialRequest('ficha', 'Refracción'), onPrepare: async (...args) => { sent.push(args); return true; }, onClose() {} });
  try {
    await view.flush();
    const radios = descendants(view.tree, node => node.type === 'input' && node.props.type === 'radio');
    assert.deepEqual(radios.map(radio => radio.props.value), [...teacherMaterialFormats]);
    assert.equal(radios.find(radio => radio.props.checked).props.value, 'ficha');
    assert.equal(descendants(view.tree, node => node.type === 'textarea')[0].props.value, 'Refracción');
    radios.find(radio => radio.props.value === 'guia-lectura').props.onChange(); await view.flush();
    descendants(view.tree, node => node.type === 'form')[0].props.onSubmit({ preventDefault() {} }); await view.flush();
    assert.equal(sent[0][0], 'Formato del material: guía de lectura.\nRefracción');
  } finally { view.close(); }
  const { foxyRequestDisplay } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-request-display.ts');
  assert.deepEqual(foxyRequestDisplay(foxyMaterialRequest('guia-teorica', 'Refracción')), { label: 'Material · Material teórico por secciones', text: 'Refracción' });
  const plan = renderToStaticMarkup(createElement(loadTsModule('apps/web/src/features/foxy/tools/foxy-tool-dialog.tsx').FoxyToolDialog,
    { title: 'Planificar una clase', contextName: 'General', materialCount: 0, topics: [], onPrepare: async () => true, onClose() {} }));
  assert.doesNotMatch(plan, /Formato del material/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { executeStudy } from '../apps/api/src/modules/study/generation/application/study-engine.ts';
import { citedReferences } from '../apps/api/src/modules/study/generation/application/study-citations.ts';
import { studySchemaFor } from '../apps/api/src/modules/study/generation/infrastructure/providers/study-response-schema.ts';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const topics = [{ id: 't1', title: 'Célula' }];
const sources = [
  { id: 's1', version: 'v1', title: 'Biología', text: 'Las células   poseen una membrana plasmática que regula el paso de sustancias.' },
  { id: 's2', version: 'v1', title: 'Guía', text: 'Texto de la guía.' },
];
const pdf = [{ sourceRef: { id: 's2', version: 'v1' }, document: { kind: 'pdf', bytes: new Uint8Array([1]) } }];

test('11k: la página y el pasaje se conservan sólo si son válidos', () => {
  const refs = [{ id: 's1', version: 'v1' }, { id: 's2', version: 'v1' }];
  assert.deepEqual(citedReferences([
    { id: 's1', version: 'v1', locator: '  pág. 3 ', quote: 'las células poseen una MEMBRANA plasmática' },
    { id: 's2', version: 'v1', locator: '', quote: 'Lo que diga el PDF' },
  ], refs, sources, pdf), [
    { id: 's1', version: 'v1', locator: 'pág. 3', quote: 'las células poseen una MEMBRANA plasmática' },
    { id: 's2', version: 'v1', quote: 'Lo que diga el PDF' },
  ], 'el pasaje de texto aparece sin distinguir mayúsculas ni espacios; el de un PDF se guarda como llegó');
  assert.deepEqual(citedReferences([{ id: 's1', version: 'v1', locator: 'x'.repeat(81), quote: 'Un pasaje que no está en el material' }], [refs[0]], sources, []),
    [{ id: 's1', version: 'v1' }], 'un pasaje inventado o una página demasiado larga se descartan sin rechazar la respuesta');
  assert.deepEqual(citedReferences([{ id: 's1', version: 'v1', locator: 'pág.\u0007 3', quote: 'y'.repeat(301) }], [refs[0]], sources, []),
    [{ id: 's1', version: 'v1' }], 'caracteres de control o un pasaje de más de 300 caracteres también');
  assert.deepEqual(citedReferences(undefined, [refs[0]], sources, []), [{ id: 's1', version: 'v1' }]);
});

test('11k: el esquema pide página y pasaje sólo en las respuestas del chat', () => {
  const context = { topics: [{ id: 't1' }], sources: [{ id: 's1', version: 'v1' }], questionCount: 5 };
  const chat = studySchemaFor({ ...context, action: 'CHAT' });
  const item = chat.properties.sourceRefs.items.anyOf[0];
  assert.deepEqual(item.required, ['id', 'version', 'locator', 'quote']);
  assert.equal(item.properties.quote.maxLength, 300);
  assert.equal(item.properties.locator.maxLength, 80);
  assert.deepEqual(chat.properties.practice.properties.questions.items.properties.sourceRefs.items.anyOf[0].required, ['id', 'version'],
    'las fuentes de cada pregunta no cambian');
  assert.deepEqual(studySchemaFor({ ...context, action: 'NOTE' }).properties.sourceRefs.items.anyOf[0].required, ['id', 'version', 'locator', 'quote'],
    'el apunte con documento también');
  assert.deepEqual(studySchemaFor({ ...context, action: 'QUIZ' }).properties.sourceRefs.items.anyOf[0].required, ['id', 'version']);
});

test('11k: la respuesta del chat llega con su página y su pasaje, y la práctica no lo pide', async () => {
  let system = '';
  const answer = { status: 'COMPLETE', title: 'La membrana', markdown: 'La membrana regula el paso.', missingInformation: [],
    sourceRefs: [{ id: 's1', version: 'v1', locator: 'pág. 3', quote: 'regula el paso de sustancias' }] };
  const result = await executeStudy({ action: 'CHAT', message: '¿Qué hace la membrana?', topics, sources: [sources[0]] },
    { async generate(input) { system = input.system; return answer; } });
  assert.match(system, /incluí locator, la página o sección/u);
  assert.deepEqual(result.sourceRefs, [{ id: 's1', version: 'v1', locator: 'pág. 3', quote: 'regula el paso de sustancias' }]);
  const anterior = await executeStudy({ action: 'EXPLANATION', message: 'Explicame', topics, sources: [sources[0]] },
    { async generate() { return { ...answer, sourceRefs: [{ id: 's1', version: 'v1' }] }; } });
  assert.deepEqual(anterior.sourceRefs, [{ id: 's1', version: 'v1' }], 'una respuesta sin los campos nuevos sigue siendo válida');
  await executeStudy({ action: 'QUIZ', message: 'Practicar', topics, sources: [sources[0]], questionCount: 1 },
    { async generate(input) { system = input.system; throw new Error('corte'); } }).catch(() => {});
  assert.doesNotMatch(system, /incluí locator/u);
});

test('11k: la ventana de fuentes muestra la página y el pasaje citados', () => {
  const { StudySourcesDialog } = loadTsModule('apps/web/src/features/study/conversations/presentation/study-sources-dialog.tsx');
  const html = renderToStaticMarkup(StudySourcesDialog({ citedSources: [{ id: 's1', version: 'v1', locator: 'pág. 3', quote: 'regula el paso de sustancias' }, { id: 's2', version: 'v1' }],
    sources: [{ id: 's1', version: 'v1', title: 'Biología' }, { id: 's2', version: 'v1', title: 'Guía' }], attachments: [], onClose() {} }).props.children);
  assert.match(html, /Biología<\/strong><small> · pág\. 3<\/small><\/p><blockquote class="fmr-extracto">«regula el paso de sustancias»<\/blockquote>/u);
  assert.match(html, /<li><p><strong>Guía<\/strong><\/p><\/li>/u);
});

test('citar dos pasajes del mismo material no rechaza la respuesta y conserva la primera cita comprobada', async () => {
  const answer = refs => ({ status: 'COMPLETE', title: 'La membrana', markdown: 'La membrana regula el paso.', missingInformation: [], sourceRefs: refs });
  const ask = refs => executeStudy({ action: 'CHAT', message: '¿Qué hace la membrana?', topics, sources: [sources[0]] }, { async generate() { return answer(refs); } });
  const mala = { id: 's1', version: 'v1', locator: 'pág. 1', quote: 'Un pasaje que no está' };
  const buena = { id: 's1', version: 'v1', locator: 'pág. 3', quote: 'regula el paso de sustancias' };
  assert.deepEqual((await ask([buena, buena])).sourceRefs, [buena]);
  assert.deepEqual((await ask([mala, buena])).sourceRefs, [buena], 'la página acompaña a su propio pasaje');
  assert.deepEqual((await ask([mala, mala])).sourceRefs, [{ id: 's1', version: 'v1', locator: 'pág. 1' }]);
  await assert.rejects(ask([buena, { ...buena, id: 'ajena' }]), /INVALID_STUDY_SOURCE/u, 'una fuente ajena sigue rechazada');
});

test('si falta material, un título vacío no rechaza el aviso; en una respuesta completa sí', async () => {
  const ask = answer => executeStudy({ action: 'CHAT', message: '¿Y la mitosis?', topics, sources: [sources[0]] }, { async generate() { return answer; } });
  const falta = { status: 'INSUFFICIENT', title: '', markdown: '', sourceRefs: [], missingInformation: ['Un apunte sobre mitosis.'] };
  assert.deepEqual([(await ask(falta)).title, (await ask({ ...falta, title: 'Mitosis' })).title], ['Falta material', 'Mitosis']);
  await assert.rejects(ask({ status: 'COMPLETE', title: '', markdown: 'Texto', sourceRefs: [{ id: 's1', version: 'v1' }], missingInformation: [] }));
});

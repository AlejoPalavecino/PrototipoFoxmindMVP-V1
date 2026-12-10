import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { foxyPromptVersion, supportsFoxyPromptVersion } from '../apps/api/src/platform/ai/execution-snapshot.ts';
import {
  foxyInstructionFor, foxyMaterialResponseSchema, foxyQuizResponseSchema, foxyResponseSchema, withFoxyQuotes,
} from '../apps/api/src/modules/foxy/turns/infrastructure/providers/foxy-prompt.ts';
import { foxyResponse } from '../apps/api/src/modules/foxy/turns/infrastructure/providers/foxy-response.ts';
import { workerAnswer } from '../apps/api/src/modules/foxy/turns/infrastructure/worker-output.ts';
import { mapFoxyCitations } from '../apps/api/src/modules/foxy/citations/infrastructure/citation-mapping.ts';
import { createFoxyCitationService } from '../apps/api/src/modules/foxy/citations/application/citation-service.ts';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Corte 9, TASK-006: cada fuente citada trae el fragmento que Foxy usó (`FoxyCitation.excerpt`), desde foxy-chat-v9.

const passage = 'La fotosíntesis transforma la luz en energía química dentro de los cloroplastos.';
const input = (documents = []) => ({
  mode: 'CLASSROOM', purpose: 'CHAT', message: 'Explicá la fotosíntesis.', curriculum: null, warnings: [], signal: new AbortController().signal,
  sources: [{ sourceKey: 's1', title: 'Apunte', kind: 'MATERIAL', text: `Introducción.\n${passage}\nCierre.`, documentKeys: documents.map(d => d.documentKey) }],
  documents,
});
const result = references => ({ finish: 'stop', usage: { inputTokens: 10, outputTokens: 5 }, text: JSON.stringify({
  schemaVersion: 'foxy-text-response-v1', status: 'READY', title: 'Fotosíntesis', markdown: 'Respuesta.', references, warnings: [], missingInformation: [] }) });

test('la versión vigente es foxy-chat-v9, conserva las instrucciones de v8 y pide el fragmento sólo a partir de v9', () => {
  assert.equal(foxyPromptVersion, 'foxy-chat-v9');
  assert.ok(supportsFoxyPromptVersion('foxy-chat-v8'));
  const v8 = foxyInstructionFor('CHAT', 'foxy-chat-v8'), v9 = foxyInstructionFor('CHAT', 'foxy-chat-v9');
  assert.match(v9, /fill quote with the exact passage/);
  assert.match(v9, /at most 300 characters/);
  assert.ok(v9.startsWith(v8));
  for (const schema of [foxyResponseSchema, foxyMaterialResponseSchema, foxyQuizResponseSchema(4, 'ALL_FORMATS')]) {
    assert.equal(withFoxyQuotes(schema, 'foxy-chat-v8'), schema);
    const item = withFoxyQuotes(schema, 'foxy-chat-v9').properties.references.items;
    assert.ok(item.required.includes('quote'));
    assert.deepEqual(item.properties.quote, { type: 'string' });
    assert.ok(!schema.properties.references.items.required.includes('quote'));
  }
  assert.ok(withFoxyQuotes(foxyQuizResponseSchema(4, 'ALL_FORMATS'), 'foxy-chat-v9').properties.quiz);
});

test('el fragmento se conserva sólo si está en el texto que Foxy leyó; uno vacío, largo o inventado no anula la respuesta', () => {
  const ref = quote => ({ sourceKey: 's1', documentKey: null, page: null, quote });
  const quotes = r => r.json.references.map(item => item.quote);
  assert.deepEqual(quotes(foxyResponse(result([ref(`  ${passage.replace('luz en', 'luz\nen')} `)]), input())), [passage.replace('luz en', 'luz\nen')]);
  assert.deepEqual(quotes(foxyResponse(result([ref('Las plantas respiran sólo de noche.')]), input())), [null]);
  assert.deepEqual(quotes(foxyResponse(result([ref('')]), input())), [null]);
  assert.deepEqual(quotes(foxyResponse(result([ref('a'.repeat(301))]), input())), [null]);
  assert.throws(() => foxyResponse(result([ref(3)]), input()), { code: 'INVALID_AI_OUTPUT' });
  // Las respuestas de v8, sin la clave, siguen siendo válidas y no la agregan.
  const v8 = foxyResponse(result([{ sourceKey: 's1', documentKey: null, page: null }]), input());
  assert.deepEqual(v8.json.references, [{ sourceKey: 's1', documentKey: null, page: null }]);
  // Una página de PDF no se puede comprobar acá: el fragmento se muestra como Foxy lo citó.
  const pdf = [{ documentKey: 'd1', sourceKeys: ['s1'], document: { kind: 'pdf', bytes: new Uint8Array([1]) }, pageCount: 3, warnings: [] }];
  assert.deepEqual(quotes(foxyResponse(result([{ sourceKey: 's1', documentKey: 'd1', page: 2, quote: 'Texto de la página dos.' }]), input(pdf))),
    ['Texto de la página dos.']);
});

test('el fragmento viaja al informe de fuentes y la lista de citas lo muestra mientras la fuente siga disponible', async () => {
  const classroomId = randomUUID(), activityId = randomUUID(), activity = `activity:${activityId}`;
  const grounding = { referenceMap: [{ sourceKey: 's1', sourceId: activity, documentKeys: [] }], documents: [], warnings: [] };
  const response = { schemaVersion: 'foxy-text-response-v1', status: 'READY', title: 'Fotosíntesis', markdown: 'Respuesta.', warnings: [], missingInformation: [],
    references: [{ sourceKey: 's1', documentKey: null, page: null, quote: passage }] };
  const resolved = workerAnswer(response, grounding);
  assert.deepEqual(resolved.citations, [{ sourceId: activity, documentKey: null, page: null, quote: passage }]);
  assert.deepEqual(resolved.answer.references, [{ sourceId: activity, page: null }]);
  assert.deepEqual(workerAnswer({ ...response, references: [{ sourceKey: 's1', documentKey: null, page: null }] }, grounding).citations,
    [{ sourceId: activity, documentKey: null, page: null }]);
  assert.throws(() => workerAnswer({ ...response, references: [{ ...response.references[0], quote: 'a'.repeat(301) }] }, grounding));

  const snapshot = { context: { kind: 'CLASSROOM', classroomId }, curriculum: { units: [], selectedTopicIds: [] },
    sources: [{ sourceId: activity, title: 'Actividad', kind: 'ACTIVITY', text: passage, files: [] }] };
  const turn = { classroom_id: classroomId, answer: resolved.answer, snapshot, reference_map: grounding.referenceMap,
    source_report: [{ sourceKey: 's1', title: 'Actividad', kind: 'ACTIVITY', documentKeys: [], citations: resolved.citations }] };
  const mapped = mapFoxyCitations({ answer: turn.answer, snapshot, referenceMap: turn.reference_map, sourceReport: turn.source_report });
  assert.equal(mapped[0].quote, passage);
  const broken = structuredClone(turn.source_report); broken[0].citations[0].page = 4;
  assert.equal(mapFoxyCitations({ answer: turn.answer, snapshot, referenceMap: turn.reference_map, sourceReport: broken })[0].quote, null);

  let visible = true;
  const service = createFoxyCitationService({ readFile: async () => { throw new Error('unused'); },
    uow: { run: async (_request, _write, work) => work({}, { id: randomUUID() }) },
    citations: { loadTurn: async () => turn, map: mapFoxyCitations, document: async () => null, attachment: async () => false,
      textActivity: async () => visible } });
  const list = () => service.list({}, randomUUID(), randomUUID());
  assert.deepEqual((await list()).map(item => [item.availability, item.excerpt]), [['TEXT_ONLY', passage]]);
  visible = false;
  assert.deepEqual((await list()).map(item => [item.availability, item.excerpt]), [['UNAVAILABLE', null]]);
});

test('el panel de fuentes muestra el fragmento entre comillas con la advertencia de la maqueta', () => {
  const { renderFoxySourceReport } = loadTsModule('apps/web/src/features/foxy/context/foxy-source-report.tsx', {
    stubs: { '../../../../../shared-ui/FoxyChatLayout': { FoxyDialog: ({ title, children }) => createElement('section', { 'aria-label': title }, children) } },
  });
  const citation = { id: 'c1', sourceKind: 'MATERIAL', sourceTitle: 'Apunte', documentTitle: null, page: null, availability: 'TEXT_ONLY', href: null };
  const render = citations => {
    return renderToStaticMarkup(renderFoxySourceReport({ conversationId: randomUUID(), turnId: randomUUID(), citations, status: 'ready', onClose() {} }));
  };
  const con = render([{ ...citation, excerpt: passage }]);
  assert.match(con, /<blockquote class="fmr-extracto">«La fotosíntesis transforma/);
  assert.match(con, /Foxy usó estos fragmentos para armar la respuesta/);
  const sin = render([{ ...citation, excerpt: null }]);
  assert.doesNotMatch(sin, /blockquote|Foxy usó/);
  assert.match(sin, /Apunte/);
});

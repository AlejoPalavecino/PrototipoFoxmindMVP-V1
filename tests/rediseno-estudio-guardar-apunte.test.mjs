import test from 'node:test';
import assert from 'node:assert/strict';
import { runConversationsCommand } from '../apps/api/src/modules/study/conversations/application/commands.ts';
import { noteTitle } from '../apps/api/src/modules/study/conversations/domain/turn-note.ts';
import { validateStudyCommand } from '../apps/api/src/modules/study/domain/command-policy.ts';

const ids = { chat: '11111111-1111-4111-8111-111111111111', respuesta: '22222222-2222-4222-8222-222222222222',
  pregunta: '33333333-3333-4333-8333-333333333333', explicacion: '44444444-4444-4444-8444-444444444444',
  creacion: '55555555-5555-4555-8555-555555555555', practica: '66666666-6666-4666-8666-666666666666', nuevo: '77777777-7777-4777-8777-777777777777' };
const fuente = { id: 's1', version: 'v1', locator: 'pág. 3', quote: 'regula el paso de sustancias' };
function carpeta() {
  return { status: 'ACTIVE', owner_id: 'o', id: 'f', state: {
    fields: { units: [] }, practices: [], exams: [], memory: {},
    creations: [{ id: ids.creacion, kind: 'EXPLANATION', title: 'La membrana', markdown: '## La membrana\n\nRegula el paso.', sourceRefs: [fuente], revision: 1 }],
    conversations: [{ id: ids.chat, title: 'Biología', turns: [
      { id: ids.pregunta, role: 'user', text: '¿Qué hace la membrana?', sourceRefs: [{ id: 's1', version: 'v1' }] },
      { id: ids.respuesta, role: 'assistant', text: '**La membrana plasmática** regula el paso de sustancias.\n\nTambién protege la célula.', sourceRefs: [fuente] },
      { id: ids.explicacion, role: 'assistant', creationId: ids.creacion, sourceRefs: [fuente] },
      { id: ids.practica, role: 'assistant', practiceId: 'p1', sourceRefs: [fuente] },
    ] }],
  } };
}
let siguiente = 0;
const options = { newId: () => [ids.nuevo, '88888888-8888-4888-8888-888888888888'][siguiente++ % 2] };
const guardar = (row, turnId) => runConversationsCommand({}, row, { action: 'SAVE_TURN_AS_NOTE', conversationId: ids.chat, turnId }, options);
const code = expected => error => error?.code === expected;

test('ES-10: una respuesta del chat se guarda como apunte con sus fuentes, sin IA', async () => {
  siguiente = 0;
  const row = carpeta();
  const { creation } = await guardar(row, ids.respuesta);
  assert.equal(creation.kind, 'NOTE');
  assert.equal(creation.title, 'La membrana plasmática regula el paso de sustancias.');
  assert.equal(creation.markdown, '**La membrana plasmática** regula el paso de sustancias.\n\nTambién protege la célula.');
  assert.deepEqual(creation.sourceRefs, [fuente], 'conserva la página y el pasaje (11k)');
  assert.equal(creation.conversationId, ids.chat);
  assert.equal(creation.revision, 1);
  assert.ok(creation.createdAt);
  assert.equal(row.state.creations.at(-1), creation);
  assert.equal(row.state.conversations[0].turns[1].noteId, creation.id, 'la respuesta recuerda su apunte');
  const otra = await guardar(row, ids.respuesta);
  assert.equal(otra.creation.id, creation.id, 'guardar dos veces no duplica el apunte');
  assert.equal(row.state.creations.length, 2);
});

test('ES-10: una explicación se guarda como apunte con su título', async () => {
  siguiente = 0;
  const row = carpeta();
  const { creation } = await guardar(row, ids.explicacion);
  assert.deepEqual({ kind: creation.kind, title: creation.title, markdown: creation.markdown }, { kind: 'NOTE', title: 'La membrana', markdown: '## La membrana\n\nRegula el paso.' });
  assert.notEqual(creation.sourceRefs, row.state.creations[0].sourceRefs, 'las fuentes se copian, no se comparten');
});

test('ES-10: sólo las respuestas de Foxy con texto o una explicación se guardan', async () => {
  const row = carpeta();
  await assert.rejects(guardar(row, ids.pregunta), code('INVALID_INPUT'), 'el mensaje del estudiante no');
  await assert.rejects(guardar(row, ids.practica), code('INVALID_INPUT'), 'una práctica ya es una creación');
  await assert.rejects(guardar(row, '99999999-9999-4999-8999-999999999999'), code('FORBIDDEN'));
  await assert.rejects(runConversationsCommand({}, row, { action: 'SAVE_TURN_AS_NOTE', conversationId: '99999999-9999-4999-8999-999999999999', turnId: ids.respuesta }, options), code('FORBIDDEN'));
  await assert.rejects(guardar(row, 'no-es-un-id'), code('INVALID_INPUT'));
  row.state.creations.push(...Array.from({ length: 499 }, (_, i) => ({ id: `c${i}`, kind: 'NOTE', title: 'x', markdown: 'x', sourceRefs: [], revision: 1 })));
  await assert.rejects(guardar(row, ids.respuesta), code('QUOTA_EXCEEDED'));
});

test('ES-10: el comando acepta sólo sus campos y el título sale de la primera línea con texto', () => {
  const row = carpeta();
  assert.doesNotThrow(() => validateStudyCommand(row, { action: 'SAVE_TURN_AS_NOTE', conversationId: ids.chat, turnId: ids.respuesta }));
  assert.throws(() => validateStudyCommand(row, { action: 'SAVE_TURN_AS_NOTE', conversationId: ids.chat, turnId: ids.respuesta, title: 'x' }), code('INVALID_INPUT'));
  assert.throws(() => validateStudyCommand({ ...row, status: 'DRAFT' }, { action: 'SAVE_TURN_AS_NOTE', conversationId: ids.chat, turnId: ids.respuesta }), code('CONFLICT'));
  assert.equal(noteTitle('## 1. Ecuaciones *equivalentes*\n\nTexto'), 'Ecuaciones equivalentes');
  assert.equal(noteTitle('---\n\n- Primer punto'), 'Primer punto');
  assert.equal(noteTitle('```\n42\n```'), 'Apunte del chat');
  const largo = noteTitle('Una respuesta muy larga que sigue y sigue explicando la membrana plasmática y su función en la célula eucariota');
  assert.ok([...largo].length <= 80 && largo.endsWith('…'), largo);
});

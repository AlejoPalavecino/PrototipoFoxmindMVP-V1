import { participationFixtureProps } from './helpers/frontend-feature-fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

// El pie del cuestionario ya no flota: va dentro de la tarjeta de la pregunta y no hay altura que reservar.
test('the questionnaire footer flows inside the question card and can never cover it', async () => {
  const { QuestionnaireAttempt } = loadTsModule('apps/web/src/features/participation/questionnaire/QuestionnaireAttempt.tsx');
  const view = hookView(QuestionnaireAttempt, participationFixtureProps('QuestionnaireAttempt', { classroomId: 'room', editor: { epoch: '1' }, refresh: async () => {}, api: {},
    data: { canTransfer: true, activity: { questions: [{ id: 'q', type: 'DEVELOPMENT', prompt: 'Pregunta', options: [] }] },
      attempt: { id: 'attempt', number: 1, status: 'DRAFT', revision: '1', epoch: '1', answers: [] } } }));
  try {
    await view.flush();
    const card = descendants(view.tree, node => node.type === 'article')[0];
    assert.equal(descendants(card, node => node.type === 'footer').length, 1);
    assert.equal(descendants(view.tree, node => node.type === 'footer').length, 1);
  } finally { view.close(); }
  const css = readFileSync('apps/shared-ui/rediseno/resolver.css', 'utf8');
  for (const [, body] of css.matchAll(/\.fmr-res-pie[^{]*\{([^}]*)\}/g)) assert.doesNotMatch(body, /position:\s*(?:fixed|sticky)/);
  assert.doesNotMatch(css, /--questionnaire-footer-height/);
});

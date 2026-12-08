import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule as component } from './helpers/load-ts-module.mjs';
import { renderToStaticMarkup } from 'react-dom/server';
import { safeDestination as classroomDestination, authHref as classroomAuthHref, classroomHomeHref, classroomHomeDestination } from '../apps/web/src/application/navigation/destinations.ts';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

test('Inicio continuation is additive, literal and does not widen the closed destination allowlist', () => {
  const responseTarget={kind:'activity',classroomId:'11111111-1111-4111-8111-111111111111',activityId:'22222222-2222-4222-8222-222222222222',mode:'respond'};
  const responseHref=classroomHomeHref(responseTarget);assert.deepEqual(classroomHomeDestination(responseHref),responseTarget);assert.equal(classroomHomeDestination(responseHref.replace('respond','unsafe')),null);
  assert.equal(classroomDestination('/inicio'), '/inicio');
  for (const view of ['sign-in', 'register', 'verify-email']) assert.equal(classroomAuthHref(view, '/inicio'), `/${view}?next=%2Finicio`);
  const invitation = '/mis-aulas?invitacion=a1111111-1111-4111-8111-111111111111';
  assert.equal(classroomDestination('/mis-aulas'), '/mis-aulas');
  assert.equal(classroomDestination(invitation), invitation);
  assert.equal(classroomAuthHref('sign-in', invitation), `/sign-in?next=${encodeURIComponent(invitation)}`);
  for (const unsafe of [undefined, ['/inicio'], '/inicio/', '/inicio?x=1', '/inicio#token=x', '/%69nicio', '//inicio', 'https://example.test/inicio', '/profile', '/mis-aulas?invitacion=bad', `${invitation}&next=/inicio`]) {
    assert.equal(classroomDestination(unsafe), null, String(unsafe));
    assert.equal(classroomAuthHref('sign-in', unsafe), '/sign-in');
  }
});

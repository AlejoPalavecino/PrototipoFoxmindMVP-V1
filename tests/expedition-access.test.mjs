import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));

// La escena, el marco y el registro del acceso se migraron al rediseño: los cubre tests/rediseno-access.test.mjs.

test('acceso en voseo y con «Estudiante»', () => {
  const { VerificationGuidance } = loadTsModule('apps/shared-ui/VerificationGuidance.tsx');
  const pending = render(VerificationGuidance, { confirmed: false }), done = render(VerificationGuidance, { confirmed: true });
  assert.match(pending, /Abrí el enlace original/); assert.match(done, /Iniciá sesión/);
  assert.doesNotMatch(pending + done, /\b(Abre|Inicia|necesitas|solicita)\b/);
  const { validateAccountFields } = loadTsModule('apps/web/src/features/identity/api/account-client.ts');
  assert.match(validateAccountFields({ firstName: '' }), /^Completá/);
  assert.match(validateAccountFields({ email: '' }), /^Escribí/);
  const { AccountFlowForms } = loadTsModule('apps/web/src/features/identity/authentication/account-flow-forms.tsx');
  const base = { session: { authenticated: false }, verified: false, classroomNext: null, nextAccountHref: target => `/${target}`,
    locked: false, busy: false, hasToken: false, submit: () => () => {}, signOut: null, load: async () => {}, action: async () => {} };
  const register = render(AccountFlowForms, { ...base, view: 'register' });
  assert.match(register, /Estudiante/); assert.doesNotMatch(register, /Alumno/);
  const user = { id: 'u', firstName: 'Ada', lastName: 'L', email: 'ada@example.test', emailVerified: false, accountRole: 'student' };
  const verify = render(AccountFlowForms, { ...base, view: 'verify-email', session: { authenticated: true, user }, user });
  assert.match(verify, /Revisá tu correo/); assert.doesNotMatch(verify, /Revisa tu correo|Abre el mensaje/);
  const signedIn = render(AccountFlowForms, { ...base, view: 'sign-in', session: { authenticated: true, user }, user });
  assert.match(signedIn, /Ya tenés una sesión abierta/);
});

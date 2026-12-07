import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { appStylesheets } from './helpers/global-style-fixture.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

test('tokens: Expedición forma parte de la cascada real, conserva Nunito y su botón es legible', () => {
  const sheet = appStylesheets().find(path => path.endsWith('expedition-tokens.css'));
  assert.ok(sheet, 'la hoja de tokens debe importarse desde la entrada real de la app');
  const css = readFileSync(sheet, 'utf8');
  for (const token of ['--xp-lake', '--xp-pine', '--xp-sky', '--xp-mist', '--xp-sun', '--xp-trail', '--xp-orange', '--xp-orange-button'])
    assert.match(css, new RegExp(`${token}:\\s*#[0-9a-f]{6}`, 'i'), token);
  assert.doesNotMatch(css, /@font-face|@import/, 'Expedición no agrega tipografías');
  assert.match(css, /--xp-font:\s*Nunito/);
  const button = css.match(/--xp-orange-button:\s*(#[0-9a-f]{6})/i)[1];
  assert.ok(contrast(button, '#ffffff') >= 4.5, `blanco sobre ${button} debe dar al menos 4,5:1`);
});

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

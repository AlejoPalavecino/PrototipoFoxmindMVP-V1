import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { dirname } from 'node:path';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

function load(path) {
  const filename = resolve(path), module = { exports: {} };
  const code = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2023 },
  }).outputText;
  new Function('require', 'module', 'exports', code)(createRequire(filename), module, module.exports);
  return module.exports;
}

test('dialog closes and restores its connected trigger after removal, without stealing a new focus', async () => {
  const { openDialog } = load('apps/shared-ui/dialog-focus.ts');
  const doc = { body: {}, activeElement: null }; let focused = 0, closed = 0;
  const trigger = { isConnected: true, focus() { focused++; doc.activeElement = this; } };
  const dialog = { ownerDocument: doc, contains: () => false, showModal() { doc.activeElement = this; }, close() { closed++; doc.activeElement = doc.body; } };
  doc.activeElement = trigger;
  openDialog(dialog)(); await Promise.resolve();
  assert.equal(closed, 1); assert.equal(focused, 1);
  doc.activeElement = trigger;
  const cleanup = openDialog(dialog); cleanup(); doc.activeElement = { newDestination: true };
  await Promise.resolve(); assert.equal(focused, 1);
  doc.activeElement = trigger;
  const removed = openDialog(dialog); trigger.isConnected = false; removed();
  await Promise.resolve(); assert.equal(focused, 1);
});

test('anonymous verification success replaces obsolete proof instructions, pending state retains them', () => {
  const { VerificationGuidance } = load('apps/shared-ui/VerificationGuidance.tsx');
  const render = confirmed => renderToStaticMarkup(React.createElement(VerificationGuidance, { confirmed }));
  assert.doesNotMatch(render(true), /Abrí el enlace original|reenvío/);
  assert.match(render(true), /Iniciá sesión/);
  assert.match(render(false), /Abrí el enlace original/);
});

test('el diálogo común está centrado y su botón de cerrar no se achica junto a un título largo', () => {
  const css = readFileSync('apps/shared-ui/rediseno/componentes.css', 'utf8');
  assert.match(css, /\.fmr-dialogo \{[^}]*margin:\s*auto/);
  assert.match(css, /\.fmr-icono \{[^}]*flex:\s*none/);
});

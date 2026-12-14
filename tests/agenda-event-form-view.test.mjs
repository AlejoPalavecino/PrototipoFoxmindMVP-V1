import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

test('shared notices preserve accessible status and error semantics', () => {
  const { Notice } = loadTsModule('apps/shared-ui/feedback.tsx');
  const status = renderToStaticMarkup(React.createElement(Notice, null, 'Guardado'));
  const error = renderToStaticMarkup(React.createElement(Notice, { error: true }, 'No se pudo guardar'));
  assert.match(status, /role="status"/); assert.match(status, /class="fmr-nota"/); assert.match(status, /data-tono="aviso"/);
  assert.match(error, /role="alert"/); assert.match(error, /class="fmr-nota"/); assert.match(error, /data-tono="error"/);
});

test('shared dialog preserves heading, close action and Escape cancellation', async () => {
  const { Dialogo } = loadTsModule('apps/shared-ui/rediseno/capas.tsx', { stubs: {"../dialog-focus":{openDialog: () => () => {}}} });
  let closed = 0, prevented = 0;
  const envoltura = hookView(Dialogo, { titulo: 'Revisar', clase: 'agenda-dialog', onClose: () => closed++, children: 'Contenido' });
  await envoltura.flush();
  const view = hookView(envoltura.tree.type, envoltura.tree.props); // `Dialogo` delega en la capa modal: se prueba esa capa
  try {
    await view.flush();
    assert.equal(view.tree.props.className, 'fmr-dialogo agenda-dialog');
    const heading = descendants(view.tree, node => node.type === 'h2')[0];
    assert.equal(heading.props.children, 'Revisar');
    assert.ok(heading.props.id);
    assert.equal(view.tree.props['aria-labelledby'], heading.props.id);
    descendants(view.tree, node => node.type === 'button')[0].props.onClick();
    const dialog = {};
    const cancel = target => view.tree.props.onCancel({ target, currentTarget: dialog, preventDefault: () => prevented++ });
    cancel({});
    assert.equal(closed, 1); assert.equal(prevented, 0);
    cancel(dialog);
    assert.equal(closed, 2); assert.equal(prevented, 1);
  } finally { view.close(); envoltura.close(); }
});

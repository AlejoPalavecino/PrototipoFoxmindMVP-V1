import test from 'node:test';
import assert from 'node:assert/strict';
import { wizard, advance, nodes, ready, text, button, zona, zonas } from './helpers/wizard-reference/component-harness.mjs';

test('single-file drop and native selection use the same upload transport and reset the picker', async () => {
  const f = await wizard();
  try {
    await advance(f.view);
    assert.ok((await zona(f.view)), 'file drop is available');
    const first = new File(['fixture'], 'first.pdf'); (await zona(f.view)).soltar([first]); await f.view.flush();
    assert.equal(f.uploads.length, 1); assert.equal(f.uploads[0][1], first);
    const target = { files: [new File(['fixture'], 'second.docx')], value: 'second.docx' };
    (await zona(f.view)).elegir(target); await f.view.flush();
    assert.equal(f.uploads.length, 2); assert.equal(f.uploads[1][1], target.files[0]); assert.equal(target.value, '');
  } finally { f.close(); }
});

test('multiple-file and busy drops never submit duplicate uploads', async () => {
  let release; const gate = new Promise(resolve => { release = resolve; });
  const f = await wizard({ upload: () => gate });
  try {
    await advance(f.view);
    assert.ok((await zona(f.view))); const file = new File(['fixture'], 'plan.pdf');
    (await zona(f.view)).soltar([file, file]); await f.view.flush(); assert.equal(f.uploads.length, 0);
    assert.match(text(f.view.tree), /un (solo )?archivo|uno por vez/i);
    const { soltar } = (await zona(f.view));
    soltar([file]); soltar([file]);
    await f.view.flush(); assert.equal(f.uploads.length, 1);
    assert.equal((await zona(f.view)), undefined, 'The focused processing screen replaces the drop target');
    assert.ok(button(f.view, 'Volver al programa'));
    release(ready('replacement')); await f.view.flush();
    assert.ok((await zona(f.view)));
  } finally { release(ready('replacement')); f.close(); }
});

test('a rejected dropped replacement cannot bypass selected-file security when creating a classroom', async () => {
  const f = await wizard({ upload: async () => ({ ...ready('bad'), ready: false, validation: 'REJECTED', scan: 'REJECTED' }) });
  try {
    await advance(f.view);
    assert.ok((await zona(f.view)));
    (await zona(f.view)).soltar([new File(['fixture'], 'bad.pdf')]); await f.view.flush();
    assert.match(text(f.view.tree), /El archivo no está aprobado/);
    button(f.view, 'Volver al programa').props.onClick(); await f.view.flush();
    nodes(f.view, n => n.type === 'input' && n.props.name === 'plan-method' && n.props.value === 'manual')[0].props.onChange();
    await f.view.flush();
    await advance(f.view);
    assert.match(text(f.view.tree), /archivo del plan debe estar aprobado/);
    assert.equal(zonas(f.view).length, 1);
    assert.equal(f.calls.some(([, , body]) => body?.payload?.planFileId === 'bad'), false);
    assert.equal(f.calls.some(([path]) => path.endsWith('/publish')), false);
    assert.deepEqual(f.published, []);
  } finally { f.close(); }
});

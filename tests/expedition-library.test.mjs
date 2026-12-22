import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants } from './agenda-ui-helpers.test.mjs';

test('Biblioteca: el docente elige escribir un apunte y se publica como TEXT con su documento generado; los caracteres invisibles se frenan antes de subir', async () => {
  const { hookView } = await import('./agenda-ui-helpers.test.mjs');
  const { MaterialPublishing } = loadTsModule('apps/web/src/features/materials/publishing/MaterialPublishing.tsx');
  const uploads = [], changes = [];
  let fallar = false;
  const api = { list: async () => [], findMaterial: async () => undefined, listActivities: async () => [],
    change: async (...args) => { if (fallar) throw new Error('sin red'); changes.push(args); }, upload: async (_room, file) => { uploads.push(file); return { id: 'doc', name: file.name, ready: true, validation: 'APPROVED', scan: 'CLEAN' }; },
    fileStatus: async () => ({ id: 'doc', ready: true }), fileUrl: () => '/file' };
  const view = hookView(MaterialPublishing, { api, room: { id: 'room', revision: '1', role: 'teacher', units: [] }, reload: async () => {}, presentation: 'upload', active: true });
  const form = () => descendants(view.tree, node => node.type?.name === 'MaterialForm')[0].props;
  const tipo = () => descendants(view.tree, node => node.type?.name === 'Segmentado')[0] ?? descendants(view.tree, node => node.props?.['aria-label'] === 'Qué querés compartir')[0];
  const elegir = nombre => descendants(tipo(), node => node.type === 'button' && JSON.stringify(node.props.children).includes(nombre))[0];
  try {
    await view.flush();
    assert.equal(form().kind, 'FILE', 'subir un archivo sigue siendo la opción inicial');
    elegir('Un apunte escrito').props.onClick(); await view.flush();
    assert.equal(form().kind, 'TEXT');
    assert.equal(descendants(view.tree, node => node.type?.name === 'ZonaSubida').length, 0, 'un apunte no pide archivo');
    const apunte = body => ({ title: 'Apunte', body, description: null, unitId: null, topicId: null, activityIds: [] });
    await form().onSave(apunte('Hola\u0007')); await view.flush();
    assert.equal(uploads.length, 0, 'un cuerpo con caracteres invisibles no sube el documento');
    fallar = true;
    await form().onSave(apunte('Cortá una cebolla.\n\nMirá su piel.')); await view.flush();
    assert.equal(uploads.length, 1); assert.match(uploads[0].name, /\.docx$/);
    fallar = false;
    await form().onSave(apunte('Cortá una cebolla.\n\nMirá su piel.')); await view.flush();
    const operation = changes.at(-1)[2];
    assert.equal(operation.action, 'publish'); assert.equal(operation.contentKind, 'TEXT'); assert.equal(operation.fileId, 'doc');
    assert.equal(uploads.length, 1, 'el mismo contenido reutiliza el documento ya subido');
  } finally { view.close(); }
});

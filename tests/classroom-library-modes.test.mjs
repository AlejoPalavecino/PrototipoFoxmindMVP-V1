import { libraryFixtureView, elegirArchivo } from './helpers/frontend-feature-fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants } from './agenda-ui-helpers.test.mjs';

test('Biblioteca publishes the approved file only on confirmation; a description never becomes an attachment', async () => {
  const { Library } = loadTsModule('apps/web/src/features/materials/catalog/Library.tsx');
  const publications = [], uploads = [];
  let failRefresh = false, closed = 0;
  const view = libraryFixtureView(Library, {
    room: { id: 'aula', revision: '1', role: 'teacher', units: [] },
    presentation: 'upload', onUploadClose: () => { closed++; },
    reload: async () => { if (failRefresh) throw new Error('Timeout en la lectura'); },
    api: {
      call: async (path, method, request) => { if (method === 'POST') publications.push({ path, ...request }); return []; },
      uploadClassroom: async (_room, file) => { uploads.push(file); return { id: 'approved', ready: true }; },
    },
  });
  const find = predicate => descendants(view.tree, predicate);
  const form = () => find(node => node.type?.name === 'MaterialForm')[0]?.props;
  const metadata = { title: 'Lectura', description: 'Una explicación', unitId: null, topicId: null };
  try {
    await view.flush();
    assert.equal(form().kind, 'FILE');
    form().onDraft(metadata);
    await view.flush();
    assert.equal(form().blocked, true);
    await form().onSave(metadata);
    await view.flush();
    assert.deepEqual(uploads, [], 'sin archivo aprobado no se publica nada');
    assert.deepEqual(publications, []);

    const attachment = new File(['archivo original'], 'guia.pdf');
    await elegirArchivo(view, attachment);
    assert.equal(form().blocked, false);
    assert.equal(form().draft.description, metadata.description);
    assert.deepEqual(uploads, [attachment]);
    assert.deepEqual(publications, []);

    failRefresh = true;
    await form().onSave(metadata);
    await view.flush();
    assert.deepEqual(publications, [{
      path: '/aula/library', revision: '1', operation: { action: 'publish', fileId: 'approved', ...metadata, contentKind: 'FILE' },
    }]);
    assert.equal(form(), undefined, 'a confirmed publication closes even when the refresh fails');
    const refresh = find(node => node.type?.name === 'Boton' && node.props.children === 'Actualizar y cerrar')[0];
    assert.ok(refresh);
    failRefresh = false;
    refresh.props.onClick();
    await view.flush();
    assert.equal(publications.length, 1, 'retrying refresh never republishes');
    assert.deepEqual(uploads, [attachment]);
    assert.equal(closed, 1);
  } finally { view.close(); }
});

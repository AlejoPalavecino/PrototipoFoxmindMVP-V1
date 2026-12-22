import { materialsFixtureProps } from './helpers/frontend-feature-fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

test('biblioteca guarda descripción y vínculos sin convertirlos en contenido del archivo', async () => {
  const { MaterialForm } = loadTsModule('apps/web/src/features/materials/publishing/MaterialForm.tsx');
  let saved;
  const view = hookView(MaterialForm, materialsFixtureProps({ room: { id:'aula', units:[] }, api: { call: async () => ({activities:[]}) },
    id:'f', draft: {title:'Luz', description:'Lectura para repasar', activityIds:['actividad'], body:null, unitId:null, topicId:null},
    kind:'FILE', busy:false, onDraft(){}, onSave: async data => { saved=data; } }));
  try {
    await view.flush();
    descendants(view.tree, node => node.type === 'form')[0].props.onSubmit({preventDefault(){}});
    assert.equal(saved.description, 'Lectura para repasar');
    assert.deepEqual(saved.activityIds, ['actividad']);
    assert.equal(saved.body, undefined);
  } finally { view.close(); }
});


test('una descripción de más de 2000 caracteres se explica y no se publica recortada', async () => {
  const { MaterialForm } = loadTsModule('apps/web/src/features/materials/publishing/MaterialForm.tsx');
  const saved = [], draft = {title:'Luz', description:'a'.repeat(2001), activityIds:[], body:null, unitId:null, topicId:null};
  for (const description of [draft.description, 'a'.repeat(2000), '  ']) {
    const view = hookView(MaterialForm, materialsFixtureProps({ room: { id:'aula', units:[] }, api: { call: async () => ({activities:[]}) },
      id:'f', draft:{...draft, description}, kind:'FILE', busy:false, onDraft(){}, onSave: async data => { saved.push(data); } }));
    try {
      await view.flush();
      const falla = descendants(view.tree, node => node.props.role === 'alert');
      assert.equal(falla.length, description.length > 2000 ? 1 : 0);
      descendants(view.tree, node => node.type === 'form')[0].props.onSubmit({preventDefault(){}});
    } finally { view.close(); }
  }
  assert.deepEqual(saved.map(data => data.description), ['a'.repeat(2000), null], 'la larga no se envía y la vacía viaja sin texto');
});

test('el lector muestra la descripción del archivo y conserva cuerpo y descripción del texto', async () => {
  const { LectorMaterial } = loadTsModule('apps/web/src/features/materials/reader/LectorMaterial.tsx');
  const props = { api: {fileUrl:()=>'/file'}, room:{units:[]}, onClose(){} };
  for (const [kind, description, expected] of [['FILE','Actual',['Actual']], ['FILE',null,['Anterior']], ['TEXT','Actual',['Anterior','Actual']]]) {
    const material = {id:'file', title:'Material', contentKind:kind, description, body:'Anterior'};
    const view = hookView(LectorMaterial, materialsFixtureProps({...props, material}));
    try {
      await view.flush();
      const paragraphs=()=>descendants(view.tree, node => node.type === 'p').map(node => node.props.children);
      assert.deepEqual(paragraphs().filter(value => value === 'Actual' || value === 'Anterior'), expected);
    } finally { view.close(); }
  }
});

test('el lector muestra las hojas de un PDF o la imagen, y sólo ofrece descargar los formatos que no se previsualizan', async () => {
  const { LectorMaterial } = loadTsModule('apps/web/src/features/materials/reader/LectorMaterial.tsx');
  const caso = async material => {
    const view = hookView(LectorMaterial, materialsFixtureProps({ api: { fileUrl: (id, vista) => vista ? `/${id}?vista` : `/${id}` }, room: { units: [] }, onClose() {},
      material: { id: 'm', fileId: 'f', title: 'Guía', fileName: 'guia', contentKind: 'FILE', ready: true, deleted: false, sizeBytes: '10', ...material } }));
    try {
      await view.flush();
      const vista = descendants(view.tree, node => node.type?.name === 'VistaArchivo')[0];
      const pie = descendants(view.tree, node => node.type?.name === 'Panel')[0].props.pie;
      return { vista: vista && [vista.type(vista.props).type, vista.type(vista.props).props.src], enlaces: descendants(pie, node => node.type === 'a').map(node => node.props.href) };
    } finally { view.close(); }
  };
  assert.deepEqual(await caso({ extension: 'pdf', previewable: true }), { vista: ['iframe', '/f?vista'], enlaces: ['/f', '/f?vista'] });
  assert.deepEqual(await caso({ extension: 'png', previewable: true }), { vista: ['img', '/f?vista'], enlaces: ['/f', '/f?vista'] });
  assert.deepEqual(await caso({ extension: 'docx', previewable: false }), { vista: undefined, enlaces: ['/f'] });
  assert.deepEqual(await caso({ extension: 'pdf', previewable: true, deleted: true }), { vista: undefined, enlaces: [] });
});

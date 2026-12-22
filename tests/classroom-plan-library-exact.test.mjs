import { materialsFixtureProps, libraryFixtureView, elegirArchivo } from './helpers/frontend-feature-fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

const room = { id:'aula', role:'teacher', units:[{id:'u',name:'Unidad',topics:[{id:'t',name:'Tema'}]}] };
const material = {id:'m',title:'Lectura',fileId:'f',fileName:'Lectura.pdf',extension:'pdf',sizeBytes:'2048',contentKind:'FILE',unitId:null,topicId:null,ready:true,activityIds:['a']};

test('«Subir material» es un solo diálogo: sin archivo aprobado no publica y sólo publica al confirmar', async () => {
  const { MaterialForm } = loadTsModule('apps/web/src/features/materials/publishing/MaterialForm.tsx');
  const { emptyMaterial } = loadTsModule('apps/web/src/features/materials/publishing/material-draft.ts');
  const saved=[],props={room,api:{call:async()=>({activities:[]})},id:'f',kind:'FILE',busy:false,blocked:true,draft:{...emptyMaterial,title:' Lectura ',unitId:'u'},onDraft(){},onSave:async value=>saved.push(value)};
  for (const blocked of [true,false]) {
    const view=hookView(MaterialForm,materialsFixtureProps({...props,blocked}));
    try {
      await view.flush();
      descendants(view.tree,n=>n.type==='form')[0].props.onSubmit({preventDefault(){}});
      await view.flush();
      assert.equal(saved.length,blocked?0:1);
    } finally {view.close();}
  }
  assert.equal(saved[0].title,'Lectura');assert.equal(saved[0].unitId,'u');assert.equal(saved[0].topicId,null);
});

test('biblioteca permite filtrar materiales sin unidad ni tema', async () => {
  const { BibliotecaRediseno } = loadTsModule('apps/web/src/features/materials/catalog/BibliotecaRediseno.tsx');
  const view=libraryFixtureView(BibliotecaRediseno,{room,api:{call:async()=>[material,{...material,id:'otro',unitId:'u'}]},reload:async()=>{}});
  try {
    await view.flush();
    const filtro=descendants(view.tree,n=>n.type?.name==='Desplegable')[0];
    assert.ok(filtro.props.options.some(option=>option.value==='none'));
    filtro.props.onChange('none');
    await view.flush();
    assert.deepEqual(descendants(view.tree,n=>n.type?.name==='FilaMaterial').map(n=>n.props.material.id),['m']);
  } finally {view.close();}
});

test('el lector muestra el archivo real y sólo las actividades autorizadas vinculadas', async () => {
  const { LectorMaterial } = loadTsModule('apps/web/src/features/materials/reader/LectorMaterial.tsx');
  const view=hookView(LectorMaterial,materialsFixtureProps({room,material,api:{fileUrl:()=>'/file',call:async()=>({activities:[{id:'a',title:'Actividad vinculada'},{id:'b',title:'Otra actividad'}]})},onClose(){}}));
  try {
    await view.flush();
    assert.equal(view.tree.type.name,'Panel');
    const text=JSON.stringify(view.tree);
    assert.match(text,/Lectura.pdf/);
    assert.match(text,/Actividad vinculada/);
    assert.doesNotMatch(text,/Otra actividad/);
  } finally {view.close();}
});

// Las reglas del plan (marcar, recursos por tema y recuperar sin reenviar) pasaron a rediseno-aulas-plan (5c.3).
test('biblioteca presenta Abrir por fila en ambos roles y «Subir material» sólo al docente', async () => {
  const { BibliotecaRediseno } = loadTsModule('apps/web/src/features/materials/catalog/BibliotecaRediseno.tsx');
  for (const role of ['teacher','student']) {
    const view=libraryFixtureView(BibliotecaRediseno,{room:{...room,role},api:{call:async()=>[material]},reload:async()=>{},onUpload(){}});
    try {
      await view.flush();
      const filas=descendants(view.tree,n=>n.type?.name==='FilaMaterial').map(n=>n.type(n.props));
      const buttons=descendants(filas,n=>n.type==='button');
      assert.equal(buttons.filter(n=>n.props['aria-label']==='Abrir material: Lectura').length,1);
      assert.equal(buttons.filter(n=>n.props['aria-label']?.startsWith('Editar material:')||n.props['aria-label']?.startsWith('Eliminar material:')).length,0);
      assert.equal(descendants(view.tree,n=>n.type?.name==='Boton'&&n.props.children?.some?.(item=>item==='Subir material')).length,role==='teacher'?1:0);
    } finally {view.close();}
  }
});

test('lector aislado abre ID real sobre Plan sin mostrar Biblioteca y cierra por callback', async () => {
  const { Library } = loadTsModule('apps/web/src/features/materials/catalog/Library.tsx');
  let closed=0;
  const view=libraryFixtureView(Library,{room,api:{call:async()=>[material]},reload:async()=>{},targetMaterialId:'m',presentation:'reader',onReaderClose:()=>closed++});
  try {
    await view.flush();
    assert.equal(view.tree.type.name,'LectorMaterial');
    assert.equal(view.tree.props.material.id,'m');
    assert.equal(descendants(view.tree,n=>n.type==='input'&&n.props.type==='search').length,0);
    view.tree.props.onClose(); await view.flush();
    assert.equal(closed,1);
    assert.equal(view.tree,null);
  } finally {view.close();}
});

test('carga aislada conserva tema, protege descarte y publica antes de cerrar el overlay', async () => {
  const { Library } = loadTsModule('apps/web/src/features/materials/catalog/Library.tsx');
  const writes=[];let closed=0,reloads=0;
  const props={room,api:{call:async (...args)=>{if(args[1]==='POST')writes.push(args);return [];},uploadClassroom:async()=>({id:'f',name:'Guía.pdf',ready:true})},reload:async()=>{reloads++;},uploadContext:{unitId:'u',topicIds:['t']},presentation:'upload',onUploadClose:()=>closed++};
  const view=libraryFixtureView(Library,props);
  const form=()=>descendants(view.tree,n=>n.type?.name==='MaterialForm')[0];
  const dialog=()=>descendants(view.tree,n=>n.type?.name==='Dialogo')[0];
  try {
    await view.flush();
    assert.equal(descendants(view.tree,n=>n.type==='input'&&n.props.type==='search').length,0);
    assert.equal(form().props.draft.unitId,'u');assert.equal(form().props.draft.topicId,'t');
    await elegirArchivo(view,new File(['x'],'Guía.pdf'));
    dialog().props.onClose();await view.flush();
    const descartar=()=>descendants(view.tree,n=>n.type?.name==='Dialogo'&&n.props.titulo==='Descartar el material sin publicar')[0];
    assert.ok(descartar());assert.equal(closed,0);
    descartar().props.onClose();await view.flush();assert.equal(descartar(),undefined);
    const metadata={title:'Guía',unitId:'u',topicId:'t'};
    assert.equal(writes.length,0);
    await form().props.onSave(metadata);await view.flush();
    assert.equal(writes.length,1);assert.equal(writes[0][2].operation.topicId,'t');assert.equal(closed,1);assert.equal(reloads,1);
  } finally {view.close();}
});

test('publicación confirmada conserva recuperación de refresco sin ofrecer publicar otra vez', async () => {
  const { Library } = loadTsModule('apps/web/src/features/materials/catalog/Library.tsx');
  let writes=0,closed=0,failReload=true;
  const props={room,api:{call:async (...args)=>{if(args[1]==='POST')writes++;return [];},uploadClassroom:async()=>({id:'f',name:'Guía.pdf',ready:true})},reload:async()=>{if(failReload)throw Error('offline');},presentation:'upload',onUploadClose:()=>closed++};
  const view=libraryFixtureView(Library,props);
  try {
    await view.flush();
    await elegirArchivo(view,new File(['x'],'Guía.pdf'));
    const form=()=>descendants(view.tree,n=>n.type?.name==='MaterialForm')[0];
    const metadata={title:'Guía',unitId:'u',topicId:'t'};
    await form().props.onSave(metadata);await view.flush();
    assert.equal(writes,1);assert.equal(closed,0);
    assert.equal(form(),undefined);
    assert.equal(descendants(view.tree,n=>n.type?.name==='Dialogo')[0].props.titulo,'Material publicado');
    failReload=false;
    descendants(view.tree,n=>n.type?.name==='Boton'&&n.props.children==='Actualizar y cerrar')[0].props.onClick();await view.flush();
    assert.equal(writes,1);assert.equal(closed,1);
  } finally {view.close();}
});

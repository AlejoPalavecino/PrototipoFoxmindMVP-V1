import test from 'node:test';
import assert from 'node:assert/strict';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

test('elegir un contexto lo aplica de un toque y nunca ofrece aulas archivadas', async () => {
  const { FoxyContextPicker } = componentWithPorts('apps/web/src/features/foxy/context/foxy-context-picker.tsx', {});
  const applied = [];
  const view = hookView(FoxyContextPicker, { current:'GENERAL', classrooms:[{id:'active',name:'Ciencias'},{id:'archived',name:'Archivada',archived:true}], conMensajes:true,
    onApply:value=>applied.push(value), onClose(){} });
  try {
    await view.flush();
    const buttons=()=>descendants(view.tree,n=>n.type==='button');
    assert.deepEqual(buttons().map(n=>[n.props['data-contexto'],n.props['aria-pressed']]),[['GENERAL',true],['active',false]]);
    assert.ok(descendants(view.tree,n=>n.type?.name==='Nota'&&/abre otro chat/.test(n.props.children)).length,'avisa antes de tocar');
    assert.deepEqual(applied,[]);
    buttons().find(n=>n.props['data-contexto']==='active').props.onClick(); await view.flush();
    assert.deepEqual(applied,['active']);
  } finally {view.close();}
});

test('Fuentes de Foxy only lets the teacher remove private attachments, never classroom sources', async () => {
  const { FoxyFuentes } = componentWithPorts('apps/web/src/features/foxy/context/foxy-fuentes.tsx', {});
  const removed=[], page=items=>({items,next:null});
  const view=hookView(FoxyFuentes,{classroomName:'Ciencias',curriculum:{units:[]},selection:{mode:'ALL_CLASSROOM',topicIds:[],sourceIds:[]},
    sources:{PLAN:page([]),MATERIAL:page([{sourceId:'material:shared',kind:'MATERIAL',title:'Del aula',available:true,documentCount:1}]),ACTIVITY:page([])},
    attachments:[{id:'own',name:'Propio.pdf',sizeBytes:2,savedToFolder:false}],onContext(){},onFull(){},onTopic(){},onSource(){},onLoad(){},onUpload:async()=>{},onRemove:id=>removed.push(id),onClose(){}});
  try {
    await view.flush();
    const quitar=descendants(view.tree,n=>n.type==='button'&&/^Quitar/.test(n.props['aria-label']??''));
    assert.deepEqual(quitar.map(n=>n.props['aria-label']),['Quitar «Propio.pdf»']);
    quitar[0].props.onClick();await view.flush();
    const dialogo=descendants(view.tree,n=>n.type?.name==='Dialogo')[0];
    assert.equal(dialogo.props.titulo,'¿Quitar «Propio.pdf»?');
    assert.deepEqual(removed,[],'nothing is removed before confirming');
    descendants(dialogo.props.pie,n=>n.type?.name==='Boton'&&n.props.variante==='primario')[0].props.onClick();await view.flush();
    assert.deepEqual(removed,['own']);
  }finally{view.close();}
});

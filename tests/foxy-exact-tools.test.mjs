import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import assert from 'node:assert/strict';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { hookView, descendants, chatToolButtons } from './agenda-ui-helpers.test.mjs';

test('tool setup does not send without a topic and keeps the choices after a rejected start',async()=>{
  const {FoxyVentana}=componentWithPorts('apps/web/src/features/foxy/tools/foxy-ventana.tsx',{});
  const {faltaEnEtapa}=componentWithPorts('apps/shared-ui/rediseno/chat-herramienta.tsx',{});
  const sent=[],closed=[];
  const view=hookView(FoxyVentana,{id:'NOTE',contexto:'General',temas:[{id:'topic',name:'Luz'}],onPreparar:async(...args)=>{sent.push(args);return false;},onClose:()=>closed.push(true)});
  try{
    await view.flush();
    const ventana=()=>descendants(view.tree,n=>n.type?.name==='VentanaHerramienta')[0];
    // Corte 9, 9c.2: la ventana pide al menos un tema del plan antes de enviar.
    assert.equal(faltaEnEtapa(ventana().props.etapas[0],{...ventana().props.inicial,temas:[]},true,ventana().props.valida).mensaje,'Elegí al menos un tema');
    ventana().props.onEnviar({...ventana().props.inicial,temas:['topic'],nota:'Explicar la luz'});await view.flush();
    // F3: el apunte lleva el formato elegido (por defecto, apunte); 9c.2 suma los temas.
    assert.deepEqual(sent,[['Formato del material: apunte.\nTemas: Luz.\nExplicar la luz',['topic']]]);assert.deepEqual(closed,[]);
    assert.match(ventana().props.error,/No pudimos iniciar la propuesta/);
  }finally{view.close();}
});

test('new chat keeps its selected classroom while starting with an empty draft',async()=>{
  const {FoxyWorkspace}=componentWithPorts('apps/web/src/features/foxy/workspace/foxy-workspace.tsx',{});
  const state={current:{id:'chat',title:'Clase',context:{kind:'CLASSROOM',classroomId:'room'}},conversations:[],turns:[],pending:null,activeTurn:null,busy:false,nextAfterSequence:null,selection:{mode:'ALL_CLASSROOM',topicIds:[],sourceIds:[]},curriculum:{classroomTitle:'Ciencias',canGenerate:true,units:[]},capabilities:{textGeneration:{enabled:true}}};
  const view=hookView(FoxyWorkspace,{state,controller:{},classrooms:[{id:'room',name:'Ciencias'}]});
  try{await view.flush();descendants(view.tree,n=>n.type?.name==='BarraChat')[0].props.onNueva();await view.flush();
    const context=descendants(view.tree,n=>n.type?.name==='ContextoChat')[0];
    assert.match(context.props.texto,/Ciencias/);
    assert.equal(descendants(view.tree,n=>n.type==='textarea')[0].props.value,'');
  }finally{view.close();}
});

test('tool generation sends the actual brief with its purpose without adding visible instructions',async()=>{
  const {FoxyWorkspace}=componentWithPorts('apps/web/src/features/foxy/workspace/foxy-workspace.tsx',{});
  const sent=[],state={current:{id:'chat',title:'Clase',context:{kind:'GENERAL'}},conversations:[],turns:[],pending:null,activeTurn:null,busy:false,nextAfterSequence:null,selection:{topicIds:[],sourceIds:[]},curriculum:null,capabilities:{textGeneration:{enabled:true}}};
  const view=hookView(FoxyWorkspace,{state,controller:{send:async(...args)=>{sent.push(args);return 'accepted';}},classrooms:[]});
  try{await view.flush();
    chatToolButtons(view.tree).filter(n=>renderToStaticMarkup(n).includes('Preparar un apunte'))[0].props.onClick();await view.flush();
    const dialog=descendants(view.tree,n=>n.type?.name==='FoxyVentana')[0];assert.ok(dialog);
    assert.equal(await dialog.props.onPreparar('Una explicación sobre la luz',[]),true);
    assert.deepEqual(sent,[['STUDY_MATERIAL','Una explicación sobre la luz',{topicIds:[],sourceIds:[]}]]);
  }finally{view.close();}
});

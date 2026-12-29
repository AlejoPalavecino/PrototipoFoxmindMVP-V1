import test from 'node:test';
import assert from 'node:assert/strict';
import {componentWithPorts} from './foxmind-3d-flows-loader.test.mjs';
import {descendants,hookView} from './agenda-ui-helpers.test.mjs';

const source={id:'s1',version:'v1',title:'luz.pdf',available:true,readable:true};
const base={folder:{id:'folder',name:'Fotografía',status:'ACTIVE',units:[]},sources:[source],exams:[],memory:{},practices:[],creations:[]};
const ports={'../../../shared/use-chat-attachments':{useChatAttachments:()=>({items:[]})},'../../../../../shared-ui/use-chat-follow':{useChatFollow:()=>({})}};
const input={requestId:'request',kind:'QUIZ',topicIds:[],questionCount:5,difficulty:'MEDIUM'};

function workspace(detail,props={}){
 const {StudyWorkspace}=componentWithPorts('apps/web/src/features/study/ui/study-workspace.tsx',ports);
 const view=hookView(StudyWorkspace,{detail,selectedConversationId:'chat',catalog:{classrooms:[]},onReload:async()=>{},...props});
 const by=predicate=>{const [node]=descendants(view.tree,predicate);assert.ok(node);return node;};
 // Las herramientas se eligen en el menú Herramientas de la barra del chat.
 const openTool=async label=>{const menu=by(node=>node.type?.name==='FoxyMenu');
  const item=menu.props.grupos.flatMap(grupo=>grupo.items).find(tool=>tool.label===label);
  assert.ok(item,label);menu.props.onHerramienta(item.value);await view.flush();};
 return {view,by,openTool};
}

// La ventana arma el pedido (rediseno-estudio-herramientas); acá se le entrega ya armado para ver qué recuerda la carpeta.
const ventana=by=>by(node=>node.type?.name==='StudyVentana');
const enviar=(abierta,nota)=>{const valores={...abierta.props.inicial.valores,nota};
 abierta.props.onEnviar({kind:abierta.props.id,message:nota,topicIds:[],questionCount:5,difficulty:'MEDIUM'},{valores,cambios:{s1:false}});};

test('el borrador de una herramienta que falló no aparece al abrir otra herramienta',async()=>{
 const detail={...base,conversations:[{id:'chat',title:'Repaso',turns:[]}]};
 const {view,by,openTool}=workspace(detail,{run:async()=>{throw Object.assign(Error('synthetic'),{code:'SERVICE_UNAVAILABLE'});}});
 try{
  await view.flush();
  await openTool('Preparar un apunte');
  enviar(ventana(by),'Preguntas de exposición');
  await view.flush();
  await openTool('Conectar ideas');
  assert.equal(ventana(by).props.inicial.valores.nota,'');
  await openTool('Preparar un apunte');
  assert.equal(ventana(by).props.inicial.valores.nota,'Preguntas de exposición');
  assert.deepEqual(ventana(by).props.inicial.cambios,{s1:false},'también recuerda los materiales que se sacaron');
 }finally{view.close();}
});

test('cerrar la ventana sin pedir conserva lo que se eligió y, cuando el pedido salió bien, la nota vuelve vacía',async()=>{
 const detail={...base,conversations:[{id:'chat',title:'Repaso',turns:[]}]};
 const {view,by,openTool}=workspace(detail,{run:async()=>({})});
 try{
  await view.flush();
  await openTool('Preparar un apunte');
  const {inicial,onClose}=ventana(by).props;
  onClose({...inicial,valores:{...inicial.valores,extension:'2',nota:'Con plata'}});
  await view.flush();
  assert.equal(descendants(view.tree,node=>node.type?.name==='StudyVentana').length,0);
  await openTool('Preparar un apunte');
  assert.deepEqual([ventana(by).props.inicial.valores.extension,ventana(by).props.inicial.valores.nota],['2','Con plata']);
  enviar(ventana(by),'Con plata');
  await new Promise(resolve=>setTimeout(resolve,20));await view.flush();
  await openTool('Preparar un apunte');
  assert.deepEqual([ventana(by).props.inicial.valores.extension,ventana(by).props.inicial.valores.nota],['2',''],'lo elegido queda y la nota no se repite sola');
 }finally{view.close();}
});

test('un archivo que se suma en la ventana queda en la carpeta y la ventana sigue abierta',async()=>{
 const subidos=[];let recargas=0;
 const conAdjuntos={...ports,'../../../shared/use-chat-attachments':{useChatAttachments:()=>({items:[],upload:async(ruta,id,archivo,copia)=>{subidos.push([await ruta(),id,archivo.name,copia]);}})}};
 const {StudyWorkspace}=componentWithPorts('apps/web/src/features/study/ui/study-workspace.tsx',conAdjuntos);
 const detail={...base,sources:[],conversations:[{id:'chat',title:'Repaso',turns:[]}]};
 const view=hookView(StudyWorkspace,{detail,selectedConversationId:'chat',catalog:{classrooms:[]},onReload:async()=>{recargas+=1;},run:()=>assert.fail('subir no genera')});
 const abierta=()=>descendants(view.tree,node=>node.type?.name==='StudyVentana')[0];
 try{
  await view.flush();
  descendants(view.tree,node=>node.type?.name==='FoxyMenu')[0].props.onHerramienta('NOTE');await view.flush();
  assert.deepEqual(abierta().props.fuentes,[]);
  await abierta().props.onSubir('nuevo',{name:'guia.pdf'});await view.flush();
  assert.equal(subidos.length,1);assert.deepEqual(subidos[0].slice(1),['nuevo','guia.pdf',true],'guarda una copia en la carpeta');
  assert.equal(recargas,1);assert.ok(abierta());
 }finally{view.close();}
});

test('un pedido sin materiales ofrece agregar material y uno superado ya no ofrece reintentar',async()=>{
 const turns=[{id:'u1',role:'user',text:'Primera',generation:{...input,requestId:'old',status:'INSUFFICIENT',missingInformation:['Agregá material legible.']}},
  {id:'u2',role:'user',text:'Segunda',generation:{...input,requestId:'new',status:'INSUFFICIENT',missingInformation:['Agregá material legible.']}}];
 const {view}=workspace({...base,sources:[],conversations:[{id:'chat',title:'Repaso',turns}]});
 try{
  await view.flush();
  const statuses=descendants(view.tree,node=>node.type?.name==='StudyGenerationStatus');
  assert.equal(statuses.length,2);
  assert.equal(statuses[0].props.superseded,true);
  assert.equal(statuses[1].props.superseded,false);
  assert.equal(statuses[1].props.needsMaterial,true);
  assert.equal(typeof statuses[1].props.onAddMaterial,'function');
 }finally{view.close();}
});

test('el chat muestra el texto parcial de Foxy mientras espera la respuesta',async()=>{
 let finish;const answered=new Promise(resolve=>{finish=resolve;});const reads=[];
 const run=async(action)=>{if(action!=='CHAT')return {};await answered;return {result:{conversation:{turns:[]}}};};
 const readChatPreview=async(requestId)=>{reads.push(requestId);return 'La **exposición** es la luz acumulada';};
 const {view,by}=workspace({...base,conversations:[{id:'chat',title:'Repaso',turns:[]}]},{run,readChatPreview});
 try{
  await view.flush();
  const composer=by(node=>node.type==='textarea'&&node.props['aria-label']==='Tu mensaje para Foxy');
  composer.props.onChange({target:{value:'¿Qué es la exposición?'}});
  await view.flush();
  by(node=>node.type==='form'&&descendants(node,child=>child.type==='textarea'&&child.props['aria-label']==='Tu mensaje para Foxy').length).props.onSubmit({preventDefault(){}});
  await new Promise(resolve=>setTimeout(resolve,900));
  await view.flush();
  assert.ok(reads.length>=1);
  assert.ok(descendants(view.tree,node=>node.type?.name==='FoxyMarkdown'&&String(node.props.markdown).includes('exposición')).length);
  finish();await new Promise(resolve=>setTimeout(resolve,50));await view.flush();
  assert.equal(descendants(view.tree,node=>node.type?.name==='FoxyMarkdown'&&String(node.props.markdown).includes('luz acumulada')).length,0);
 }finally{finish();view.close();}
});

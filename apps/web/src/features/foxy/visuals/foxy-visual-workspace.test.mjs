import test from 'node:test';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {randomUUID} from 'node:crypto';
import {componentWithPorts} from "../../../../../../tests/foxmind-3d-flows-loader.test.mjs";
import {hookView,descendants} from "../../../../../../tests/agenda-ui-helpers.test.mjs";

const conversationId=randomUUID(),assetId=randomUUID(),jobId=randomUUID(),topicId=randomUUID(),otherTopicId=randomUUID();
const job={id:jobId,conversationId,assetId,kind:'IMAGE',aspectRatio:'1:1',state:'READY',errorCode:null,prompt:'Ciclo del agua'};
const {FoxyVisualWorkspace}=componentWithPorts("apps/web/src/features/foxy/visuals/foxy-visual-workspace.tsx",{});
const {FoxyVisualTimeline}=componentWithPorts("apps/web/src/features/foxy/visuals/foxy-visual-timeline.tsx",{});
const fileUrl=(id,mode)=>`/api/v1/foxy-ai/assets/${id}/file?mode=${mode}`;

function fixture(overrides={}) {
 const calls=[],record=name=>(...args)=>calls.push([name,...args]);
 const view=hookView(FoxyVisualWorkspace,{capabilities:{IMAGE:true,DIAGRAM:true},kind:'DIAGRAM',prompt:'Ciclo del agua',busy:false,error:null,onClose:record('close'),
  actions:{start:record('start'),retry:record('retry')},...overrides});
 return {calls,view,ventana:()=>descendants(view.tree,node=>node.type?.name==='VentanaHerramienta')[0].props};
}
const formatos=ventana=>ventana.etapas[0].campos.find(campo=>campo.k==='como').opciones.map(opcion=>opcion.valor);
test('la ventana ofrece esquema e imagen, y los temas elegidos viajan con el pedido',async()=>{
 const initialTopicIds=[topicId];
 const f=fixture({topics:[{id:topicId,name:'Agua'},{id:otherTopicId,name:'Atmósfera'}],initialTopicIds,contextName:'Biología',materialCount:2});
 try {
  await f.view.flush();
  const ventana=f.ventana();
  assert.equal(ventana.contexto,'Foxy trabaja con Biología · 2 fuentes');
  assert.deepEqual(formatos(ventana),['DIAGRAM','IMAGE']);
  assert.deepEqual([ventana.inicial.temas,ventana.inicial.nota,ventana.inicial.como],[[topicId],'Ciclo del agua','DIAGRAM']);
  ventana.onEnviar({...ventana.inicial,temas:[otherTopicId],como:'IMAGE',nota:''});
  assert.deepEqual(f.calls,[['start',[otherTopicId],{kind:'IMAGE',prompt:'Temas: Atmósfera.'}]]);
  assert.deepEqual(initialTopicIds,[topicId],'la selección previa del chat permanece intacta');
 }finally{f.view.close();}
});
test('un formato no disponible no se ofrece ni se envía',async()=>{
 for(const available of ['IMAGE','DIAGRAM']){
  const f=fixture({capabilities:{IMAGE:available==='IMAGE',DIAGRAM:available==='DIAGRAM'},kind:available==='IMAGE'?'DIAGRAM':'IMAGE'});
  try {
   await f.view.flush();
   const ventana=f.ventana();
   assert.deepEqual(formatos(ventana),[available]);
   assert.equal(ventana.inicial.como,available);
   ventana.onEnviar({...ventana.inicial,como:available==='IMAGE'?'DIAGRAM':'IMAGE'});
   assert.deepEqual(f.calls,[]);
   ventana.onEnviar(ventana.inicial);
   assert.deepEqual(f.calls,[['start',undefined,{kind:available,prompt:'Ciclo del agua'}]]);
  }finally{f.view.close();}
 }
 const nada=fixture({capabilities:{IMAGE:false,DIAGRAM:false}});
 try{await nada.view.flush();assert.match(nada.ventana().error,/no están disponibles/u);nada.ventana().onEnviar(nada.ventana().inicial);assert.deepEqual(nada.calls,[]);}finally{nada.view.close();}
});
test('una solicitud sin confirmar se repite tal cual y mientras envía no se manda otra',async()=>{
 const f=fixture({pending:{requestId:'r'},error:'No pudimos confirmar la solicitud.'}),ocupada=fixture({busy:true});
 try{await f.view.flush();await ocupada.view.flush();assert.equal(f.ventana().ok,'Reintentar solicitud');f.ventana().onEnviar(f.ventana().inicial);assert.deepEqual(f.calls,[['retry']]);
  ocupada.ventana().onEnviar(ocupada.ventana().inicial);assert.deepEqual(ocupada.calls,[]);}finally{f.view.close();ocupada.view.close();}
});
test('queued and running jobs expose progress in the conversation without private preview',async()=>{
 for(const [state,title] of [['QUEUED','Tu solicitud está en cola'],['RUNNING','Diseñando una imagen para explicarla']]){
  const jobs=[{...job,state}];
  const stopped=[];
  const timeline=hookView(FoxyVisualTimeline,{jobs,onStop:id=>stopped.push(id),onRetry(){},onOpen(){assert.fail('Un trabajo incompleto no se puede abrir');}});
  try {
   await timeline.flush();
   const html=renderToStaticMarkup(timeline.tree);
   assert.ok(html.includes(title));
   assert.match(html,/role="status" aria-live="polite"/u);
   assert.doesNotMatch(html,/Abrir creación|mode=preview|mode=download/u);
   assert.doesNotMatch(html,new RegExp(assetId));
   const progress=descendants(timeline.tree,node=>node.type?.name==='EsperaChat')[0];
   assert.ok(progress);
   assert.deepEqual(progress.props.etapas,['Pedido recibido','En cola','Preparando la propuesta']);
   assert.equal(progress.props.actual,state==='QUEUED'?1:2);
   progress.props.onDetener();
   assert.deepEqual(stopped,[jobId]);
  }finally{timeline.close();}
 }
});
test('la imagen lista se ve en su tarjeta con el archivo privado propio; una fallida no muestra ninguno',async()=>{
 const linea=async(jobs,props={})=>{const view=hookView(FoxyVisualTimeline,{jobs,assetFileUrl:fileUrl,onStop(){},onRetry(){},onOpen(){},...props});await view.flush();
  const [resultado]=descendants(view.tree,node=>node.type?.name==='ResultadoVisual');if(!resultado)return view;
  view.close();const tarjeta=hookView(resultado.type,resultado.props);await tarjeta.flush();return tarjeta;};
 const ready=await linea([job]),ajena=await linea([job],{assetFileUrl:()=>'https://ajena.test/x'}),failed=await linea([{...job,state:'FAILED',errorCode:'AI_UNAVAILABLE'}]);
 try{
  const paths=descendants(ready.tree,n=>['img','a'].includes(n.type)).map(n=>n.props.src??n.props.href).filter(path=>String(path).includes('/assets/'));
  assert.deepEqual(paths.sort(),[fileUrl(assetId,'download'),fileUrl(assetId,'preview')]);
  assert.doesNotMatch(renderToStaticMarkup(ajena.tree),/ajena\.test/u);
  const html=renderToStaticMarkup(failed.tree);assert.match(html,/No pudimos completar esta propuesta/u);assert.doesNotMatch(html,new RegExp(assetId));
 }finally{ready.close();ajena.close();failed.close();}
});
test('el esquema se lee una vez al aparecer su tarjeta y se dibuja en ella; si falla, se puede volver a cargar',async()=>{
 const esquema={schemaVersion:'foxy-diagram-v2',nodes:[{id:'a',label:'Agua',x:0,y:0},{id:'b',label:'Vapor',x:1,y:1}],edges:[{from:'a',to:'b',label:'se evapora'}]};
 let lecturas=0,falla=true;
 const leerCreacion=async id=>{lecturas++;assert.equal(id,assetId);if(falla)throw new Error('sin red');return {asset:{id,kind:'DIAGRAM',state:'READY'},payload:{title:'Ciclo',diagram:esquema}};};
 const view=hookView(FoxyVisualTimeline,{jobs:[{...job,kind:'DIAGRAM'}],leerCreacion,onStop(){},onRetry(){},onOpen(){}});
 try{
  await view.flush();
  const [resultado]=descendants(view.tree,node=>node.type?.name==='ResultadoVisual'),abierta=hookView(resultado.type,resultado.props);await abierta.flush();abierta.close();
  const [dibujo]=descendants(abierta.tree,node=>node.type?.name==='DibujoEsquema');assert.ok(dibujo);
  const tarjeta=hookView(dibujo.type,dibujo.props);
  try{await tarjeta.flush();await tarjeta.flush();assert.equal(lecturas,1);assert.match(renderToStaticMarkup(tarjeta.tree),/No pudimos mostrar el esquema/u);
   falla=false;descendants(tarjeta.tree,node=>node.type?.name==='Boton')[0].props.onClick();await tarjeta.flush();await tarjeta.flush();assert.equal(lecturas,2);
  }finally{tarjeta.close();}
 }finally{view.close();}
});

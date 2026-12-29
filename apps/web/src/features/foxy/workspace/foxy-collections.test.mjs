import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {componentWithPorts} from "../../../../../../tests/foxmind-3d-flows-loader.test.mjs";
import {descendants,hookView,deferred} from "../../../../../../tests/agenda-ui-helpers.test.mjs";

test('Markdown renders headings, lists and emphasis while treating HTML and unsafe links as text',()=>{
 const {FoxyMarkdown}=componentWithPorts("apps/shared-ui/markdown.tsx",{});
 const html=renderToStaticMarkup(React.createElement(FoxyMarkdown,{markdown:'## Tema\n\n- **Concepto**\n- *Ejemplo*\n\n<img src=x onerror=alert(1)>\n[mal](javascript:alert(1))'}));
 assert.match(html,/<h3>Tema<\/h3>/);assert.match(html,/<ul>/);assert.match(html,/<strong>Concepto<\/strong>/);assert.match(html,/<em>Ejemplo<\/em>/);assert.match(html,/&lt;img/);assert.doesNotMatch(html,/<a|<img/);
 assert.match(renderToStaticMarkup(React.createElement(FoxyMarkdown,{markdown:'## '})),/##/);
 const note=renderToStaticMarkup(React.createElement(FoxyMarkdown,{markdown:'Primera idea\n---\nSegunda idea con `---`.'}));
 assert.match(note,/<p>Primera idea<\/p><hr\s*\/?><p>Segunda idea con <code>---<\/code>/);
});

const conversation={id:'chat',title:'Mi clase',context:{kind:'GENERAL'},revision:'0'};
const chatState={current:conversation,conversations:[conversation],nextConversationCursor:null,turns:[],activeTurn:null,nextAfterSequence:null,pending:null,busy:false,error:'El título cambió en otra sesión.',capabilities:{textGeneration:{enabled:true},diagramGeneration:{enabled:false}}};

test('opening a creation from the Historial closes it and hands the item to the creation panel',async()=>{
 const {FoxyWorkspace}=componentWithPorts("apps/web/src/features/foxy/workspace/foxy-workspace.tsx",{}),opened=[];
 const item={id:'turn',turnId:'turn',kind:'NOTE',title:'Luz',context:{kind:'GENERAL'},status:'PRIVATE',createdAt:'2026-12-01T12:00:00Z',destinations:[]};
 const page=items=>({items,next:null,loading:false,error:null});
 const catalog={conversations:page([conversation]),creations:page([item]),conversationQuery:{q:'',context:'ALL'},creationQuery:{q:'',context:'ALL',type:'ALL',status:'ALL'}};
 const view=hookView(FoxyWorkspace,{state:chatState,catalog,classrooms:[],controller:{},onOpenCreation:value=>opened.push(value)});
 const historial=()=>descendants(view.tree,n=>n.type?.name==='FoxyHistorial')[0];
 try{await view.flush();assert.equal(historial(),undefined,'the Historial opens on demand');
 descendants(view.tree,n=>n.type?.name==='BarraChat')[0].props.onHistorial();await view.flush();
 historial().type(historial().props).props.onAbrirCreacion('turn');await view.flush();
 assert.equal(opened[0],item);assert.equal(historial(),undefined,'the creation opens beside the chat, not under the Historial');
 }finally{view.close();}
});
test('multiline first classroom message derives a one-line title and preserves the full message', async()=>{
 const {FoxyWorkspace}=componentWithPorts("apps/web/src/features/foxy/workspace/foxy-workspace.tsx",{}),calls=[];
 const state={...chatState,error:null,current:{...conversation,title:'Nueva conversación',context:{kind:'CLASSROOM',classroomId:'room'}},curriculum:{canGenerate:true,units:[]},selection:{topicIds:[],sourceIds:[]}};
 const message='Prepará un apunte:\nLa célula y sus partes';
 const view=hookView(FoxyWorkspace,{state,classrooms:[{id:'room',name:'Ciencias'}],controller:{rename:async title=>{calls.push(['rename',title]);return !title.includes('\n');},send:async (_purpose,text)=>{calls.push(['send',text]);return 'accepted';}}});
 try { await view.flush(); descendants(view.tree,n=>n.type==='textarea')[0].props.onChange({target:{value:message}}); await view.flush(); descendants(view.tree,n=>n.type==='form'&&descendants(n,c=>c.type==='textarea').length)[0].props.onSubmit({preventDefault(){}}); await view.flush(); assert.deepEqual(calls,[['rename','Prepará un apunte: La célula y sus partes'],['send',message]]); } finally { view.close(); }
});
test('rename conflict keeps the exact draft open for correction and does not send blank names',async()=>{
 const {FoxyWorkspace}=componentWithPorts("apps/web/src/features/foxy/workspace/foxy-workspace.tsx",{}),calls=[];
 const view=hookView(FoxyWorkspace,{state:chatState,classrooms:[],controller:{select:async()=>true,rename:async title=>{calls.push(title);return false;}}});
 const rename=()=>descendants(view.tree,n=>n.type?.name==='FoxyRenameDialog')[0];
 let dialog;
 try{await view.flush();descendants(view.tree,n=>n.type?.name==='BarraChat')[0].props.onHistorial();await view.flush();descendants(view.tree,n=>n.type?.name==='FoxyHistorial')[0].props.onRename(conversation);await view.flush();
 assert.ok(rename(),'workspace opens the real rename dialog');
 // Mount the extracted owner with the workspace's real callbacks and props.
 dialog=hookView(rename().type,rename().props);await dialog.flush();
 let input=descendants(dialog.tree,n=>n.type==='input'&&n.props.autoFocus)[0];input.props.onChange({target:{value:'Título mío'}});await dialog.flush();
 let form=descendants(dialog.tree,n=>n.type==='form'&&n.props.className!==undefined&&descendants(n,c=>c.type==='input').length)[0];
 // CSS modules are stubbed by this loader; use the field rather than its class.
 form??=descendants(dialog.tree,n=>n.type==='form'&&descendants(n,c=>c.type==='input').length)[0];await form.props.onSubmit({preventDefault(){}});await dialog.flush();await view.flush();
 assert.deepEqual(calls,['Título mío']);input=descendants(dialog.tree,n=>n.type==='input'&&n.props.autoFocus)[0];assert.equal(input.props.value,'Título mío');assert.match(renderToStaticMarkup(dialog.tree),/El título cambió/);
 assert.ok(rename(),'a rejected rename keeps the workspace dialog open');
 input.props.onChange({target:{value:'   '}});await dialog.flush();await descendants(dialog.tree,n=>n.type==='form'&&descendants(n,c=>c.type==='input').length)[0].props.onSubmit({preventDefault(){}});assert.equal(calls.length,1);
 }finally{dialog?.close();view.close();}
});
test('choosing classroom prepares context without sending and blocks composer while loading',async()=>{
 const {FoxyWorkspace}=componentWithPorts("apps/web/src/features/foxy/workspace/foxy-workspace.tsx",{
   '../../../shared/use-chat-attachments':{useChatAttachments:()=>({items:[],ready:true,busy:false})},
 }),pending=deferred(),calls=[];
 const view=hookView(FoxyWorkspace,{state:{...chatState,error:null},classrooms:[{id:'room',name:'Biología'}],controller:{prepareContext:id=>{calls.push(id);return pending.promise;}}});
 try{await view.flush();descendants(view.tree,n=>n.type==='textarea')[0].props.onChange({target:{value:'Mi primer pedido'}});await view.flush();
 descendants(view.tree,n=>n.type?.name==='ContextoChat')[0].props.onClick();await view.flush();
 const picker=descendants(view.tree,n=>n.type?.name==='FoxyContextPicker')[0];
 assert.deepEqual(calls,[]);assert.equal(picker.props.classrooms[0].name,'Biología');
 picker.props.onApply('room');await view.flush();
 assert.deepEqual(calls,['room']);assert.match(renderToStaticMarkup(view.tree),/Preparando contexto/);
 assert.equal(descendants(view.tree,n=>n.type==='button'&&n.props.type==='submit')[0].props.disabled,true);pending.resolve(true);await view.flush();
 }finally{view.close();}
});
test('first message gives a prepared empty classroom conversation a useful title before sending',async()=>{
 const {FoxyWorkspace}=componentWithPorts("apps/web/src/features/foxy/workspace/foxy-workspace.tsx",{}),calls=[];
 const state={...chatState,error:null,current:{...conversation,title:'Nueva conversación',context:{kind:'CLASSROOM',classroomId:'room'}},curriculum:{canGenerate:true,units:[]},selection:{topicIds:[],sourceIds:[]}};
 const view=hookView(FoxyWorkspace,{state,classrooms:[{id:'room',name:'Física'}],controller:{rename:async title=>{calls.push(['rename',title]);return true;},send:async (...args)=>{calls.push(['send',...args]);return 'accepted';}}});
 try{await view.flush();descendants(view.tree,n=>n.type==='textarea')[0].props.onChange({target:{value:'Prepará la clase de luz'}});await view.flush();descendants(view.tree,n=>n.type==='form'&&descendants(n,c=>c.type==='textarea').length)[0].props.onSubmit({preventDefault(){}});await view.flush();assert.equal(calls[0][0],'rename');assert.equal(calls[0][1],'Prepará la clase de luz');assert.equal(calls[1][0],'send');}finally{view.close();}
});
test('Historial creations show type, state and destination classrooms and open the saved creation',()=>{
 const {FoxyHistorial}=componentWithPorts("apps/web/src/features/foxy/collections/foxy-historial.tsx",{}),{PanelHistorial}=componentWithPorts("apps/shared-ui/rediseno/chat-resultado.tsx",{}),calls=[];
 const item={id:'one',kind:'PLAN',title:'Clase de luz',context:{kind:'CLASSROOM',classroomId:'a'},status:'DRAFT',createdAt:'2026-12-01T12:00:00Z',destinations:[{kind:'ACTIVITY',classroomId:'b',classroomName:'Química',id:'activity',state:'DRAFT'},{kind:'MATERIAL',classroomId:'b',classroomName:'Química',id:null,state:'PREPARING'}]};
 const catalog={conversations:{items:[],next:null,loading:false,error:null},creations:{items:[item],next:'cursor',loading:false,error:null},conversationQuery:{q:'',context:'ALL'},creationQuery:{q:'',context:'ALL',type:'ALL',status:'ALL'}};
 const panel=FoxyHistorial({catalog,loaded:{items:[],next:null},classrooms:[{id:'a',name:'Física'}],onMoreCreations:()=>calls.push('more'),onSelect:()=>{},onOpen:value=>calls.push(value),onRename:()=>{},onRemove:()=>{},onClose:()=>calls.push('close')});
 const html=renderToStaticMarkup(React.createElement(PanelHistorial,panel.props));
 assert.match(html,/Plan de clase · Borrador de actividad · Física/);assert.match(html,/En Química</);assert.doesNotMatch(html,/Origen:|Abrir borrador|Asignado|<a /);
 panel.props.mas.creaciones.onMas();panel.props.onAbrirCreacion('one');
 assert.deepEqual(calls,['more','close',item],'the creation opens beside the chat, never as a destination link');
});
test('Historial offers rename and delete for each conversation and disables rows while Foxy works',()=>{
 const {FoxyHistorial}=componentWithPorts("apps/web/src/features/foxy/collections/foxy-historial.tsx",{}),{PanelHistorial}=componentWithPorts("apps/shared-ui/rediseno/chat-resultado.tsx",{}),calls=[];
 const props={loaded:{items:[conversation],next:null},classrooms:[],currentId:'chat',onSelect:id=>calls.push(['select',id]),onRename:value=>calls.push(['rename',value]),onRemove:value=>calls.push(['remove',value]),onClose:()=>{}};
 const panel=FoxyHistorial(props);
 const acciones=panel.props.accionesConversacion(panel.props.conversaciones[0]);
 assert.deepEqual(acciones.map(a=>[a.label,!!a.peligro]),[['Renombrar',false],['Borrar',true]]);
 acciones.forEach(a=>a.onSelect());panel.props.onAbrirConversacion('chat');
 assert.deepEqual(calls,[['rename',conversation],['remove',conversation],['select','chat']]);
 assert.equal(panel.props.conversaciones[0].actual,true);
 const html=renderToStaticMarkup(React.createElement(PanelHistorial,FoxyHistorial({...props,disabled:true}).props));
 assert.doesNotMatch(html,/Más acciones/);assert.match(html,/disabled=""/);assert.match(html,/sólo vos ves tus conversaciones/);
});

test('context, status, type and title filters are composed for the server', () => {
 const {FoxyHistorial}=componentWithPorts('apps/web/src/features/foxy/collections/foxy-historial.tsx',{}), queries=[];
 const query={q:'luz',context:'room',type:'RUBRIC',status:'PUBLISHED'}, page={items:[],next:null,loading:false,error:null};
 const catalog={conversations:page,creations:page,conversationQuery:{q:'luz',context:'room'},creationQuery:query};
 const panel=FoxyHistorial({catalog,loaded:{items:[],next:null},classrooms:[{id:'room',name:'Fotografía'}],onConversationQuery:v=>queries.push(['conv',v]),onCreationQuery:v=>queries.push(['cre',v]),onSelect(){},onRename(){},onRemove(){},onClose(){}});
 assert.deepEqual(panel.props.filtros,{texto:'luz',contexto:'room',tipo:'RUBRIC',estado:'PUBLISHED'});
 panel.props.onFiltros({...panel.props.filtros,texto:'contraste'});
 panel.props.onFiltros({...panel.props.filtros,tipo:'DIAGRAM'});
 panel.props.onFiltros({texto:'luz',contexto:'',tipo:'',estado:''});
 assert.deepEqual(queries,[['conv',{q:'contraste',context:'room'}],['cre',{...query,q:'contraste'}],['cre',{...query,type:'DIAGRAM'}],['conv',{q:'luz',context:'ALL'}],['cre',{q:'luz',context:'ALL',type:'ALL',status:'ALL'}]]);
 assert.deepEqual(panel.props.contextos.map(o=>o.label),['General','Fotografía']);
});

test('visual prompt survives a rebuilt transcript and keeps its place before later text', () => {
 const {renderFoxyTranscript}=componentWithPorts('apps/web/src/features/foxy/conversations/foxy-transcript.tsx',{});
 const turn=(id,at,message)=>({id,createdAt:at,state:'READY',purpose:'CHAT',message,answer:{markdown:'Respuesta'}});
 const first=turn('first','2026-01-01T00:00:01Z','Primer texto');
 const later=turn('later','2026-01-01T00:00:03Z','Texto posterior');
 const visual={id:'visual',createdAt:'2026-01-01T00:00:02Z',kind:'DIAGRAM',state:'READY',prompt:'Consigna original del esquema'};
 const html=renderToStaticMarkup(renderFoxyTranscript({state:{...chatState,turns:[first,later]},
  chatFollow:{},controller:{},attachmentCount:0,enabled:true,visualTimeline:{jobs:[visual],onOpen(){}}}));
 assert.ok(html.indexOf('Primer texto')<html.indexOf(visual.prompt));
 assert.ok(html.indexOf(visual.prompt)<html.indexOf('Texto posterior'));
 assert.match(html,/Explorar esquema/);
});

test('Fuentes de Foxy counts chosen documents against the limit of six and blocks sources past it', async () => {
 const {FoxyFuentes,documentosElegidos}=componentWithPorts('apps/web/src/features/foxy/context/foxy-fuentes.tsx',{}),calls=[];
 const page=items=>({items,next:null}),src=(id,documentCount,available=true)=>({sourceId:id,kind:'MATERIAL',title:id,available,documentCount});
 const sources={PLAN:page([]),MATERIAL:page([src('a',5),src('b',2),src('c',1),src('d',1,false)]),ACTIVITY:page([])};
 const selection={topicIds:[],sourceIds:['a']};
 assert.equal(documentosElegidos(sources,selection),5);
 const view=hookView(FoxyFuentes,{classroomName:'Física',curriculum:{units:[{id:'u',name:'U',topics:[{id:'t',name:'Luz'}]}]},selection,sources,attachments:[],scopeEnabled:true,
  onContext(){},onFull:v=>calls.push(['full',v]),onTopic:id=>calls.push(['topic',id]),onSource:id=>calls.push(['source',id]),onLoad(){},onUpload:async()=>{},onRemove(){},onClose(){}});
 try{
  await view.flush();
  assert.match(renderToStaticMarkup(view.tree),/5 de 6 documentos/);
  const box=title=>descendants(view.tree,n=>n.type==='label'&&renderToStaticMarkup(n).includes(`<strong>${title}</strong>`)||n.type?.name==='Marca'&&renderToStaticMarkup(n).includes(`<strong>${title}</strong>`)).flatMap(l=>descendants(l,n=>n.type==='input'))[0];
  assert.equal(box('a').props.checked,true);assert.equal(box('a').props.disabled,false,'a chosen source can always be removed');
  assert.equal(box('b').props.disabled,true,'two more documents would pass six');
  assert.equal(box('c').props.disabled,false);assert.equal(box('d').props.disabled,true,'unavailable');
  box('c').props.onChange();
  const temas=descendants(view.tree,n=>n.type?.name==='ListaTemas')[0];
  assert.deepEqual(temas.props.temas,[{valor:'t',label:'Luz',grupo:'Unidad 1: U'}]);temas.props.onCambio(['t']);
  descendants(view.tree,n=>n.type==='input'&&n.props.type==='radio'&&n.props.checked===false)[0].props.onChange();
  assert.deepEqual(calls,[['source','c'],['topic','t'],['full',true]]);
 }finally{view.close();}
 const adjuntos=hookView(FoxyFuentes,{classroomName:'Física',curriculum:{units:[]},selection,sources,attachments:[{id:'x',name:'x.pdf'}],scopeEnabled:true,onContext(){},onFull(){},onTopic(){},onSource(){},onLoad(){},onUpload:async()=>{},onRemove(){},onClose(){}});
 try{await adjuntos.flush();assert.match(renderToStaticMarkup(adjuntos.tree),/6 de 6 documentos/,'private attachments count toward the same limit');}finally{adjuntos.close();}
});

test('partial chat text is readable while running and disappears on failure, cancellation, loss of contact or final answer', () => {
 const {renderFoxyTranscript}=componentWithPorts("apps/web/src/features/foxy/conversations/foxy-transcript.tsx",{});
 const turn={id:'turn',sequence:1,state:'RUNNING',purpose:'CHAT',message:'Hola',partialMarkdown:'Primer fragmento <b>sin interpretar</b>',answer:null};
 function render(patch={},pollError=null) {
   return renderToStaticMarkup(renderFoxyTranscript({state:{...chatState,pollError,turns:[{...turn,...patch}],activeTurn:{id:'turn',state:patch.state??'RUNNING'}},chatFollow:{},controller:{},enabled:true}));
 }
 assert.match(render(),/Primer fragmento sin interpretar/);assert.doesNotMatch(render(),/<b>sin interpretar|&lt;b/);
 assert.match(render(),/Detener/);
 for(const state of ['CANCELLED','FAILED','STALE','QUEUED']) assert.doesNotMatch(render({state}),/Primer fragmento/);
 assert.doesNotMatch(render({purpose:'RUBRIC'}),/Primer fragmento/);
 assert.doesNotMatch(render({},'Falló la consulta'),/Primer fragmento/);
 const final=render({state:'READY',answer:{title:'Foxy',markdown:'Contenido final'}});
 assert.match(final,/Contenido final/);
 assert.doesNotMatch(final,/Primer fragmento/);
});

test('the acknowledged turn keeps the same stop control when its first HTTP reading arrives', () => {
 const {renderFoxyTranscript}=componentWithPorts('apps/web/src/features/foxy/conversations/foxy-transcript.tsx',{});
 const activeTurn={id:'accepted-turn',sequence:1,state:'RUNNING'};
 const turn={...activeTurn,purpose:'CHAT',message:'Hola',createdAt:'2026-11-17T12:00:00Z',answer:null,partialMarkdown:'Primer fragmento'};
 function render(turns,pendingVisible) {
   return renderFoxyTranscript({state:{...chatState,error:null,turns,activeTurn},chatFollow:{},controller:{},
     pendingText:'Hola',pendingVisible,enabled:true});
 }
 function runningControl(tree) {
   const entry=descendants(tree,node=>node.type===React.Fragment&&node.key===activeTurn.id)[0];
   assert.ok(entry,'the acknowledged turn must already occupy its keyed transcript entry');
   const body=entry.props.children;
   assert.equal(body.type,React.Fragment);
   // Same slot, same component: React keeps the wait mounted when the turn arrives.
   assert.equal(body.props.children[1]?.type.name,'FoxyEspera');
   const wait=body.props.children[1];
   assert.equal(typeof wait.props.onDetener,'function');
   return wait;
 }
 for (const pendingVisible of [true,false]) {
   const first=runningControl(render([],pendingVisible));
   const next=runningControl(render([turn],false));
   assert.equal(first.type,next.type);
   assert.equal(next.props.parcial,'Primer fragmento');
 }
});

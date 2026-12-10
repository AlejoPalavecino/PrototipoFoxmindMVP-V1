import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { randomUUID } from 'node:crypto';
import { componentWithPorts } from "../../../../../../tests/foxmind-3d-flows-loader.test.mjs";
import { hookView, descendants, chatToolButtons } from "../../../../../../tests/agenda-ui-helpers.test.mjs";

globalThis.window={document:{},location:{replace(){}},addEventListener(){},removeEventListener(){}};
const classroom={id:randomUUID(),name:'Biología'}, conversation={id:randomUUID(),title:'Repaso',context:{kind:'GENERAL'},revision:'0'};
const base={capabilities:{textGeneration:{enabled:true},imageGeneration:{enabled:false},diagramGeneration:{enabled:false}},conversations:[conversation],
  nextConversationCursor:null,current:conversation,turns:[],activeTurn:null,nextAfterSequence:null,pending:null,error:null,busy:false};
function fixture(state=base, props={}){
  const calls=[],controller=Object.fromEntries(['init','create','select','send','retry','loadMore','loadMoreConversations','dispose'].map(name=>[name,(...args)=>calls.push({name,args})]));
  const {FoxyWorkspace}=componentWithPorts("apps/web/src/features/foxy/workspace/foxy-workspace.tsx",{});
  assert.equal(typeof FoxyWorkspace,'function');return {controller,calls,view:hookView(FoxyWorkspace,{controller,state,classrooms:[classroom],...props})};
}

test('an open creation renders beside the chat and keeps the Foxy toolbar and composer', async () => {
  let closed = 0;
  const f = fixture(base, {
    panel: React.createElement('section', { 'aria-label': 'Revisión del quiz' }, 'Preguntas guardadas'),
    onClosePanel: () => { closed++; return true; },
  });
  try {
    await f.view.flush();
    const html = renderToStaticMarkup(f.view.tree);
    assert.match(html, /Revisión del quiz/);
    assert.match(html, />Herramientas</);
    assert.match(html, /<textarea/);
    descendants(f.view.tree, node => node.type?.name === 'BarraChat')[0].props.onNueva();
    assert.equal(closed, 1);
  } finally {
    f.view.close();
  }
});

test('outgoing request replaces the welcome before the server receipt arrives',async()=>{
  const f=fixture({...base,busy:true,pending:{requestId:randomUUID(),revision:'0',purpose:'CHAT',text:'Explicame la exposición',selection:{topicIds:[],sourceIds:[]}}});
  try{await f.view.flush();const html=renderToStaticMarkup(f.view.tree);assert.match(html,/Explicame la exposición/);assert.doesNotMatch(html,/¿Qué preparamos hoy\?/);}
  finally{f.view.close();}
});

test('first send in a new conversation clears the pending copy when its own turn arrives',async()=>{
  const message='Explicame la exposición', next={...conversation,id:randomUUID(),title:message};
  const state={...base,turns:[{id:randomUUID(),sequence:4,state:'READY',purpose:'CHAT',message:'Historial de la otra conversación',answer:null}]};
  const f=fixture(state);
  try {
    f.controller.create=async()=>{state.current=next;state.turns=[];return next.id;};
    f.controller.send=async()=>{
      state.turns=[{id:randomUUID(),sequence:1,state:'READY',purpose:'CHAT',message,answer:{title:'La luz',markdown:'La respuesta ya está lista',warnings:[],missingInformation:[]}}];
      return 'accepted';
    };
    await f.view.flush();
    descendants(f.view.tree,n=>n.type?.name==='BarraChat')[0].props.onNueva();
    await f.view.flush();
    descendants(f.view.tree,n=>n.type==='textarea')[0].props.onChange({target:{value:message}});
    await f.view.flush();
    descendants(f.view.tree,n=>n.type==='form')[0].props.onSubmit({preventDefault(){}});
    await f.view.flush();
    const html=renderToStaticMarkup(f.view.tree);
    assert.match(html,/La respuesta ya está lista/);
    assert.equal(descendants(f.view.tree,n=>/^(MensajePropio|Pedido)$/.test(n.type?.name??'')&&n.props.texto===message).length,1);
    assert.doesNotMatch(html,/Foxy está preparando tu respuesta/);
  }finally{f.view.close();}
});

test('teacher workspace offers conversations, explicit general or classroom creation and message composer',async()=>{
  const f=fixture();try {await f.view.flush();
    const context=descendants(f.view.tree,n=>n.type?.name==='ContextoChat')[0];
    assert.match(context.props.ayuda,/Tocá para cambiarlo/);
    context.props.onClick();await f.view.flush();
    const html=renderToStaticMarkup(f.view.tree);
    assert.match(html,/General/iu);
    const picker=descendants(f.view.tree,n=>n.type?.name==='FoxyContextPicker')[0],pickerView=hookView(picker.type,picker.props);
    try{await pickerView.flush();descendants(pickerView.tree,n=>n.props['data-context-mode']==='classroom')[0].props.onClick();await pickerView.flush();assert.match(renderToStaticMarkup(pickerView.tree),/Biología/iu);assert.equal(f.calls.filter(c=>c.name==='create').length,0);}finally{pickerView.close();}
    assert.ok(chatToolButtons(f.view.tree).some(n=>/Preparar un apunte/iu.test(renderToStaticMarkup(n))));
    assert.match(html,/enviar/iu);assert.ok(descendants(f.view.tree,n=>n.type==='textarea').length>0);
    descendants(f.view.tree,n=>n.type?.name==='BarraChat')[0].props.onHistorial();await f.view.flush();
    const conversations=descendants(f.view.tree,n=>n.type?.name==='FoxyConversationPanel')[0];
    const history=hookView(conversations.type,conversations.props);await history.flush();const select=descendants(history.tree,n=>n.type==='button'&&n.props['aria-current']==='true')[0];assert.ok(select);select.props.onClick();history.close();
    assert.deepEqual(f.calls.find(c=>c.name==='select')?.args,[conversation.id]);
  }finally{f.view.close();}
});

test('workspace shows queued and failure with manual retry, and renders model text without executable HTML',async()=>{
  const malicious='<img src=x onerror=alert(1)>',state={...base,turns:[{id:randomUUID(),sequence:1,state:'READY',purpose:'CHAT',message:'Hola',
    answer:{title:'Respuesta',markdown:malicious,warnings:[],missingInformation:[]},errorCode:null,createdAt:'2026-01-01T00:00:00.000Z'}],
    activeTurn:{id:randomUUID(),sequence:2,state:'QUEUED'},error:'No pudimos confirmar el envío',pending:{requestId:randomUUID(),revision:'0',purpose:'CHAT',text:'Hola',selection:{topicIds:[],sourceIds:[]}}};
  const f=fixture(state);try{await f.view.flush();const html=renderToStaticMarkup(f.view.tree);
    assert.match(html,/&lt;img/iu);assert.doesNotMatch(html,/<img[^>]*onerror/iu);assert.match(html,/cola|pendiente|procesando/iu);
    assert.match(html,/No pudimos confirmar/iu);const retry=descendants(f.view.tree,n=>typeof n.props?.onClick==='function' && /reintentar/i.test(String(n.props.children)))[0];
    assert.ok(retry);retry.props.onClick();assert.equal(f.calls.filter(c=>c.name==='retry').length,1);
  }finally{f.view.close();}
});

test('student is denied before workspace or Foxy client is constructed',async()=>{
  let workspaces=0,clientCalls=0;const student={authenticated:true,user:{id:'student',firstName:'S',lastName:'T',emailVerified:true,accountRole:'student'}};
  const {FoxyScreen}=componentWithPorts("apps/web/src/screens/foxy-screen.tsx",{"next/head":{default:({children})=>React.createElement(React.Fragment,null,children)},
"next/link":{default:({children,...props})=>React.createElement('a',props,children)},
"next/router":{useRouter:()=>({isReady:true,replace:async()=>{}})},
"../../../shared-ui/academic-cover.tsx":{Notice:({children})=>React.createElement('div',null,children)},
"../application/navigation/foxy-document-boundary":{getDocumentEntryPath:()=>'/foxy-ai',isFoxyDocument:()=>true},
"../application/navigation/foxy-navigation-bridge":{createFoxyNavigationBridge:()=>({install(){},dispose(){},navigate(){},replace(){}})},
"../features/identity/index.ts":{createAccountClient:()=>({session:async()=>student})},
"../../features/identity/index.ts":{createAccountClient:()=>({session:async()=>student})},
"../application/navigation/destinations":{authHref:()=>'/sign-in'},
"../application/navigation/account-navbar.tsx":{AccountNavbar:()=>null},
"../features/foxy/index.ts":{...componentWithPorts('apps/web/src/features/foxy/index.ts', {}),FoxyWorkspace:()=>{workspaces++;return null;}},
"../features/foxy/api.ts":{createWebFoxyClient:()=>{clientCalls++;return {};}}});
  const view=hookView(FoxyScreen,{});try {await view.flush();assert.match(renderToStaticMarkup(view.tree),/disponible para docentes/iu);
    assert.equal(workspaces,0);assert.equal(clientCalls,0);
  }finally{view.close();}
});

test('invalid blank or more than 5000 codepoints remains editable and never sends',async()=>{
  for(const text of ['   ','😀'.repeat(5001)]) {
    const f=fixture();try {await f.view.flush();let area=descendants(f.view.tree,n=>n.type==='textarea')[0];
      area.props.onChange({target:{value:text}});await f.view.flush();
      const form=descendants(f.view.tree,n=>n.type==='form' && descendants(n,child=>child.type==='textarea').length>0)[0];
      form.props.onSubmit({preventDefault(){}});await f.view.flush();
      assert.equal(f.calls.filter(c=>c.name==='send').length,0);area=descendants(f.view.tree,n=>n.type==='textarea')[0];assert.equal(area.props.value,text);
      assert.equal(f.calls.filter(c=>c.name==='retry').length,0);
    }finally{f.view.close();}
  }
});

for(const phase of ['load','poll','send']) test(`identity expiry during ${phase} clears workspace and requests sign-in once`,async()=>{
  let identityCallback,disposed=0,notified=0;const subjectId=randomUUID(),chat={...base,turns:[{id:randomUUID(),sequence:1,state:'READY',message:'Contenido privado',answer:null}]};
  const {FoxyWorkspaceSession}=componentWithPorts("apps/web/src/application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx",{"./foxy-workspace":{useFoxyWorkspace:({onIdentityRequired})=>{const [active,setActive]=React.useState(true);React.useEffect(()=>()=>{disposed++;},[]);identityCallback=code=>{if(active){setActive(false);onIdentityRequired(code);}};return {state:active?{subjectId,closed:false,chat,classrooms:[],resource:null,preparation:null,history:null,confirmation:null}:null,runtime:active?{}:null,initializing:false};}},
"../../../features/foxy/index.ts":{...componentWithPorts('apps/web/src/features/foxy/index.ts', {}),useFoxyWorkspaceActions:({runtime})=>({actions:runtime?{chat:{},resource:{open:()=>{}}}:null,ui:runtime?{leave:null,openingResource:false}:null}),FoxyWorkspace:()=>React.createElement('section',null,'Contenido privado')},
"./FoxyResourceWorkspace":{FoxyResourceWorkspace:()=>null},
"../../../features/foxy/api.ts":{createWebFoxyClient:()=>({})}});
  const view=hookView(FoxyWorkspaceSession,{subjectId,onIdentityRequired:()=>{notified++;}});
  try{await view.flush();assert.match(renderToStaticMarkup(view.tree),/Contenido privado/);identityCallback('AUTH_REQUIRED');await view.flush();
    assert.equal(notified,1);assert.doesNotMatch(renderToStaticMarkup(view.tree),/Contenido privado/);
  }finally{view.close();}assert.equal(disposed,1);
});

test('prohibited C0 and C1 control characters remain editable and never send',async()=>{
  for(const text of ['Hola\u0001mundo','Hola\u0085mundo','Hola\u007fmundo']) {
    const f=fixture();try {await f.view.flush();let area=descendants(f.view.tree,n=>n.type==='textarea')[0];
      area.props.onChange({target:{value:text}});await f.view.flush();
      const form=descendants(f.view.tree,n=>n.type==='form' && descendants(n,child=>child.type==='textarea').length>0)[0];
      form.props.onSubmit({preventDefault(){}});await f.view.flush();
      assert.equal(f.calls.filter(c=>c.name==='send').length,0);area=descendants(f.view.tree,n=>n.type==='textarea')[0];assert.equal(area.props.value,text);
    }finally{f.view.close();}
  }
});

test('definitive rejected send keeps exact text available for correction',async()=>{
  const f=fixture();try {await f.view.flush();f.controller.send=async(...args)=>{f.calls.push({name:'send',args});return 'invalid';};
    const text='Texto que necesita corrección';let area=descendants(f.view.tree,n=>n.type==='textarea')[0];area.props.onChange({target:{value:text}});await f.view.flush();
    const form=descendants(f.view.tree,n=>n.type==='form' && descendants(n,child=>child.type==='textarea').length>0)[0];form.props.onSubmit({preventDefault(){}});await f.view.flush();
    area=descendants(f.view.tree,n=>n.type==='textarea')[0];assert.equal(area.props.value,text);assert.equal(f.calls.filter(c=>c.name==='send').length,1);
  }finally{f.view.close();}
});

test('READY answer exposes edit resource even when AI generation is disabled',async()=>{
 const cid=conversation.id,turnId=randomUUID(),calls=[],state={...base,capabilities:{textGeneration:{enabled:false},imageGeneration:{enabled:false},diagramGeneration:{enabled:false}},
  turns:[{id:turnId,sequence:1,state:'READY',purpose:'SUMMARY',message:'Hola',answer:{title:'Resumen',markdown:'Contenido',warnings:[],missingInformation:[]},errorCode:null,createdAt:'2026-01-01T00:00:00.000Z'}]};
 const controller=Object.fromEntries(['init','create','select','send','retry','loadMore','loadMoreConversations','dispose'].map(name=>[name,()=>{}]));
 const {FoxyWorkspace}=componentWithPorts("apps/web/src/features/foxy/workspace/foxy-workspace.tsx",{}),view=hookView(FoxyWorkspace,{controller,state,classrooms:[classroom],onOpenResource:(...args)=>calls.push(args)});
 try{await view.flush();const buttons=descendants(view.tree,n=>n.type==='button'&&n.props.className==='parity-foxy-creationOpen'&&/leer apunte/iu.test(renderToStaticMarkup(n)));assert.equal(buttons.length,1);buttons[0].props.onClick();assert.deepEqual(calls,[[cid,turnId]]);}finally{view.close();}
});

test('non-READY or missing answer never offers resource editing',async()=>{
 for(const [stateName,answer] of [['QUEUED',null],['FAILED',null],['READY',null]]){const state={...base,turns:[{id:randomUUID(),sequence:1,state:stateName,purpose:'CHAT',message:'Hola',answer,errorCode:null,createdAt:'2026-01-01T00:00:00.000Z'}]};
  const f=fixture(state);try{await f.view.flush();assert.equal(descendants(f.view.tree,n=>n.type==='button'&&/editar recurso/iu.test(String(n.props.children))).length,0);}finally{f.view.close();}}
});

test('session binds one subject runtime and guarded actions to chat and material dialog',async()=>{
 const subjectId=randomUUID(),cid=randomUUID(),tid=randomUUID(),rid=randomUUID(),calls=[];
 const snapshot={subjectId,closed:false,chat:{...base,current:{...conversation,id:cid}},resource:{status:'editing',resource:{id:rid}},preparation:{},history:{},confirmation:{},classrooms:[classroom],classroomsError:null};
 const runtime={resource:{},chat:{},preparation:{},history:{},confirmation:{}},actions={chat:{},resource:{open:(...args)=>calls.push(['open',...args])},preparation:{},history:{},confirmation:{}};
 const {FoxyWorkspaceSession}=componentWithPorts("apps/web/src/application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx",{"./foxy-workspace":{useFoxyWorkspace:input=>{calls.push(['hook',input.subjectId]);return {state:snapshot,runtime,initializing:false};}},
"../../../features/foxy/index.ts":{...componentWithPorts('apps/web/src/features/foxy/index.ts', {}),useFoxyWorkspaceActions:()=>({actions,ui:{leave:null,openingResource:false,loadingDestinationId:null,error:null}}),FoxyWorkspace:props=>React.createElement(React.Fragment,null,React.createElement('button',{onClick:()=>props.onOpenResource(cid,tid)},'Editar recurso'),props.panel),createFoxyChatController:()=>({init:async()=>{},getState:()=>({...base}),dispose:()=>{}})},
"./FoxyResourceWorkspace":{FoxyResourceWorkspace:()=>React.createElement('div',{'data-testid':'resource-dialog'},'Editor de material')},
"./academic-classroom-client.ts":{createWebClassroomClient:()=>({call:async()=>({teach:[]})})},
"../../../features/foxy/api.ts":{createWebFoxyClient:()=>({})}});
 const view=hookView(FoxyWorkspaceSession,{subjectId,onIdentityRequired:()=>{}});try{await view.flush();assert.ok(calls.some(c=>c[0]==='hook'&&c[1]===subjectId));
  assert.match(renderToStaticMarkup(view.tree),/Editor de material/);const workspace=descendants(view.tree,n=>typeof n.props?.onOpenResource==='function')[0];assert.ok(workspace);workspace.props.onOpenResource(cid,tid);assert.deepEqual(calls.find(c=>c[0]==='open'),['open',cid,tid]);
 }finally{view.close();}
});

test('verified teacher screen passes subject identity and isolates session by user key',async()=>{
 const id=randomUUID(),seen=[],teacher={authenticated:true,user:{id,firstName:'D',lastName:'T',emailVerified:true,accountRole:'teacher'}};
 const {FoxyScreen}=componentWithPorts("apps/web/src/screens/foxy-screen.tsx",{"next/head":{default:({children})=>React.createElement(React.Fragment,null,children)},
"next/link":{default:({children,...props})=>React.createElement('a',props,children)},
"next/router":{useRouter:()=>({isReady:true,replace:async()=>{}})},
"../../../shared-ui/academic-cover.tsx":{Notice:({children})=>React.createElement('div',null,children)},
"../application/navigation/foxy-document-boundary":{getDocumentEntryPath:()=>'/foxy-ai',isFoxyDocument:()=>true},
"../application/navigation/foxy-navigation-bridge":{createFoxyNavigationBridge:()=>({install(){},dispose(){},navigate(){},replace(){}})},
"../features/identity/index.ts":{createAccountClient:()=>({session:async()=>teacher})},
"../../features/identity/index.ts":{createAccountClient:()=>({session:async()=>teacher})},
"../application/navigation/destinations":{authHref:()=>'/sign-in'},
"../application/navigation/account-navbar.tsx":{AccountNavbar:()=>null},
"../application/workflows/foxy-workspace/FoxyWorkspaceSession":{FoxyWorkspaceSession:props=>{seen.push(props.subjectId);return React.createElement('section',null,'Foxy');}}});const view=hookView(FoxyScreen,{});try{await view.flush();renderToStaticMarkup(view.tree);assert.ok(seen.includes(id));const nodes=descendants(view.tree,n=>n.props?.subjectId===id);assert.ok(nodes.some(n=>n.key===id));}finally{view.close();}
});

test('session delegates both PDF URLs to the single runtime client without creating another client',async()=>{
 const subjectId=randomUUID(),pid=randomUUID(),calls=[],snapshot={subjectId,closed:false,chat:base,resource:{status:'editing',resource:{id:randomUUID()}},preparation:{},history:{},confirmation:{},classrooms:[],classroomsError:null};
 const runtime={publicationFileUrl:(id,mode)=>{calls.push(['runtimeUrl',id,mode]);return `/api/v1/foxy-ai/publications/${id}/file?mode=${mode}`;}},actions={chat:{},resource:{open:()=>{}},preparation:{},history:{},confirmation:{}};
 const {FoxyWorkspaceSession}=componentWithPorts("apps/web/src/application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx",{"./foxy-workspace":{useFoxyWorkspace:()=>({state:snapshot,runtime,initializing:false})},
"../../../features/foxy/index.ts":{...componentWithPorts('apps/web/src/features/foxy/index.ts', {}),useFoxyWorkspaceActions:()=>({actions,ui:{leave:null,openingResource:false}}),FoxyWorkspace:()=>null},
"./FoxyResourceWorkspace":{FoxyResourceWorkspace:()=>null},
"../../../features/foxy/api.ts":{createWebFoxyClient:()=>{calls.push(['extraClient']);return {publicationFileUrl:()=>'/unexpected'};}}});
 const view=hookView(FoxyWorkspaceSession,{subjectId,onIdentityRequired:()=>{}});try{await view.flush();const node=descendants(view.tree,n=>typeof n.props?.panel?.props?.publicationFileUrl==='function')[0]?.props.panel;assert.ok(node);
  for(const mode of ['preview','download'])assert.equal(node.props.publicationFileUrl(pid,mode),`/api/v1/foxy-ai/publications/${pid}/file?mode=${mode}`);
  assert.deepEqual(calls,[['runtimeUrl',pid,'preview'],['runtimeUrl',pid,'download']]);
 }finally{view.close();}
});

test('session native navigation guard includes only active management operations',async()=>{
 const subjectId=randomUUID(),rid=randomUUID();let binding,management={pending:null,busy:false,management:{cleanupState:'PENDING'}};
 const snapshot={subjectId,closed:false,chat:base,resource:{status:'editing',resource:{id:rid},dirty:false,busy:false,pending:null},preparation:{busy:false,pending:null},history:{},confirmation:{busy:false,pending:null},management,classrooms:[],classroomsError:null};
 const runtime={getState:()=>({...snapshot,management})},actions={chat:{},resource:{open:()=>{}},preparation:{},history:{},confirmation:{},management:{},requestNavigate:()=>{}};
 const {FoxyWorkspaceSession}=componentWithPorts("apps/web/src/application/workflows/foxy-workspace/FoxyWorkspaceSession.tsx",{"./foxy-workspace":{useFoxyWorkspace:()=>({state:snapshot,runtime,initializing:false})},
"../../../features/foxy/index.ts":{...componentWithPorts('apps/web/src/features/foxy/index.ts', {}),useFoxyWorkspaceActions:()=>({actions,ui:{leave:null,openingResource:false}}),FoxyWorkspace:()=>null},
"./FoxyResourceWorkspace":{FoxyResourceWorkspace:()=>null}});
 const view=hookView(FoxyWorkspaceSession,{subjectId,onIdentityRequired:()=>{},onRegister:value=>{binding=value;}});
 try{await view.flush();assert.ok(binding);assert.equal(binding.shouldBlock(),false,'durable cleanup alone must not block');
  for(const active of [{pending:'RETRY',busy:false},{pending:'DISCARD',busy:false},{pending:null,busy:true}]){management={...management,...active};assert.equal(binding.shouldBlock(),true,JSON.stringify(active));}}
 finally{view.close();}
});

test('compact layout opens auxiliary panels while keeping the composer mounted and exposes Nuevo chat',async()=>{
  const {FoxyChatLayout}=componentWithPorts('apps/shared-ui/FoxyChatLayout.tsx',{});
  const controls=[], composer=React.createElement('textarea',{'aria-label':'Mensaje'});
  const context=React.createElement('button',{type:'button'},'General');
  const view=hookView(FoxyChatLayout,{view:'chat',onView:value=>controls.push(value),children:composer,context,onNew:()=>controls.push('new'),
    history:React.createElement('button',{type:'button','data-foxy-thread':true},'Conversación anterior'),tools:'Herramientas',creations:'Creaciones'});
  try{
    await view.flush();
    const find=name=>descendants(view.tree,n=>n.type==='button'&&renderToStaticMarkup(n).includes(name))[0];
    assert.ok(find('Historial'));
    assert.equal(find('Historial').props['aria-haspopup'],'dialog');
    find('Historial').props.onClick(); await view.flush();
    assert.ok(descendants(view.tree,n=>n.type==='textarea').length);
    assert.ok(find('Conversación anterior'));
    const dialog=descendants(view.tree,n=>n.type?.name==='FoxyDialog')[0];assert.ok(dialog);dialog.props.footer.props.onClick(); await view.flush();
    assert.equal(find('Conversación anterior'),undefined);
    find('Nuevo chat').props.onClick();
    assert.equal(controls.at(-1),'new');
  }finally{view.close();}
});

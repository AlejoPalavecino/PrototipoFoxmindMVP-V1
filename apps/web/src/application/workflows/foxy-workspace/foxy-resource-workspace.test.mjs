import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {randomUUID} from 'node:crypto';
import {componentWithPorts} from "../../../../../../tests/foxmind-3d-flows-loader.test.mjs";
import {hookView,descendants} from "../../../../../../tests/agenda-ui-helpers.test.mjs";
const rid=randomUUID(),pid=randomUUID(),room=randomUUID(),unit=randomUUID(),topic=randomUUID();
const resource={status:'editing',resource:{id:rid,conversationId:randomUUID(),sourceTurnId:randomUUID(),title:'Resumen',markdown:'Texto',revision:'1'},draft:{title:'Resumen',markdown:'<script>alert(1)</script>'},dirty:true,busy:false,pending:null,conflict:null,error:null,errorCode:null};
const publication={id:pid,resourceId:rid,resourceRevision:'1',classroomId:room,title:'Material',unitId:unit,topicId:topic,state:'READY',revision:'2'};
const detail={id:room,name:'Biologia',role:'teacher',archived:false,revision:'3',units:[{id:unit,name:'Unidad',topics:[{id:topic,name:'Tema'}]}],plans:[]};
function fixture(changes={}){const calls=[],record=name=>(...args)=>calls.push([name,...args]);const actions={resource:{updateDraft:record('draft'),save:record('save'),retry:record('retry'),close:record('close'),resolveConflict:record('resolveConflict'),refreshConflict:record('refreshConflict')},
 preparation:{selectDestination:record('destination'),setTitle:record('title'),selectUnit:record('unit'),selectTopic:record('topic'),prepare:record('prepare'),retry:record('prepareRetry')},
 history:{loadMore:record('loadMore'),select:record('select'),refreshList:record('refreshList'),refreshSelected:record('refreshSelected')},confirmation:{review:record('review'),setReviewed:record('reviewed'),confirm:record('confirm'),retry:record('confirmRetry')},cancelLeave:record('cancelLeave'),discardAndContinue:record('discard'),saveAndContinue:record('saveAndContinue')};
 const props={resource,preparation:{destination:detail,metadata:{title:'Material',unitId:unit,topicId:topic},canPrepare:true,busy:false,pending:null,result:null,error:null},
 history:{items:[publication],selectedId:pid,inspection:{publication,classroomRevision:'3',classroomArchived:false,errorCode:null},staleResource:false,loading:false,inspectionLoading:false,error:null,inspectionError:null,nextAfterId:null},
 confirmation:{review:{publication,classroomRevision:'3',classroomName:'Biologia',unitName:'Unidad',topicName:'Tema'},reviewed:false,reviewing:false,busy:false,pending:null,canReview:true,canConfirm:false,receipt:null,error:null},
 classrooms:[detail],ui:{leave:null,openingResource:false,loadingDestinationId:null,error:null},actions,publicationFileUrl:(id,mode)=>`/api/v1/foxy-ai/publications/${id}/file?mode=${mode}`,...changes};
 const {FoxyResourceWorkspace}=componentWithPorts("apps/web/src/application/workflows/foxy-workspace/FoxyResourceWorkspace.tsx",{});assert.equal(typeof FoxyResourceWorkspace,'function');return {calls,view:hookView(FoxyResourceWorkspace,props)};}
test('opening a saved resource starts in reading mode with personal PDF and Word downloads',async()=>{
 const f=fixture({resource:{...resource,dirty:false,draft:{title:'Resumen',markdown:'## Introducción'},resource:{...resource.resource,markdown:'## Introducción'}}});
 try{await f.view.flush();
  const html=renderToStaticMarkup(f.view.tree);
  assert.match(html,/<h3>Introducción<\/h3>/);
  const sharing=descendants(f.view.tree,n=>n.props.className==='fmr-foxy-rec-compartir')[0];assert.ok(sharing);assert.equal(sharing.props.hidden,true);
  assert.doesNotMatch(html,/Descargar TXT/u);
  assert.match(html,/Ver el PDF/u);
  assert.match(html,/Descargar Word/u);
  const edit=descendants(f.view.tree,n=>n.type==='button'&&renderToStaticMarkup(n).includes('>Editar</button>'))[0];assert.ok(edit);edit.props.onClick();await f.view.flush();
  assert.equal(descendants(f.view.tree,n=>n.props.className==='fmr-foxy-rec-editor')[0].props.hidden,false);
  assert.deepEqual(f.calls,[]);
 }finally{f.view.close();}
});

test('both private readers show the saved title once and retain the first distinct section', async () => {
 const title='Exposición y contraste en fotografía', section='La taza junto a la ventana';
 const markdown=`# ${title}\n\n## ${section}\n\nDetalles del ejemplo.`;
 const teacher=fixture({resource:{...resource,dirty:false,draft:{title,markdown},resource:{...resource.resource,title,markdown}}}).view;
 const {StudyDocumentEditor}=componentWithPorts('apps/web/src/features/study/creations/study-creation-editor.tsx',{});
 const student=hookView(StudyDocumentEditor,{creation:{id:rid,kind:'NOTE',title,markdown}});
 try {
  await Promise.all([teacher.flush(),student.flush()]);
  const [teacherReader]=descendants(teacher.tree,node=>node.props['aria-label']==='Lectura del recurso');
  const [studentReader]=descendants(student.tree,node=>node.type?.name==='Dialogo');
  assert.equal(studentReader.props.titulo,title,'el título guardado encabeza su ventana');
  for(const [reader,veces] of [[teacherReader,1],[React.createElement(React.Fragment,null,studentReader.props.children),0]]){
   const html=renderToStaticMarkup(reader);
   assert.equal(html.split(title).length-1,veces);
   assert.match(html,new RegExp(section,'u'));
  }
 }finally{student.close();teacher.close();}
});
test('resource workspace has one accessible dialog and passes the draft to the visual editor',async()=>{const f=fixture();try{await f.view.flush();const html=renderToStaticMarkup(f.view.tree);
 assert.equal(descendants(f.view.tree,n=>n.props?.role==='dialog').length,1);
 assert.equal(descendants(f.view.tree,n=>n.type?.name==='DocumentEditor')[0]?.props.value,resource.draft.markdown);
 assert.match(html,/role="textbox".*aria-multiline="true"/iu);
 assert.match(html,/guardar cambios/iu);
 assert.doesNotMatch(html,/<script>alert/iu);
 }finally{f.view.close();}});
test('workspace exposes actual destination hierarchy and private preparation',async()=>{const f=fixture();try{await f.view.flush();const html=renderToStaticMarkup(f.view.tree);for(const name of ['Biologia','Unidad','Tema'])assert.match(html,new RegExp(name,'iu'));
 assert.match(html,/preparar pdf/iu);assert.match(html,/todavía no|no.*visible|privad/iu);
 }finally{f.view.close();}});
test('READY review has safe preview and requires explicit checkbox before confirmation',async()=>{const f=fixture();try{await f.view.flush();const html=renderToStaticMarkup(f.view.tree);assert.match(html,/revis/iu);assert.match(html,/vista previa/iu);
 const links=descendants(f.view.tree,n=>n.type==='a' && String(n.props.href).includes(`/publications/${pid}/file`));assert.ok(links.length);for(const link of links){assert.ok(link.props.href.startsWith('/api/v1/foxy-ai/'));if(link.props.target==='_blank')assert.match(link.props.rel,/noopener/);}
 const checkbox=descendants(f.view.tree,n=>n.type==='input'&&n.props.type==='checkbox');assert.ok(checkbox.length);assert.equal(checkbox[0].props.checked,false);
 const button=descendants(f.view.tree,n=>n.type==='button'&&/publicar|confirmar/iu.test(String(n.props.children)));assert.ok(button.length);assert.equal(button[0].props.disabled,true);assert.equal(f.calls.filter(x=>x[0]==='confirm').length,0);
 }finally{f.view.close();}});
test('leave guard is inline in same dialog and does not dispatch without choice',async()=>{const f=fixture({ui:{leave:{reason:'unsaved',canSave:true},openingResource:false,loadingDestinationId:null,error:null}});try{await f.view.flush();
 assert.equal(descendants(f.view.tree,n=>n.props?.role==='dialog').length,1);const html=renderToStaticMarkup(f.view.tree);assert.match(html,/descartar/iu);assert.match(html,/seguir editando|permanecer/iu);assert.equal(f.calls.length,0);
 }finally{f.view.close();}});

test('conflict preserves local draft and offers both resolution choices',async()=>{const f=fixture({resource:{...resource,conflict:{...resource.resource,title:'Servidor',revision:'2'},errorCode:'CONFLICT'}});try{await f.view.flush();const html=renderToStaticMarkup(f.view.tree);
 assert.match(html,/conflicto|cambió|cambio/iu);assert.match(html,/conservar|mantener/iu);assert.match(html,/servidor|versión/iu);
 assert.equal(descendants(f.view.tree,n=>n.type?.name==='DocumentEditor')[0]?.props.value,resource.draft.markdown);
 }finally{f.view.close();}});

test('successful receipt identifies publication in destination library without duplicate confirmation',async()=>{const f=fixture({confirmation:{review:null,reviewed:false,reviewing:false,busy:false,pending:null,canReview:false,canConfirm:false,
 receipt:{publicationId:pid,materialId:randomUUID(),publicationRevision:'3',classroomRevision:'4'},error:null}});try{await f.view.flush();const html=renderToStaticMarkup(f.view.tree);
 assert.match(html,/publicado/iu);assert.match(html,/biblioteca/iu);assert.equal(f.calls.filter(x=>x[0]==='confirm').length,0);
 }finally{f.view.close();}});

test('history load error offers retry and does not claim empty history',async()=>{
 const f=fixture({history:{items:[],nextAfterId:null,loading:false,inspectionLoading:false,selectedId:null,inspection:null,staleResource:false,error:'No pudimos cargar las preparaciones.',inspectionError:null}});
 try{await f.view.flush();const html=renderToStaticMarkup(f.view.tree);assert.doesNotMatch(html,/todavía no hay preparaciones|sin preparaciones/iu);
  const button=descendants(f.view.tree,n=>n.type==='button'&&n.props.children==='Reintentar historial')[0];assert.ok(button);button.props.onClick();assert.ok(f.calls.some(x=>x[0]==='refreshList'));
 }finally{f.view.close();}
});

test('conflict shows the actual server markdown for comparison as escaped text',async()=>{
 const f=fixture({resource:{...resource,conflict:{...resource.resource,title:'Servidor',markdown:'SERVER_CONTENT_DIFF',revision:'2'},errorCode:'CONFLICT'}});
 try{await f.view.flush();assert.match(renderToStaticMarkup(f.view.tree),/SERVER_CONTENT_DIFF/);}finally{f.view.close();}
});

test('invalid title input exposes aria-invalid and describes its field error',async()=>{
 const f=fixture({resource:{...resource,draft:{title:'',markdown:'Texto'},errorCode:'INVALID_INPUT',error:'Revisá el recurso.'}});
 try{await f.view.flush();const input=descendants(f.view.tree,n=>n.type==='input'&&n.props.value==='')[0];assert.ok(input);assert.equal(input.props['aria-invalid'],true);assert.ok(input.props['aria-describedby']);
 }finally{f.view.close();}
});

test('confirmation review shows exact frozen title before student visibility',async()=>{
 const frozen={...publication,title:'FROZEN_LIBRARY_TITLE'},f=fixture({confirmation:{review:{publication:frozen,classroomRevision:'3',classroomName:'Biologia',unitName:'Unidad',topicName:'Tema'},reviewed:false,reviewing:false,busy:false,pending:null,canReview:true,canConfirm:false,receipt:null,error:null}});
 try{await f.view.flush();assert.match(renderToStaticMarkup(f.view.tree),/FROZEN_LIBRARY_TITLE/);}finally{f.view.close();}
});

test('receipt recovered without review links to the exact material in the destination library',async()=>{
 const materialId=randomUUID();
 const f=fixture({confirmation:{review:null,reviewed:false,reviewing:false,busy:false,pending:null,canReview:false,canConfirm:false,receipt:{publicationId:pid,materialId,publicationRevision:'3',classroomRevision:'4'},error:null}});
 try{await f.view.flush();const html=renderToStaticMarkup(f.view.tree);assert.match(html,/Biologia/iu);assert.match(html,/Abrir Biblioteca/iu);
 const links=descendants(f.view.tree,n=>n.type==='a'&&String(n.props.href).startsWith('/mis-aulas?'));
 assert.deepEqual(links.map(x=>Object.fromEntries(new URL(x.props.href,'http://local').searchParams)),[{aula:room,destino:'material',materialId}]);
 }finally{f.view.close();}
});

test('resource dialog passes selected preparation and management actions to the management panel',async()=>{
 const calls=[],captured=[],record=name=>(...args)=>calls.push([name,...args]);
 const selected={...publication,state:'FAILED'},caps={publicationId:pid,publicationRevision:'2',canRetry:true,retryReason:null,canDiscard:true,cleanupState:'NOT_REQUESTED'};
 const management={management:caps,loading:false,busy:false,pending:null,discardReview:null,discardReviewed:false,canRetry:true,canReviewDiscard:true,canDiscard:false,receipt:null,error:null,errorCode:null};
 const actions={resource:{close:record('close')},preparation:{},history:{},confirmation:{},management:{retryPreparation:record('retryPreparation')}};
 const props={resource,preparation:{destination:detail,metadata:{title:'Material',unitId:unit,topicId:topic},canPrepare:false,busy:false,pending:null,error:null},
  history:{items:[selected],selectedId:pid,inspection:{publication:selected,classroomRevision:'3',classroomArchived:false,errorCode:'FILE_NOT_READY'},staleResource:false,loading:false,inspectionLoading:false,error:null,inspectionError:null,nextAfterId:null},
  confirmation:{review:null,reviewed:false,reviewing:false,busy:false,pending:null,canReview:false,canConfirm:false,receipt:null,error:null},management,
  classrooms:[detail],ui:{leave:null,openingResource:false,loadingDestinationId:null,error:null},actions,publicationFileUrl:()=>''};
 const {FoxyResourceWorkspace}=componentWithPorts("apps/web/src/application/workflows/foxy-workspace/FoxyResourceWorkspace.tsx",{"../../../features/foxy/index.ts":{...componentWithPorts('apps/web/src/features/foxy/index.ts', {}),FoxyPublicationManagementPanel:panelProps=>{captured.push(panelProps);return React.createElement('span',null,'MANAGEMENT_PANEL');}}});
 const view=hookView(FoxyResourceWorkspace,props);try{await view.flush();assert.match(renderToStaticMarkup(view.tree),/MANAGEMENT_PANEL/);assert.ok(captured.some(item=>item.publication?.id===pid&&item.management===management));
  const panel=captured.at(-1);assert.equal(panel.actions,actions.management);assert.equal(calls.length,0);
 }finally{view.close();}
});

test('newer discarded history row never exposes an older selected READY preview or publication',async()=>{
 const discarded={...publication,state:'DISCARDED',revision:'3'};
 const f=fixture({history:{items:[discarded],selectedId:pid,inspection:{publication,classroomRevision:'3',classroomArchived:false,errorCode:null},staleResource:false,loading:false,inspectionLoading:false,error:null,inspectionError:null,nextAfterId:null}});
 try{await f.view.flush();const links=descendants(f.view.tree,n=>n.type==='a'&&String(n.props.href).includes(`/publications/${pid}/file`));assert.equal(links.length,0);
  for(const button of descendants(f.view.tree,n=>n.type==='button'&&/revisar publicaci[oó]n|publicar en biblioteca/iu.test(String(n.props.children))))assert.equal(button.props.disabled,true);
  assert.equal(f.calls.filter(x=>x[0]==='confirm').length,0);
 }finally{f.view.close();}
});

test('handoff opens sharing directly for a saved resource while a conflict prioritizes the local editor', async () => {
 const clean=fixture({initialHandoffMode:'RUBRIC',resource:{...resource,dirty:false,draft:{title:resource.resource.title,markdown:resource.resource.markdown}}});
 try{await clean.view.flush();assert.equal(descendants(clean.view.tree,n=>n.props.className==='fmr-foxy-rec-compartir')[0].props.hidden,false);assert.deepEqual(clean.calls,[]);}finally{clean.view.close();}
 const conflict=fixture({initialHandoffMode:'RUBRIC',resource:{...resource,errorCode:'CONFLICT'}});
 try{await conflict.view.flush();const editor=descendants(conflict.view.tree,n=>n.props.className==='fmr-foxy-rec-editor')[0];assert.equal(editor.props.hidden,false);assert.ok(descendants(editor,n=>n.type?.name==='DocumentEditor'&&n.props.value===resource.draft.markdown).length);assert.equal(descendants(conflict.view.tree,n=>n.props.className==='fmr-foxy-rec-compartir')[0].props.hidden,true);assert.deepEqual(conflict.calls,[]);}finally{conflict.view.close();}
});

test('history identifies a previously shared version before selecting a destination again', async () => {
 const oldVersion={...publication,state:'PUBLISHED',resourceRevision:'0'};
 const f=fixture({resource:{...resource,dirty:false},history:{items:[oldVersion],nextAfterId:null,loading:false}});
 try{
   await f.view.flush();
   const html=renderToStaticMarkup(f.view.tree);
   assert.match(html,/Compartida desde una versión guardada|Editar esta creación no modifica/);
   assert.doesNotMatch(html,/Privada hasta que decidas compartirla/);
   assert.match(html,/Descargar Word/);
 }finally{f.view.close();}
});

test('legacy model markdown line breaks are restored without changing already formatted content', () => {
 const {formatFoxyModelMarkdown}=componentWithPorts('apps/web/src/features/foxy/conversations/foxy-markdown-format.ts',{});
 const legacy='# Luz\\n\\n- Apertura\\n- Exposición';
 assert.equal(formatFoxyModelMarkdown(legacy),'# Luz\n\n- Apertura\n- Exposición');
 const edited='Foto\n\nTexto literal de código: \\n';
 assert.equal(formatFoxyModelMarkdown(edited),edited);
});

test('teacher and student readers use the same saved Word and PDF inputs', async () => {
 const markdown='# Escalas\n\n- Calculá **$4 \\times 50$ cm**.';
 const teacher=fixture({resource:{...resource,dirty:false,resource:{...resource.resource,title:'Escalas',markdown}}}).view;
 const {StudyDocumentEditor}=componentWithPorts('apps/web/src/features/study/creations/study-creation-editor.tsx',{});
 const student=hookView(StudyDocumentEditor,{creation:{id:rid,kind:'NOTE',title:'Escalas',markdown}});
 const blobs=[];
 const previousDocument=globalThis.document;
 const {createObjectURL, revokeObjectURL}=URL;
 try{
  await Promise.all([teacher.flush(),student.flush()]);
  globalThis.document={createElement:()=>({click(){},remove(){}}),body:{append(){}}};
  URL.createObjectURL=blob=>{blobs.push(blob);return 'blob:foxmind-synthetic';};
  URL.revokeObjectURL=()=>{};
  for(const view of [teacher,student]){
   for(const name of ['Descargar Word']){
    const [download]=descendants(view.tree,node=>node.type?.name==='DocumentDownloads');
    assert.equal(download.props.markdown,markdown);
    assert.match(renderToStaticMarkup(download),/Ver el PDF/u);
    const actions=hookView(download.type,download.props);
    await actions.flush();
    const [button]=descendants(actions.tree,node=>node.type==='button'&&renderToStaticMarkup(node).includes(name));
    assert.ok(button,name);
    button.props.onClick();
    actions.close();
   }
  }
 }finally{
  globalThis.document=previousDocument;
  URL.createObjectURL=createObjectURL;
  URL.revokeObjectURL=revokeObjectURL;
  student.close();teacher.close();
 }
 assert.deepEqual(await blobs[0].arrayBuffer(),await blobs[1].arrayBuffer());
});

test('«Guardar en la biblioteca» abre la preparación para Biblioteca; al volver, Actividades sigue disponible',async()=>{
 const limpio={...resource,dirty:false,draft:{title:'Resumen',markdown:'Texto'}};
 for(const [initialHandoffMode,titulo] of [['LIBRARY','Llevar a Biblioteca'],['ACTIVITY','Continuar en Actividades']]){
  const f=fixture({panel:true,resource:limpio,initialHandoffMode,creationLabel:'Respuesta de Foxy',handoffRuntime:{activityHandoff:{reset(){}}},handoffState:{}});
  const deMarco=()=>descendants(f.view.tree,n=>n.type?.name==='FoxyCreationPanelFrame')[0].props;
  const pie=()=>deMarco().footer.props;
  try{await f.view.flush();
   const panel=()=>descendants(deMarco().children,n=>n.props?.id==='foxy-resource-title')[0].props.children;
   assert.equal(panel(),titulo);
   const biblioteca=descendants(deMarco().children,n=>n.props?.['aria-labelledby']==='foxy-publish-title')[0];
   assert.equal(biblioteca.props.hidden,initialHandoffMode!=='LIBRARY');
   pie().onBack();await f.view.flush();
   assert.equal(pie().mode,'reading');
   pie().onHandoff();await f.view.flush();
   assert.equal(panel(),'Continuar en Actividades');
   const traspaso=descendants(deMarco().children,n=>n.type?.name==='FoxyActivityHandoffPanel')[0];
   assert.equal(traspaso.props.initialMode,'ACTIVITY');
   assert.deepEqual(f.calls,[],'abrir el panel no prepara ni publica nada');
  }finally{f.view.close();}
 }
});

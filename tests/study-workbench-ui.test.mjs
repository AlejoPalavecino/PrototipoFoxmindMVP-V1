import {renderToStaticMarkup} from 'react-dom/server';
import test from 'node:test';
import assert from 'node:assert/strict';
import {componentWithPorts} from './foxmind-3d-flows-loader.test.mjs';
import {descendants,hookView} from './agenda-ui-helpers.test.mjs';

const source={id:'s1',version:'v1',title:'luz.pdf',available:true,readable:true,origin:'OWN',fileId:'f1'};
const units=[{id:'u1',title:'La luz',topics:[{id:'t1',title:'Exposición'},{id:'t2',title:'Contraste'},{id:'t3',title:'Apertura'}]}];
const question=(id,text)=>({id,prompt:text,type:'SINGLE',options:[{id:'a',text:'Poca luz'},{id:'b',text:'Mucho contraste'}],sourceRefs:[{id:'s1',version:'v1'}]});
const finalized={id:'p0',kind:'QUIZ',status:'FINALIZED',title:'Antes',questions:[question('q0','x')],
 result:{questions:[{id:'q0',topicId:'t1',score:1},{id:'q1',topicId:'t1',score:1},{id:'q2',topicId:'t2',score:0.5},{id:'q3',topicId:'t2',score:0},{id:'q4',topicId:'t2',score:null}]}};
const open={id:'p1',kind:'QUIZ',status:'IN_PROGRESS',title:'Exposición y contraste',questions:[question('q1','Un retrato con sombras marcadas muestra…')],answers:{}};
const future=new Date(Date.now()+3*86400000).toISOString();
const exams=[{id:'e1',timeZone:'America/Argentina/Buenos_Aires',sessions:[{id:'ss1',topicId:'t2',startAt:future,endAt:future,topicIds:['t2'],title:'Repaso',minutes:25,reminderMinutes:null},
 {id:'ss2',topicId:'t3',startAt:new Date(Date.now()+86400000).toISOString(),endAt:future,topicIds:['t3'],title:'Sin confirmar',minutes:10,reminderMinutes:null}]}];
const base={folder:{id:'folder',name:'Fotografía y luz',status:'ACTIVE',bannerKey:'x',units,linkedClassroomId:null},sources:[source],exams,scheduledReviewSessions:[{sessionId:'ss1',eventId:'ev'}],
 memory:{},practices:[finalized,open],creations:[],imageGenerationAvailable:false,conversations:[{id:'chat',title:'Repaso',turns:[]}]};
const ports={'../../../shared/use-chat-attachments':{useChatAttachments:()=>({items:[]})},'../../../../../shared-ui/use-chat-follow':{useChatFollow:()=>({})}};

function workspace(detail=base,props={}){
 const {StudyWorkspace}=componentWithPorts('apps/web/src/features/study/ui/study-workspace.tsx',ports);
 const view=hookView(StudyWorkspace,{detail,selectedConversationId:'chat',catalog:{classrooms:[]},onReload:async()=>{},run:async()=>({}),...props});
 const by=(predicate,root=view.tree)=>{const [node]=descendants(root,predicate);assert.ok(node);return node;};
 const expand=element=>element.type(element.props);
 // 11g: la carpeta usa la cáscara del chat común; el hilo es StudyHilo y lo abierto va al costado.
 const hilo=()=>by(node=>node.type?.name==='StudyHilo');
 const lado=()=>descendants(view.tree,node=>node.type==='section'&&node.props.className==='fmr-estudio-lado')[0]?.props.children;
 const temas=async()=>{by(node=>node.type?.name==='BotonTemas').props.onAbrir({});await view.flush();return expand(by(node=>node.type?.name==='StudyRail'));};
 const elegidos=()=>descendants(view.tree,node=>node.type?.name==='StudyHilo').length&&by(node=>node.type?.name==='ContextoChat').props.texto;
 return {view,by,expand,hilo,lado,temas,elegidos};
}
const label=node=>node.props?.['aria-label'];

test('los temas muestran su dominio real y Agregar material abre la biblioteca',async()=>{
 const {view,by,expand,temas}=workspace();
 try{
  await view.flush();
  const rail=await temas();
  const topicButtons=descendants(rail,node=>node.type==='button'&&node.props.className==='study-rail-topic');
  assert.equal(topicButtons.length,3);
  const meters=descendants(rail,node=>node.type==='span'&&node.props.role==='img').map(label);
  // Exposición 2/2 correctas = 3 de 3; Contraste (0.5+0)/2 = 1 de 3; Apertura sin evidencia.
  assert.deepEqual(meters,['Dominio: 3 de 3','Dominio: 1 de 3']);
  assert.equal(descendants(rail,node=>node.type==='small'&&node.props.children==='Sin practicar').length,1);
  assert.ok(descendants(rail,node=>node.type==='section'&&label(node)==='Próximo repaso').length);
  assert.equal(descendants(rail,node=>node.type==='span'&&[node.props.children].flat().join('').includes('Sin confirmar')).length,0);
  topicButtons[1].props.onClick();await view.flush();
  const after=descendants(expand(by(node=>node.type?.name==='StudyRail')),node=>node.type==='button'&&node.props.className==='study-rail-topic');
  assert.equal(after[1].props['aria-pressed'],false);
  assert.equal(after[0].props['aria-pressed'],true);
  assert.equal(by(node=>node.type?.name==='BotonTemas').props.practicados,2,'Temas 2/3: dos con práctica corregida');
  const add=descendants(rail,node=>node.type==='button'&&node.props.className==='study-rail-add')[0];
  add.props.onClick({currentTarget:{}});await view.flush();
  assert.ok(descendants(view.tree,node=>node.type?.name==='FoxyDialog'&&node.props.title==='Biblioteca de contexto').length);
 }finally{view.close();}
});

test('sin práctica finalizada ningún tema inventa dominio',async()=>{
 const {view,by,temas}=workspace({...base,practices:[open],exams:[],scheduledReviewSessions:[]});
 try{
  await view.flush();
  assert.equal(by(node=>node.type?.name==='BotonTemas').props.practicados,0);
  const rail=await temas();
  assert.equal(descendants(rail,node=>node.type==='span'&&node.props.role==='img').length,0);
  assert.equal(descendants(rail,node=>node.type==='small'&&node.props.children==='Sin practicar').length,3);
  assert.equal(descendants(rail,node=>node.type==='section'&&label(node)==='Próximo repaso').length,0);
 }finally{view.close();}
});

test('abrir una práctica la muestra al costado mientras el chat sigue montado',async()=>{
 const {view,by,hilo,lado}=workspace();
 try{
  await view.flush();
  assert.equal(lado(),undefined);
  hilo().props.onPractice('p1');await view.flush();
  by(node=>node.type==='button'&&node.props.className==='primary'&&descendants(view.tree,n=>n.type?.name==='Dialog'&&n.props.title==='Tu creación').length>0).props.onClick();await view.flush();
  const panel=lado();
  assert.equal(panel.type.name,'StudyPracticeView');
  assert.equal(panel.props.practice.id,'p1');
  assert.equal(panel.props.closeLabel,'Cerrar práctica');
  assert.equal(by(node=>node.type==='section'&&node.props.className==='fmr-estudio-lado').props['aria-label'],'Práctica abierta');
  assert.ok(hilo(),'chat sigue montado');
  assert.equal(by(node=>node.type==='section'&&node.props.className==='fmr-estudio').props['data-lado'],'abierto');
 }finally{view.close();}
});

const strong=node=>descendants(node,child=>child.type==='strong')[0]?.props.children;
const groupOf=(tree,title)=>descendants(descendants(tree,node=>node.type==='section'&&node.props['aria-label']===title)[0],node=>node.type==='button');

test('la bienvenida ofrece cuatro intenciones y elegir una monta su formulario sobre el redactor',async()=>{
 const {view,by}=workspace();
 try{
  await view.flush();
  const intents=groupOf(view.tree,'Para estudiar');
  assert.deepEqual(intents.map(strong),['Entender un tema','Practicar','Preparar una evaluación','Organizar mi repaso']);
  assert.deepEqual(groupOf(view.tree,'Más herramientas').map(strong),['Preparar un apunte','Conectar ideas','Crear ejercicios']);
  intents[1].props.onClick();await view.flush();
  const dock=by(node=>node.type?.name==='StudyToolDock');
  assert.equal(dock.props.kind,'QUIZ');assert.equal(dock.props.count,5);
  assert.equal(descendants(view.tree,node=>node.type?.name==='FoxyDialog').length,0,'no abre un segundo cuadro modal');
  assert.equal(descendants(view.tree,node=>node.type==='textarea').length,1,'un solo cuadro de texto');
  const submit=by(node=>node.type==='button'&&node.props.type==='submit');
  assert.equal([submit.props.children].flat()[0],'Preparar práctica');
  const chosen=dock.props.selected;
  const chips=descendants(view.tree,node=>node.type==='button'&&String(node.props['aria-label']).startsWith('Quitar ')).map(label);
  assert.deepEqual(chips,units[0].topics.filter(topic=>chosen.includes(topic.id)).map(topic=>'Quitar '+topic.title));
 }finally{view.close();}
});

test('Imagen aparece sólo con generación de imágenes y Organizar mi repaso abre el plan',async()=>{
 const {view,by}=workspace({...base,imageGenerationAvailable:true});
 try{
  await view.flush();
  assert.equal(groupOf(view.tree,'Más herramientas').map(strong).at(-1),'Crear una imagen');
  const barra=by(node=>node.type?.name==='BarraChat');
  assert.deepEqual(barra.props.grupos.flatMap(grupo=>grupo.items).map(item=>item.nombre).slice(-1),['Crear una imagen'],'el menú Herramientas tiene las mismas');
  barra.props.onHerramienta('PLAN');await view.flush();
  assert.equal(descendants(view.tree,node=>node.type?.name==='StudyToolDock').length,0);
  assert.equal(by(node=>node.type?.name==='Dialog'&&node.props.className==='parity-study-plan-dialog').props.title,'Un plan para llegar con calma');
  assert.ok(by(node=>node.type?.name==='StudyExamPlanner').props.initialRequest.topicIds.length,'parte de los temas elegidos');
 }finally{view.close();}
});

test('la cabecera dice con qué temas trabaja Foxy y cuántos ya practicaste',async()=>{
 const {view,by}=workspace();
 try{
  await view.flush();
  const temas=by(node=>node.type?.name==='BotonTemas');
  assert.deepEqual([temas.props.practicados,temas.props.total],[2,3]);
  const contexto=by(node=>node.type?.name==='ContextoChat');
  assert.ok(['Toda la carpeta','Exposición','Contraste','Apertura'].includes(contexto.props.texto)||/^\d temas$/.test(contexto.props.texto));
  assert.equal(by(node=>node.type?.name==='EstadoCompartida').props.compartida,false,'sin aula vinculada es sólo tuya');
 }finally{view.close();}
});

test('el resultado lleva a practicar lo que falló o a organizar el repaso con esos temas',async()=>{
 const {view,by,hilo,lado}=workspace();
 const openFinished=async()=>{
  hilo().props.onPractice('p0');await view.flush();
  by(node=>node.type==='button'&&node.props.className==='primary'&&descendants(view.tree,n=>n.type?.name==='Dialog'&&n.props.title==='Tu creación').length>0).props.onClick();await view.flush();
  return lado();
 };
 try{
  await view.flush();
  let panel=await openFinished();
  assert.equal(panel.props.practice.id,'p0');
  panel.props.onPracticeMissed(['t2','borrado']);await view.flush();
  assert.equal(lado(),undefined,'cierra la práctica');
  const dock=by(node=>node.type?.name==='StudyToolDock');
  assert.equal(dock.props.kind,'QUIZ');
  assert.deepEqual(dock.props.selected,['t2'],'sólo los temas que fallaron y siguen en la carpeta');
  panel=await openFinished();
  panel.props.onPlanReview(['t2']);await view.flush();
  const planner=by(node=>node.type?.name==='StudyExamPlanner');
  assert.deepEqual(planner.props.initialRequest.topicIds,['t2']);
  assert.equal(planner.props.examId,undefined,'abre un plan nuevo, no uno guardado');
 }finally{view.close();}
});

test('la colección vacía ofrece Crear carpeta y los temas del diálogo tienen nombre accesible',async()=>{
 const {StudyCollectionView}=componentWithPorts('apps/web/src/features/study/folders/study-folder-collection.tsx',{});
 let created=0;
 const view=hookView(StudyCollectionView,{catalog:{items:[],classrooms:[],covers:[]},onCreate:()=>{created++;},onEnter(){}});
 try{
  await view.flush();
  const html=renderToStaticMarkup(view.tree);
  assert.match(html,/Todavía no tenés carpetas/);
  assert.doesNotMatch(html,/type="search"/,'sin carpetas no hay nada que buscar');
  const creates=descendants(view.tree,node=>typeof node.props?.onClick==='function'&&/Crear carpeta/.test(renderToStaticMarkup(node)));
  assert.ok(creates.length>=1);
  creates[0].props.onClick();
  assert.equal(created,1);
 }finally{view.close();}
 const {StudyChatComposer}=componentWithPorts('apps/web/src/features/study/conversations/presentation/study-chat-composer.tsx',{});
 const dropped=[];
 const composer=StudyChatComposer({text:'',pending:null,busy:false,active:true,generationBlocked:false,attachmentsBusy:false,sourceCount:1,folderName:'F',topics:units[0].topics.slice(0,2),onDropTopic:id=>dropped.push(id),onText(){},onSend:async()=>{},onLibrary(){},onAttach:async()=>{}});
 const chips=descendants(composer,node=>node.type==='button'&&String(node.props['aria-label']).startsWith('Quitar '));
 assert.deepEqual(chips.map(node=>node.props['aria-label']),['Quitar Exposición','Quitar Contraste']);
 chips[1].props.onClick();assert.deepEqual(dropped,['t2']);
});

test('la colección muestra el avance real, si se comparte y la última actividad de cada carpeta (11d)',async()=>{
 const {StudyCollectionView}=componentWithPorts('apps/web/src/features/study/folders/study-folder-collection.tsx',{});
 const folder=(id,extra={})=>({id,name:id,subject:'Fotografía',academicYear:2026,bannerKey:'general',status:'ACTIVE',revision:'1',linkedClassroomId:null,planFileId:null,...extra});
 const items=[folder('Luz',{progress:{topics:5,practicedTopics:3,weakestTopic:{id:'c',title:'Contraste'}},progressShared:true,linkedClassroomId:'aula',updatedAt:'2030-01-09T15:00:00'}),
  folder('Lengua',{progress:{topics:0,practicedTopics:0},updatedAt:'2030-01-05T10:00:00'}),folder('Borrador',{status:'DRAFT',wizardStep:1,updatedAt:'2030-01-10T08:00:00'})];
 const entered=[];
 const view=hookView(StudyCollectionView,{catalog:{items,classrooms:[],covers:[]},onCreate(){},onEnter:id=>entered.push(id),ahora:new Date('2030-01-10T12:00:00')});
 try{
  await view.flush();
  const html=renderToStaticMarkup(view.tree);
  assert.doesNotMatch(html,/Seguí donde quedaste|Tema más flojo/,'«Seguí donde dejaste» vive en Inicio');
  assert.match(html,/Fotografía · de tu aula.*Luz.*3 de 5 temas practicados.*Compartida con tu docente.*Ayer/s);
  assert.match(html,/Lengua.*Sólo vos.*Hace 5 días/s);
  assert.equal((html.match(/role="progressbar"/g)??[]).length,1,'una carpeta sin temas no muestra una barra vacía');
  assert.match(html,/Carpetas a medio crear.*Borrador · quedaste en el paso 2, «El programa» · guardado hoy/s);
  const card=descendants(view.tree,node=>node.type?.name==='TarjetaCarpeta')[0];
  card.type(card.props).props.onClick();
  assert.deepEqual(entered,['Luz']);
 }finally{view.close();}
});

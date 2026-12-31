import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import assert from 'node:assert/strict';
import {componentWithPorts} from './foxmind-3d-flows-loader.test.mjs';
import {descendants,hookView} from './agenda-ui-helpers.test.mjs';
import {loadTsModule} from './helpers/load-ts-module.mjs';

const input={requestId:'request',kind:'NOTE',topicIds:['topic'],questionCount:5,difficulty:'MEDIUM',status:'COMPLETE'};
const base={folder:{id:'folder',name:'Mi estudio',status:'ACTIVE',units:[]},sources:[],exams:[],memory:{},practices:[]};
const ports={'../../../shared/use-chat-attachments':{useChatAttachments:()=>({items:[]})},'../../../../../shared-ui/use-chat-follow':{useChatFollow:()=>({})}};

test('recarga completa muestra tarjeta del ID guardado y abre esa creación, no la última',async()=>{
 const {StudyWorkspace}=componentWithPorts('apps/web/src/features/study/ui/study-workspace.tsx',ports);
 const first={id:'first',title:'Mi propuesta guardada',markdown:'Contenido real',kind:'NOTE'},other={id:'last',title:'Otra creación',markdown:'Otro contenido',kind:'NOTE'};
 const detail={...base,creations:[first,other],conversations:[{id:'chat',title:'Mi idea',turns:[{id:'u',role:'user',text:'Mi indicación',generation:input},{id:'a',role:'assistant',generationRequestId:'request',creationId:'first'}]},{id:'newer-chat',title:'Chat posterior',turns:[]}]};
 const view=hookView(StudyWorkspace,{detail,selectedConversationId:'chat',catalog:{classrooms:[]},onReload:async()=>{},run:async()=>assert.fail('leer no genera otra propuesta')});
 try{await view.flush();const cards=descendants(view.tree,node=>node.type?.name==='ResultadoEstudio');assert.equal(cards.length,1);assert.equal(cards[0].props.id,first.id);assert.ok(descendants(view.tree,node=>node.type?.name==='TarjetaResultado'&&node.props.titulo===first.title).length);cards[0].props.onAbrir();await view.flush();assert.equal(descendants(view.tree,node=>node.type?.name==='StudyCreationEditor')[0].props.creation.id,'first');}finally{view.close();}
});

test('tarjeta de práctica no filtra consignas, respuestas ni soluciones en el chat',async()=>{
 const {StudyWorkspace}=componentWithPorts('apps/web/src/features/study/ui/study-workspace.tsx',ports);
 const detail={...base,creations:[],practices:[{id:'practice',title:'Practicar lo aprendido',status:'ACTIVE',questions:[{id:'q',prompt:'CONSIGNA_PRIVADA',explanation:'SOLUCION_PRIVADA'}],answers:{q:'RESPUESTA_PRIVADA'}}],conversations:[{id:'chat',title:'Práctica',turns:[{id:'u',role:'user',text:'Quiero practicar',generation:{...input,kind:'QUIZ'}},{id:'a',role:'assistant',generationRequestId:'request',practiceId:'practice'}]}]};
 const view=hookView(StudyWorkspace,{detail,catalog:{classrooms:[]},onReload:async()=>{}});
 try{await view.flush();const transcript=descendants(view.tree,node=>node.type==='div'&&node.props['aria-label']==='Mensajes con Foxy')[0];const rendered=renderToStaticMarkup(transcript);assert.ok(rendered.includes('Practicar lo aprendido'));for(const secret of ['CONSIGNA_PRIVADA','SOLUCION_PRIVADA','RESPUESTA_PRIVADA'])assert.equal(rendered.includes(secret),false);assert.equal(descendants(transcript,node=>node.type?.name==='FoxyMarkdown').length,0);}finally{view.close();}
});

test('recarga pendiente bloquea doble envío y ofrece cancelar la identidad persistida',async()=>{
 let cancelled;
 const {StudyWorkspace}=componentWithPorts('apps/web/src/features/study/ui/study-workspace.tsx',ports);
 const detail={...base,creations:[],conversations:[{id:'chat',title:'Mi idea',turns:[{id:'u',role:'user',text:'Mi indicación',generation:{...input,status:'PENDING'}}]}]};
 const view=hookView(StudyWorkspace,{detail,catalog:{classrooms:[]},onReload:async()=>{},cancelGeneration:async id=>{cancelled=id;return 'CANCELLED';}});
 try{await view.flush();assert.equal(descendants(view.tree,node=>node.type?.name==='RedactorChat')[0].props.deshabilitado,true);const state=descendants(view.tree,node=>node.type?.name==='StudyGenerationStatus')[0];assert.equal(state.props.request.requestId,'request');state.props.onStop();await view.flush();assert.equal(cancelled,'request');}finally{view.close();}
});

test('Herramientas envía la descripción de la imagen y Creaciones abre el visor privado', async () => {
 const { StudyWorkspace } = componentWithPorts('apps/web/src/features/study/ui/study-workspace.tsx', ports);
 const creation = { id: 'image', title: 'Célula vegetal', markdown: '', kind: 'IMAGE' };
 const detail = { ...base, imageGenerationAvailable: true, creations: [creation], conversations: [{ id: 'chat', title: 'Dibujos', turns: [] }] };
 const calls = [];
 const view = hookView(StudyWorkspace, { detail, selectedConversationId: 'chat', catalog: { classrooms: [] }, onReload: async () => {},
  run: async (...args) => { calls.push(args); return {}; } });
 const find = (tree, predicate) => { const [node] = descendants(tree, predicate); assert.ok(node); return node; };
 const by = predicate => find(view.tree, predicate);
 const barra = () => by(node => node.type?.name === 'BarraChat');
 try {
  await view.flush();
  const menu = by(node => node.type?.name === 'FoxyMenu');
  assert.ok(menu.props.grupos.flatMap(grupo => grupo.items).some(item => item.value === 'IMAGE' && item.label === 'Crear una imagen'));
  menu.props.onHerramienta('IMAGE');
  await view.flush();
  // La herramienta se abre en su ventana y entrega el pedido armado.
  const ventana = by(node => node.type?.name === 'StudyVentana');
  assert.equal(ventana.props.id, 'IMAGE');
  ventana.props.onEnviar({ kind: 'IMAGE', message: 'Célula vegetal ilustrada', topicIds: [], questionCount: 5, difficulty: 'MEDIUM' }, ventana.props.inicial);
  await view.flush();
  assert.equal(descendants(view.tree, node => node.type?.name === 'StudyVentana').length, 0, 'la ventana se cierra al enviar');
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], 'GENERATE');
  assert.deepEqual(calls[0][1], { kind: 'IMAGE', message: 'Célula vegetal ilustrada', topicIds: [], questionCount: 5, difficulty: 'MEDIUM', conversationId: 'chat' });
  // Las creaciones viven en el Historial, con su filtro por tipo.
  barra().props.onHistorial();
  await view.flush();
  const historial = by(node => node.type?.name === 'StudyHistorial');
  assert.deepEqual(historial.type(historial.props).props.tipos, [{ value: 'IMAGE', label: 'Imagen' }], 'el filtro ofrece los tipos que hay');
  historial.props.onCreacion('image', 'IMAGE');
  await view.flush();
  const preview = by(node => node.type?.name === 'StudyImagePreview');
  const image = hookView(preview.type, preview.props);
  try {
   await image.flush();
   assert.match(renderToStaticMarkup(find(image.tree, node => node.type?.name === 'ImagenEstudio')), /<img src="\/api\/v1\/study-folders\/folder\/images\/image" alt="Célula vegetal"/);
   assert.equal(find(image.tree, node => node.type === 'a' && node.props.download).props.href, '/api/v1/study-folders/folder/images/image?mode=download');
  } finally { image.close(); }
  assert.equal(calls.length, 1, 'abrir y descargar una imagen no invoca generación');
 } finally { view.close(); }
});
test('volver a preparar recupera el pedido y sus opciones sin generar ni sobrescribir', async () => {
 const { StudyWorkspace } = componentWithPorts('apps/web/src/features/study/ui/study-workspace.tsx', ports);
 const topic = { id: 'topic', title: 'Anafase' };
 const folder = { ...base.folder, units: [{ id: 'u', title: 'Mitosis', topics: [topic] }] };
 const source = { id: 'explain', kind: 'EXPLANATION', title: 'Las dos copias', markdown: 'Explicación.' };
 const generation = { ...input, kind: source.kind, sourceIds: ['s'], questionCount: 7, difficulty: 'HARD' };
 const detail = { ...base, folder, creations: [source], conversations: [{ id: 'chat', title: 'Biología', turns: [
   { role: 'user', text: 'Explicá la separación', generation },
   { role: 'assistant', generationRequestId: input.requestId, creationId: source.id },
 ] }] };
 const view = hookView(StudyWorkspace, { detail, catalog: {classrooms: []}, run: () => assert.fail('Abrir el formulario no genera') });
 try {
   await view.flush();
   descendants(view.tree, node => node.type?.name === 'BarraChat')[0].props.onHistorial();
   await view.flush();
   descendants(view.tree, node => node.type?.name === 'StudyHistorial')[0].props.onRepetir('explain', 'EXPLANATION', 'Las dos copias');
   await view.flush();
   const { id, inicial, sourceIds } = descendants(view.tree, n => n.type?.name === 'StudyVentana')[0].props;
   assert.equal(id, 'EXPLANATION');
   assert.equal(inicial.valores.nota, 'Explicá la separación');
   assert.deepEqual(inicial.valores.temas, ['topic'], 'el tema original vuelve a quedar elegido');
   assert.deepEqual(sourceIds, ['s'], 'y los materiales de aquella vez');
   assert.equal(detail.creations.length, 1);
 } finally { view.close(); }
});

test('volver a preparar una práctica trae su cantidad, sus tipos y su dificultad', async () => {
 const { valoresDelPedido } = loadTsModule('apps/web/src/features/study/tools/study-ventanas.ts');
 const valores = valoresDelPedido('QUIZ', { ...input, kind: 'QUIZ', message: 'Con gráficos', questionCount: 7, difficulty: 'HARD', questionTypes: ['TRUE_FALSE'], correctionMode: 'END' });
 assert.deepEqual([valores.nota, valores.cantidad, valores.dif, valores.tipos, valores.corr], ['Con gráficos', '7', 'HARD', ['TRUE_FALSE'], 'END']);
});

test('un esquema guardado abre su chat original y ocupa el espacio de lectura', async () => {
 const { StudyWorkspace } = componentWithPorts('apps/web/src/features/study/ui/study-workspace.tsx', ports);
 const diagram = { schemaVersion: 'foxy-diagram-v2', title: 'Agua', description: 'Dos estados', direction: 'LEFT_RIGHT',
  nodes: [{ id: 'a', label: 'Agua', explanation: 'Líquido' }, { id: 'b', label: 'Vapor', explanation: 'Gas' }],
  edges: [{ from: 'a', to: 'b', label: 'Evapora', explanation: 'Cambio de estado' }] };
 const saved = { id: 'saved-map', title: 'Ciclo del agua', kind: 'OUTLINE', markdown: 'Dos estados', diagram, conversationId: 'original' };
 const selected = [];
 const detail = { ...base, creations: [saved], conversations: [
  { id: 'original', title: 'Chat del esquema', turns: [] }, { id: 'other', title: 'Otro chat', turns: [] },
 ] };
 const view = hookView(StudyWorkspace, { detail, selectedConversationId: 'other', catalog: { classrooms: [] },
  onConversationSelect: id => selected.push(id), run: () => assert.fail('abrir un esquema no llama a Gemini') });
 try {
  await view.flush();
  const lado = () => descendants(view.tree, node => node.type === 'section' && node.props.className === 'fmr-estudio-lado')[0]?.props.children;
  const hilo = () => descendants(view.tree, node => node.type?.name === 'StudyHilo')[0];
  descendants(view.tree, node => node.type?.name === 'BarraChat')[0].props.onHistorial();
  await view.flush();
  descendants(view.tree, node => node.type?.name === 'StudyHistorial')[0].props.onCreacion('saved-map', 'OUTLINE');
  await view.flush();
  assert.deepEqual(selected, ['original']);
  // The diagram opens in the workbench panel and the original chat stays beside it.
  assert.match(renderToStaticMarkup(lado()), /Navegación del esquema/);
  assert.doesNotMatch(renderToStaticMarkup(lado()), /<dialog|¿Qué te gustaría entender mejor/);
  assert.ok(hilo(), 'el chat sigue al lado');
  lado().props.onClose();
  await view.flush();
  assert.equal(lado(), undefined);
  assert.equal(hilo().props.current.id, 'original');
 } finally { view.close(); }
});

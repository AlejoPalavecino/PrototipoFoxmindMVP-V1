import test from 'node:test';
import assert from 'node:assert/strict';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Las ventanas de las herramientas de Mi estudio (odd/tasks/estudio-herramientas-app.md), tomadas de design/estudio-herramientas.
const base = 'apps/web/src/features/study/tools/';
const { studyVentanas, valoresEstudio, valoresDelPedido, pedidoEstudio, faltasEstudio, camposDe, partesEstudio } = loadTsModule(`${base}study-ventanas.ts`);
const { studyRequest, studyRequestBrief, studyRequestDetails, studyRequestNote } = loadTsModule('src/core/domain/study/study-tool-lines.ts');
const temas = [{ id: 't1', title: 'Ecuaciones' }, { id: 't2', title: 'Fracciones' }, { id: 't3', title: 'Áreas' }];
const partes = id => studyVentanas[id].partes.map(([titulo, campos]) => [titulo, campos.map(campo => campo.k)]);
const con = (id, cambio = {}) => ({ ...valoresEstudio(id), temas: ['t1'], ...cambio });

test('cada herramienta pide el tema, los materiales y lo propio, en ese orden', () => {
  assert.deepEqual(partes('EXPLANATION'), [['Tema', ['temas', 'venis']], ['Materiales', ['fuentes']], ['La explicación', ['como', 'nota']]]);
  assert.deepEqual(partes('NOTE'), [['Tema', ['temas']], ['Materiales', ['fuentes']], ['El apunte', ['extension', 'trae', 'nota']]]);
  assert.deepEqual(partes('OUTLINE'), [['Tema', ['temas']], ['Materiales', ['fuentes']], ['El esquema', ['tipo', 'nota']]]);
  assert.deepEqual(partes('IMAGE'), [['La imagen', ['nota', 'estilo']], ['Tema', ['temas']]], 'la imagen no lee materiales');
  assert.deepEqual(partes('QUIZ')[2], ['La práctica', ['cantidad', 'tipos', 'corr', 'dif', 'nota']]);
  assert.deepEqual(partes('EXERCISE')[2], ['Los ejercicios', ['cantidad', 'tipos', 'corr', 'dif', 'nota']]);
  assert.deepEqual(partes('MOCK_EXAM')[2], ['El simulacro', ['aviso', 'cantidad', 'tipos', 'dif', 'nota']], 'el simulacro se corrige al final');
  const [, [aviso]] = studyVentanas.MOCK_EXAM.partes[2];
  assert.match(aviso.texto, /No lleva nota y tu docente no ve tus respuestas\./);
});

test('lo elegido sale como el GENERATE de siempre: lo que el contrato guarda va en su campo y el resto, al final del pedido', () => {
  assert.deepEqual(pedidoEstudio('EXPLANATION', con('EXPLANATION', { como: 'STEPS' }), temas, ['s1']), {
    kind: 'EXPLANATION', topicIds: ['t1'], questionCount: 5, difficulty: 'MEDIUM', explanationStyle: 'STEPS', sourceIds: ['s1'],
    message: 'Ayudame a entender Ecuaciones y cerrá con una pregunta para ver si lo entendí.\nCómo tiene que quedar: ya vi el tema y me cuesta, con más pasos y despacio.' });
  assert.deepEqual(pedidoEstudio('IMAGE', con('IMAGE', { nota: ' Una balanza ', temas: ['t2'], estilo: 'pizarron' }), temas, ['s1']), {
    kind: 'IMAGE', topicIds: ['t2'], questionCount: 5, difficulty: 'MEDIUM', message: 'Una balanza\nCómo tiene que quedar: está dibujada con tiza en un pizarrón.' },
  'la imagen lleva a lo sumo un tema y nunca materiales');
  assert.deepEqual(pedidoEstudio('QUIZ', con('QUIZ', { temas: ['t1', 'ajeno'], cantidad: '10', dif: 'ADAPTIVE', tipos: ['SINGLE'], corr: 'END', nota: 'Foco en signos' }), temas), {
    kind: 'QUIZ', topicIds: ['t1'], questionCount: 10, difficulty: 'ADAPTIVE', questionTypes: ['SINGLE'], correctionMode: 'END', message: 'Foco en signos' }, 'una práctica no agrega nada al texto');
  assert.equal('correctionMode' in pedidoEstudio('MOCK_EXAM', con('MOCK_EXAM'), temas), false, 'el simulacro no manda corrección');
  assert.equal(pedidoEstudio('OUTLINE', con('OUTLINE', { tipo: 'TIMELINE' }), temas).diagramType, 'TIMELINE');
  assert.equal('diagramType' in pedidoEstudio('OUTLINE', con('OUTLINE'), temas), false, '«Que elija Foxy» no fuerza una forma');
});

test('«Volver a preparar» encuentra la ventana como quedó, con lo escrito, los temas y las opciones', () => {
  for (const [id, cambio] of [['EXPLANATION', { venis: 'hondo', como: 'ANALOGY', nota: 'Con plata' }], ['NOTE', { extension: '2', trae: ['glosario', 'preguntas'] }],
    ['IMAGE', { estilo: 'cuaderno', nota: 'Una balanza' }], ['OUTLINE', { tipo: 'TREE' }], ['QUIZ', { cantidad: '15', tipos: ['TRUE_FALSE'], corr: 'END', dif: 'HARD', nota: 'x' }]]) {
    const valores = con(id, cambio);
    assert.deepEqual(valoresDelPedido(id, pedidoEstudio(id, valores, temas)), valores, id);
  }
  const anterior = valoresDelPedido('NOTE', { message: 'Prepará un apunte sobre Áreas con las ideas principales de mis materiales y un ejemplo para repasar.', topicIds: ['t3'] });
  assert.deepEqual([anterior.nota, anterior.extension, anterior.trae], ['', '1', ['ejemplo', 'errores']], 'un pedido anterior a estas opciones usa las de siempre');
  assert.equal(valoresDelPedido('NOTE', pedidoEstudio('NOTE', con('NOTE', { trae: [] }), temas)).trae.length, 0, 'sacar todo también se recuerda');
});

test('la línea de lo elegido se lee de vuelta y no se confunde con lo que escribió el estudiante', () => {
  const pedido = studyRequest('Con plata.', { extension: ['2'], trae: ['preguntas', 'ejemplo'], ajeno: ['x'] });
  assert.equal(pedido, 'Con plata.\nCómo tiene que quedar: ocupa dos hojas, para estudiar a fondo; trae un ejemplo resuelto paso a paso; trae preguntas para comprobar si lo sé.');
  assert.equal(studyRequestBrief(pedido), 'Con plata.');
  assert.deepEqual(studyRequestDetails(pedido), { extension: ['2'], trae: ['ejemplo', 'preguntas'] });
  assert.equal(studyRequest('Sólo esto', {}), 'Sólo esto');
  assert.deepEqual(studyRequestDetails('Cómo tiene que quedar: como yo quiera.'), {}, 'una frase que no es de la lista no elige nada');
  assert.equal(studyRequestBrief('Primera\nSegunda'), 'Primera\nSegunda');
  assert.equal(studyRequestNote('QUIZ', 'Prepará preguntas sobre Áreas que me ayuden a distinguir las ideas que se suelen confundir.'), '');
  assert.equal(studyRequestNote('QUIZ', 'Prepará preguntas difíciles.'), 'Prepará preguntas difíciles.');
});

test('lo que falta se dice en su parte; practicar exige temas y nada se pide sin materiales, salvo la imagen', () => {
  const todo = { hayTemas: true, hayMateriales: true, elegidas: 1 }, textos = (id, valores, fuentes = todo) => faltasEstudio(id, valores, fuentes).map(falta => falta.texto);
  assert.deepEqual(textos('EXPLANATION', con('EXPLANATION')), []);
  assert.deepEqual(textos('QUIZ', con('QUIZ', { temas: [], tipos: [] }), { ...todo, elegidas: 0 }), ['Elegí al menos un tema.', 'Elegí al menos un material.', 'Elegí al menos un tipo de pregunta.']);
  assert.deepEqual(textos('NOTE', con('NOTE', { temas: [] }), { hayTemas: false, hayMateriales: false, elegidas: 0 }), ['Sumá un archivo para seguir.'], 'sin plan no hay tema para elegir');
  assert.deepEqual(textos('QUIZ', con('QUIZ', { temas: [] }), { ...todo, hayTemas: false }), ['Esta carpeta todavía no tiene temas para practicar.']);
  assert.deepEqual(textos('IMAGE', con('IMAGE', { temas: [] }), { ...todo, elegidas: 0 }), ['Contale a Foxy qué tiene que mostrar la imagen.'], 'el tema de la imagen es opcional');
});

test('empieza con lo último elegido y una cantidad fuera de la lista sigue disponible', () => {
  const quiz = valoresEstudio('QUIZ', { questionCount: 7, difficulty: 'HARD', questionTypes: ['TRUE_FALSE'], correctionMode: 'END' });
  assert.deepEqual([quiz.cantidad, quiz.dif, quiz.tipos, quiz.corr], ['7', 'HARD', ['TRUE_FALSE'], 'END']);
  const cantidad = camposDe('QUIZ', studyVentanas.QUIZ.partes[2][1], 7).find(campo => campo.k === 'cantidad');
  assert.ok(cantidad.ops.some(([valor]) => valor === '7'));
  assert.equal(valoresEstudio('MOCK_EXAM', { correctionMode: 'IMMEDIATE' }).corr, 'END');
  assert.equal(valoresEstudio('NOTE', { questionCount: 7 }).cantidad, undefined, 'lo de una práctica no pasa a un apunte');
  assert.deepEqual(partesEstudio('QUIZ', con('QUIZ'), ['Ecuaciones'], 2).map(parte => parte.resumen), ['Ecuaciones', '2 materiales', '5 preguntas']);
  assert.deepEqual(partesEstudio('QUIZ', con('QUIZ', { tipos: [] }), [], 0).map(parte => parte.resumen), ['Falta elegirlos', 'Falta elegirlos', 'Falta el tipo']);
});

test('los materiales siguen a los temas elegidos, se pueden sumar o sacar y nunca pasan el tope', () => {
  const { fuentesEstudio, fuentesElegidas, cambiosDelPedido, maximoFuentes } = loadTsModule(`${base}study-fuentes.ts`);
  const fuente = (id, extra = {}) => ({ id, version: 'v', title: `${id}.pdf`, available: true, readable: true, origin: 'OWN', ...extra });
  const fuentes = fuentesEstudio({ sources: [fuente('a'), fuente('b'), fuente('aula', { origin: 'CLASSROOM' }), fuente('foto', { readable: false }), fuente('vieja', { available: false })],
    folder: { materials: [{ id: 'a', topicIds: ['t1'] }, { id: 'b', topicIds: ['t2'] }] } }, [{ id: 'adj', name: 'guia.docx' }, { id: 'a', name: 'a.pdf' }]);
  assert.deepEqual(fuentes.map(item => [item.id, item.detalle]), [['adj', 'Word. Adjunto de esta conversación'], ['a', 'PDF. Lo subiste vos'], ['b', 'PDF. Lo subiste vos'],
    ['aula', 'PDF. De tu aula'], ['foto', 'Foxy no puede leer este archivo']], 'cada uno una sola vez y sin los que ya no están');
  assert.deepEqual(fuentesElegidas(fuentes, ['t1'], {}), ['adj', 'a', 'aula']);
  assert.deepEqual(fuentesElegidas(fuentes, ['t1'], { b: true, aula: false, foto: true }), ['adj', 'a', 'b'], 'lo que Foxy no lee no se manda');
  assert.deepEqual(fuentesElegidas(fuentes, ['t1'], cambiosDelPedido(fuentes, ['b', 'borrada'])), ['b'], 'volver a preparar usa los de aquella vez');
  assert.equal(fuentesElegidas(Array.from({ length: 30 }, (_, i) => ({ id: `f${i}`, titulo: 'x', detalle: '' })), [], {}).length, maximoFuentes);
});

test('los ajustes de un toque son el mismo pedido con un solo cambio', () => {
  const { ajustesEstudio } = loadTsModule(`${base}study-ajustes.ts`);
  const apunte = pedidoEstudio('NOTE', con('NOTE', { nota: 'Con plata' }), temas, ['s1']), ajustes = ajustesEstudio(apunte, temas);
  assert.deepEqual(ajustes.map(ajuste => ajuste.texto), ['Más completo', 'Sumá las palabras del tema', 'Sumá preguntas']);
  assert.deepEqual({ ...ajustes[0].pedido, message: '' }, { ...apunte, message: '' }, 'mismos temas y materiales');
  assert.deepEqual([valoresDelPedido('NOTE', ajustes[0].pedido).extension, valoresDelPedido('NOTE', ajustes[0].pedido).nota], ['2', 'Con plata']);
  assert.deepEqual(ajustesEstudio(pedidoEstudio('EXPLANATION', con('EXPLANATION'), temas), temas).map(ajuste => ajuste.texto), ['Paso a paso', 'Con una analogía', 'Con un caso más difícil']);
  assert.ok(!ajustesEstudio(pedidoEstudio('OUTLINE', con('OUTLINE'), temas), temas, 'PROCESS').some(ajuste => ajuste.pedido.diagramType === 'PROCESS'), 'no ofrece la forma que ya tiene');
  assert.deepEqual(ajustesEstudio(pedidoEstudio('QUIZ', con('QUIZ'), temas), temas), [], 'una práctica no se ajusta: se cambia el pedido');
});

const ports = { '../../../shared/use-chat-attachments': { useChatAttachments: () => ({ items: [] }) }, '../../../../../shared-ui/use-chat-follow': { useChatFollow: () => ({}) } };
const detalle = { folder: { id: 'folder', name: 'Matemática', status: 'ACTIVE', units: [{ id: 'u', title: 'Unidad 1', topics: temas }] },
  sources: [{ id: 's1', version: 'v1', title: 'apuntes.pdf', available: true, readable: true }], exams: [], memory: {}, practices: [], creations: [],
  imageGenerationAvailable: true, conversations: [{ id: 'chat', title: 'Repaso', turns: [] }] };
const rotulo = boton => [boton.props.children].flat().filter(parte => typeof parte === 'string').join('');

// El foco pasa a la parte que falta: en esta prueba sin navegador no hay a qué enfocar.
globalThis.requestAnimationFrame ??= () => 0;

/** Abre una herramienta desde el menú de la carpeta y deja lista su ventana para usarla. */
async function abrirVentana(herramienta, detail = detalle) {
  const { StudyWorkspace } = componentWithPorts('apps/web/src/features/study/ui/study-workspace.tsx', ports), calls = [];
  const view = hookView(StudyWorkspace, { detail, selectedConversationId: 'chat', catalog: { classrooms: [] }, onReload: async () => {}, run: async (...args) => { calls.push(args); return {}; } });
  await view.flush();
  descendants(view.tree, node => node.type?.name === 'FoxyMenu')[0].props.onHerramienta(herramienta);
  await view.flush();
  const abierta = () => descendants(view.tree, node => node.type?.name === 'StudyVentana')[0], { type, props } = abierta();
  const ventana = hookView(type, props);
  await ventana.flush();
  const uno = predicado => { const [nodo] = descendants(ventana.tree, predicado); assert.ok(nodo); return nodo; };
  return { view, ventana, calls, abierta, uno, capa: () => uno(nodo => nodo.type?.name === 'FoxyCapa').props,
    boton: texto => uno(nodo => nodo.type?.name === 'Boton' && rotulo(nodo) === texto), async tocar(nodo) { await nodo.props.onClick(); await ventana.flush(); await view.flush(); } };
}

test('la ventana lleva a lo que falta, guarda lo elegido y, completa, envía el pedido y se cierra', async () => {
  const v = await abrirVentana('EXPLANATION');
  try {
    assert.equal(v.capa().sub, 'En Matemática');
    assert.deepEqual(v.capa().partes.map(parte => parte.resumen), ['Falta elegirlo', '1 material', 'Con un ejemplo'], 'con toda la carpeta, la explicación empieza sin tema');
    await v.tocar(v.boton('Pedir la explicación'));
    assert.equal(v.calls.length, 0);
    assert.equal(v.uno(nodo => nodo.type?.name === 'CampoCaja' && nodo.props.k === 'temas').props.falta, 'Elegí al menos un tema.');
    v.uno(nodo => nodo.type?.name === 'TemasVentana').props.onCambio(['t2']); await v.ventana.flush();
    assert.deepEqual(v.capa().partes.map(parte => parte.resumen), ['Fracciones', '1 material', 'Con un ejemplo']);
    v.capa().onParte(2); await v.ventana.flush();
    v.uno(nodo => nodo.type?.name === 'CampoFoxyControl' && nodo.props.campo.k === 'como').props.onCambio({ como: 'STEPS' }); await v.ventana.flush();
    await v.tocar(v.boton('Pedir la explicación'));
    assert.equal(v.calls[0][0], 'GENERATE');
    assert.deepEqual(v.calls[0][1], { kind: 'EXPLANATION', topicIds: ['t2'], questionCount: 5, difficulty: 'MEDIUM', explanationStyle: 'STEPS', sourceIds: ['s1'], conversationId: 'chat',
      message: 'Ayudame a entender Fracciones y cerrá con una pregunta para ver si lo entendí.\nCómo tiene que quedar: ya vi el tema y me cuesta, con más pasos y despacio.' });
    assert.equal(v.abierta(), undefined, 'la ventana se cierra al enviar');
  } finally { v.ventana.close(); v.view.close(); }
});

test('sin materiales la ventana no envía y lleva a sumar un archivo; la imagen no los necesita', async () => {
  const sinMateriales = { ...detalle, sources: [] }, v = await abrirVentana('QUIZ', sinMateriales);
  try {
    assert.equal(v.capa().partes[0].resumen, '3 temas', 'practicar empieza con toda la carpeta');
    await v.tocar(v.boton('Preparar la práctica'));
    assert.equal(v.calls.length, 0);
    assert.equal(v.uno(nodo => nodo.type?.name === 'FuentesVentanaEstudio').props.falta, 'Sumá un archivo para seguir.');
  } finally { v.ventana.close(); v.view.close(); }
  const imagen = await abrirVentana('IMAGE', sinMateriales);
  try {
    imagen.uno(nodo => nodo.type?.name === 'CampoFoxyControl' && nodo.props.campo.k === 'nota').props.onCambio({ nota: 'Una balanza' }); await imagen.ventana.flush();
    await imagen.tocar(imagen.boton('Crear la imagen'));
    assert.deepEqual(imagen.calls[0][1], { kind: 'IMAGE', message: 'Una balanza\nCómo tiene que quedar: es un dibujo a color, como de libro escolar.', topicIds: [], questionCount: 5, difficulty: 'MEDIUM', conversationId: 'chat' });
  } finally { imagen.ventana.close(); imagen.view.close(); }
});

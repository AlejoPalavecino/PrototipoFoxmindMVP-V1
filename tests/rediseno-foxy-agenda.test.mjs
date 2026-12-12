import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Corte 9, TASK-007, parte 9f.2 (FX-8): el plan de clase se suma a la agenda con el alta actual de Agenda,
// pidiendo la fecha y la hora; la duración sale del plan.

const ID = '22222222-2222-4222-8222-222222222222';
// Agenda se carga una vez, para que el error que lanza la prueba sea de la misma clase que reconoce el adaptador.
const agenda = loadTsModule('apps/web/src/features/agenda/index.ts'), { AgendaClientError } = agenda;
const { planEvento, sumarPlanAgenda } = loadTsModule('apps/web/src/application/workflows/foxy-workspace/foxy-plan-agenda.ts',
  { stubs: { '../../../features/agenda/index.ts': agenda } });

test('el evento es una clase con el título del plan, la fecha y hora elegidas y la duración del plan', () => {
  const evento = planEvento({ titulo: '  Plan de luz  ', minutos: 80 }, { fecha: '2026-12-14', hora: '08:00' }, 'America/Argentina/Buenos_Aires');
  assert.equal(evento.ok, true);
  assert.deepEqual({ ...evento.payload, schedule: { ...evento.payload.schedule } }, {
    // Sin color propio: desde el corte 12 (AG-5) la agenda lo toma del tipo Clase.
    title: 'Plan de luz', description: 'Plan de clase preparado con Foxy AI.', category: 'CLASS', repeat: { kind: 'NONE' },
    schedule: { kind: 'TIMED', timeZone: 'America/Argentina/Buenos_Aires', startLocal: '2026-12-14T08:00', endLocal: '2026-12-14T09:20' },
  });
  // Una clase que pasa la medianoche termina al día siguiente, como en el editor de Agenda.
  assert.equal(planEvento({ titulo: 'Tarde', minutos: 60 }, { fecha: '2026-12-14', hora: '23:30' }, 'UTC').payload.schedule.endLocal, '2026-12-15T00:30');
  const titulo = planEvento({ titulo: 'x'.repeat(200), minutos: 40 }, { fecha: '2026-12-14', hora: '08:00' }, 'UTC');
  assert.equal(titulo.payload.title.length, 160);
  const mala = planEvento({ titulo: 'Plan', minutos: 40 }, { fecha: '2026-02-30', hora: '08:00' }, 'UTC');
  assert.equal(mala.ok, false);
  assert.equal(mala.issues[0].message, 'Elegí una fecha de inicio válida.');
  for (const cita of [{ fecha: '', hora: '08:00' }, { fecha: '2026-12-14', hora: '' }])
    assert.deepEqual(planEvento({ titulo: 'Plan', minutos: 40 }, cita, 'UTC').issues.map(issue => issue.message), ['Elegí una fecha y una hora de inicio válidas.']);
});

test('sumar crea el evento con el id del diálogo y devuelve el acceso a Agenda; un error se explica', async () => {
  const puestos = [];
  const sumar = sumarPlanAgenda({ put: async (id, payload) => (puestos.push([id, payload.title]), { id, ...payload }) }, 'UTC');
  assert.deepEqual(await sumar({ titulo: 'Plan de luz', minutos: 60 }, { fecha: '2026-12-14', hora: '08:00', id: ID }),
    { ok: true, fecha: '2026-12-14', href: `/agenda?event=${ID}&date=2026-12-14` });
  assert.deepEqual(puestos, [[ID, 'Plan de luz']]);
  const conflicto = sumarPlanAgenda({ put: async () => { throw new AgendaClientError('CONFLICT', 409); } }, 'UTC');
  assert.deepEqual(await conflicto({ titulo: 'Plan', minutos: 60 }, { fecha: '2026-12-14', hora: '08:00', id: ID }),
    { ok: false, error: 'Este evento cambió en otra pestaña. Recargá la versión guardada antes de volver a guardar.' });
  const caida = sumarPlanAgenda({ put: async () => { throw new Error('red'); } }, 'UTC');
  assert.deepEqual(await caida({ titulo: 'Plan', minutos: 60 }, { fecha: '2026-12-14', hora: '08:00', id: ID }),
    { ok: false, error: 'No pudimos sumar la clase a tu agenda. Volvé a intentar.' });
  const invalida = sumarPlanAgenda({ put: async () => assert.fail('no debe llamar') }, 'UTC');
  assert.equal((await invalida({ titulo: 'Plan', minutos: 60 }, { fecha: '', hora: '08:00', id: ID })).ok, false);
});

test('el diálogo pide fecha y hora, reintenta con el mismo evento y ofrece ir a Agenda', async () => {
  const { SumarAgenda } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-agenda.tsx');
  const pedidos = [], idas = [];
  let respuesta = { ok: false, error: 'No pudimos confirmar la respuesta del servidor. Conservamos tus cambios.' };
  const view = hookView(SumarAgenda, { titulo: 'Plan de luz', minutos: 80, onIr: href => idas.push(href),
    onSumar: async cita => (pedidos.push(cita), respuesta) });
  try {
    await view.flush();
    const boton = descendants(view.tree, n => n.type?.name === 'Boton')[0];
    assert.match(renderToStaticMarkup(boton), /Sumar a la agenda/);
    boton.props.onClick(); await view.flush();
    const dialogo = () => descendants(view.tree, n => n.type?.name === 'Dialogo')[0];
    assert.equal(dialogo().props.titulo, 'Sumar a la agenda');
    assert.equal(dialogo().props.sub, 'Plan de luz · 80 minutos');
    const campos = () => descendants(dialogo(), n => n.type?.name === 'Campo');
    assert.deepEqual(campos().map(campo => [campo.props.label, campo.props.type]), [['Fecha', 'date'], ['Hora de inicio', 'time']]);
    assert.match(campos()[1].props.ayuda, /dura 80 minutos/);
    campos()[0].props.onChange({ target: { value: '2026-12-14' } });
    campos()[1].props.onChange({ target: { value: '10:30' } }); await view.flush();
    const confirmar = () => descendants(dialogo().props.pie, n => n.type?.name === 'Boton')[1];
    confirmar().props.onClick(); await view.flush();
    assert.match(renderToStaticMarkup(dialogo()), /role="alert">No pudimos confirmar la respuesta del servidor/);
    respuesta = { ok: true, fecha: '2026-12-14', href: `/agenda?event=${ID}&date=2026-12-14` };
    confirmar().props.onClick(); await view.flush();
    assert.equal(pedidos.length, 2);
    assert.deepEqual(pedidos.map(({ fecha, hora }) => [fecha, hora]), [['2026-12-14', '10:30'], ['2026-12-14', '10:30']]);
    assert.equal(pedidos[0].id, pedidos[1].id);
    assert.equal(dialogo(), undefined);
    const html = renderToStaticMarkup(view.tree);
    assert.match(html, /role="status">Sumamos la clase a tu agenda: lunes, 14 de diciembre, 10:30\./);
    descendants(view.tree, n => n.type?.name === 'Boton').find(n => /Ver agenda/.test(renderToStaticMarkup(n))).props.onClick();
    assert.deepEqual(idas, [`/agenda?event=${ID}&date=2026-12-14`]);
    // Abrir otra vez el diálogo es otro evento.
    descendants(view.tree, n => n.type?.name === 'Boton')[0].props.onClick(); await view.flush();
    confirmar().props.onClick(); await view.flush();
    assert.notEqual(pedidos[2].id, pedidos[0].id);
  } finally { view.close(); }
});

test('la tarjeta ofrece «Sumar a la agenda» sólo en el plan de clase, con la duración del pedido', async () => {
  const { ResultadoFoxy } = loadTsModule('apps/web/src/features/foxy/conversations/foxy-resultado.tsx');
  const answer = { title: 'Plan', markdown: '## Inicio', references: [], warnings: [], missingInformation: [] };
  const turno = (purpose, message) => ({ id: 't', sequence: 1, state: 'READY', purpose, message, answer, createdAt: '2026-12-10T10:00:00.000Z' });
  const props = { answer, titulo: 'Plan de luz', onAbrir() {}, onAgenda: async () => ({ ok: true, fecha: '', href: '' }) };
  const sumarDe = async extra => {
    const view = hookView(ResultadoFoxy, { ...props, ...extra });
    try {
      await view.flush();
      const tarjeta = descendants(view.tree, n => n.type?.name === 'TarjetaResultado')[0];
      return descendants(tarjeta.props.pie, n => n.type?.name === 'SumarAgenda');
    } finally { view.close(); }
  };
  const plan = turno('LESSON_PLAN', 'Plan de clase: 80 minutos; trabajo en grupos; incluye actividades para el grupo.\nTemas: Luz.');
  const [sumar] = await sumarDe({ turn: plan });
  assert.deepEqual([sumar.props.titulo, sumar.props.minutos], ['Plan de luz', 80]);
  assert.equal((await sumarDe({ turn: turno('LESSON_PLAN', 'Planificá la clase de luz.') }))[0].props.minutos, 60);
  assert.equal((await sumarDe({ turn: turno('RUBRIC', 'Rúbrica') })).length, 0);
  assert.equal((await sumarDe({ turn: plan, onAgenda: undefined })).length, 0);
});

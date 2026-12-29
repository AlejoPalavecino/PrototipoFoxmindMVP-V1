import test from 'node:test';
import assert from 'node:assert/strict';
import { enviarActividad, filasEnvio } from '../apps/web/src/application/workflows/foxy-workspace/llevar/llevar-envio.ts';

// «Llevar al aula» como actividad: por aula se crea el borrador, se elige cómo se corrige, se fecha y se publica. No es atómico:
// lo que falla queda dicho en su aula y el reintento sigue desde ahí.
const aula = (id, extra = {}) => ({ id, nombre: `Aula ${id}`, revision: '4', unitId: 'u', topicIds: ['t'], fecha: '2026-12-30', ...extra });
const opciones = { contenido: { title: 'Luz', objective: 'Ver.', instructions: 'Leé.', teacherComment: '', evaluationRubric: [] }, modo: 'GRADE', publicar: true, recurso: { id: 'r', revision: '2' } };
const uuid = () => { let n = 0; return () => `pedido-${++n}`; };
function servidor(fallas = {}) {
  const calls = [], falla = clave => { if (fallas[clave]?.length) throw Object.assign(new Error('x'), { code: fallas[clave].shift() }); };
  const paso = nombre => async (id, revision, ...resto) => { calls.push([nombre, id, revision, ...resto.slice(0, -1)]); falla(`${nombre}:${id}`); return { revision: String(Number(revision) + 1) }; };
  return { calls, puertos: {
    crear: async (recurso, input) => { calls.push(['crear', input.classroomId, input.requestId, input.classroomRevision]); falla(`crear:${input.classroomId}`);
      return { activityId: `act-${input.classroomId}`, classroomId: input.classroomId, revision: '5' }; },
    estado: async id => { calls.push(['estado', id]); return { revision: '9', publicada: !!fallas.publicada }; },
    corregir: paso('corregir'), fechar: paso('fechar'), publicar: paso('publicar'),
    resolverFecha: async (id, local) => { calls.push(['resolver', id, local]); return fallas.resolucion ?? { reason: null, choices: [{ offsetMinutes: -180 }] }; },
  } };
}
const enviar = (filas, s, cambios = {}, uid = uuid()) => enviarActividad(filas, { ...opciones, ...cambios }, s.puertos, new AbortController().signal, () => {}, uid);

test('cada aula recibe borrador, forma de corregir, fecha y publicación, en ese orden y con la revisión que devolvió el paso anterior', async () => {
  const s = servidor(), filas = await enviar(filasEnvio([aula('a'), aula('b', { fecha: '' })], uuid()), s);
  assert.deepEqual(filas.map(fila => [fila.estado, fila.activityId]), [['LISTA', 'act-a'], ['LISTA', 'act-b']]);
  assert.deepEqual(s.calls, [['crear', 'a', 'pedido-1', '4'], ['corregir', 'a', '5', 'act-a', 'GRADE'], ['resolver', 'a', '2026-12-30T23:59'], ['fechar', 'a', '6', 'act-a', { local: '2026-12-30T23:59' }],
    ['publicar', 'a', '7', 'act-a'], ['crear', 'b', 'pedido-2', '4'], ['corregir', 'b', '5', 'act-b', 'GRADE'], ['publicar', 'b', '6', 'act-b']]);
});

test('guardar como borrador no publica, y un quiz no cambia cómo se corrige', async () => {
  const s = servidor(); await enviar(filasEnvio([aula('a')], uuid()), s, { publicar: false, modo: null });
  assert.deepEqual(s.calls.map(([paso]) => paso), ['crear', 'resolver', 'fechar']);
});

test('si falla después de crear, esa aula queda como borrador; el reintento la termina sin crearla otra vez ni tocar las listas', async () => {
  const s = servidor({ 'publicar:a': ['SERVICE_UNAVAILABLE'] });
  const primera = await enviar(filasEnvio([aula('a'), aula('b')], uuid()), s);
  assert.deepEqual(primera.map(fila => fila.estado), ['BORRADOR', 'LISTA']);
  assert.match(primera[0].error, /Quedó como borrador/);
  s.calls.length = 0;
  assert.deepEqual((await enviar(primera, s)).map(fila => fila.estado), ['LISTA', 'LISTA']);
  assert.deepEqual(s.calls.map(([paso, id]) => [paso, id]), [['estado', 'a'], ['corregir', 'a'], ['resolver', 'a'], ['fechar', 'a'], ['publicar', 'a']]);
  const yaEstaba = servidor({ publicada: true });
  assert.deepEqual((await enviar(primera, yaEstaba)).map(fila => fila.estado), ['LISTA', 'LISTA']);
  assert.deepEqual(yaEstaba.calls, [['estado', 'a']], 'si ya se publicó, no repite nada');
});

test('sin respuesta se repite el mismo pedido; con un conflicto se usa uno nuevo', async () => {
  const s = servidor({ 'crear:a': ['NETWORK'], 'crear:b': ['CONFLICT'] }), uid = uuid();
  const primera = await enviar(filasEnvio([aula('a'), aula('b')], uid), s, {}, uid);
  assert.deepEqual(primera.map(fila => [fila.estado, fila.activityId, fila.requestId]), [['FALLO', null, 'pedido-1'], ['FALLO', null, 'pedido-3']]);
  assert.deepEqual((await enviar(primera, s)).map(fila => fila.estado), ['LISTA', 'LISTA']);
  assert.deepEqual(s.calls.filter(([paso, id]) => paso === 'crear' && id === 'a').map(call => call[2]), ['pedido-1', 'pedido-1']);
});

test('una hora repetida por el cambio horario usa la última; al cerrar la ventana se corta', async () => {
  const s = servidor({ resolucion: { reason: 'AMBIGUOUS', choices: [{ offsetMinutes: -120 }, { offsetMinutes: -180 }] } });
  await enviar(filasEnvio([aula('a')], uuid()), s);
  assert.deepEqual(s.calls.find(([paso]) => paso === 'fechar')[4], { local: '2026-12-30T23:59', offsetMinutes: -180 });
  const corte = new AbortController(), t = servidor();
  t.puertos.corregir = async () => { corte.abort(); throw new Error('cortado'); };
  await assert.rejects(enviarActividad(filasEnvio([aula('a'), aula('b')], uuid()), opciones, t.puertos, corte.signal, () => {}));
  assert.equal(t.calls.some(([, id]) => id === 'b'), false);
});

// Hallazgo H8 de la auditoría del frontend: la tarjeta de Inicio y Agenda y el campo de plazo se definen una sola vez.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
const { CampoPlazo, OcurrenciaPlazo } = loadTsModule('apps/shared-ui/rediseno/campo-plazo.tsx');
const grep = (...args) => {
  const r = spawnSync('git', ['grep', ...args], { encoding: 'utf8' });
  assert.ok(r.status === 0 || r.status === 1, r.stderr);
  return r.stdout.split('\n').filter(Boolean);
};
const hijos = nodo => [nodo.props.children].flat(Infinity).filter(elemento => elemento && typeof elemento === 'object');

test('la tarjeta con título tiene su regla base en un solo lugar y las dos hojas sólo suman el margen del título', () => {
  const comun = readFileSync('apps/shared-ui/rediseno/componentes.css', 'utf8');
  assert.match(comun, /\.fmr \.fmr-tarjeta \{[^}]*padding: 22px 24px/u);
  assert.deepEqual(grep('-nE', '\\.fmr-(ag|inicio)-tarjeta \\{', '--', 'apps/*.css'), []);
  assert.deepEqual(grep('-nE', 'className="fmr-(ag|inicio)-tarjeta', '--', 'apps/*.tsx'), [], 'sumá fmr-tarjeta delante');
  assert.ok(grep('-lE', 'className="fmr-tarjeta fmr-ag-tarjeta', '--', 'apps/*.tsx').length >= 2);
  assert.ok(grep('-lE', 'className="fmr-tarjeta fmr-inicio-tarjeta', '--', 'apps/*.tsx').length >= 6);
});

test('el campo de fecha y hora de un plazo sólo se arma con CampoPlazo', () => {
  assert.deepEqual(grep('-n', 'datetime-local', '--', 'apps/*.tsx', ':!apps/shared-ui/rediseno/campo-plazo.tsx'), []);
});

test('CampoPlazo entrega el valor escrito y conserva el texto, la etiqueta accesible y las clases de cada pantalla', () => {
  const recibidos = [];
  const etiqueta = CampoPlazo({ claseCampo: 'fmr-campo', claseEntrada: 'fmr-entrada', titulo: 'Horario', etiqueta: 'Cierra el', aria: 'Fecha y hora del aula', valor: '2031-01-01T18:00', onCambio: valor => recibidos.push(valor) });
  assert.equal(etiqueta.type, 'label');
  assert.equal(etiqueta.props.className, 'fmr-campo');
  assert.equal(etiqueta.props.title, 'Horario');
  const [, entrada] = [].concat(etiqueta.props.children);
  assert.equal(entrada.props['aria-label'], 'Fecha y hora del aula');
  assert.equal(entrada.props.type, 'datetime-local');
  assert.equal(entrada.props.step, 60);
  assert.equal(entrada.props.value, '2031-01-01T18:00');
  assert.equal(entrada.props.className, 'fmr-entrada');
  entrada.props.onChange({ target: { value: '2031-01-02T09:30' } });
  assert.deepEqual(recibidos, ['2031-01-02T09:30']);
});

test('OcurrenciaPlazo aparece sólo con la hora repetida, numera si se pide y devuelve la elegida', async () => {
  const choices = [{ instant: 'i1', offsetMinutes: -180, offset: '-03:00' }, { instant: 'i2', offsetMinutes: -240, offset: '-04:00' }];
  const elegidas = [], base = { etiqueta: 'Ocurrencia', aria: 'Ocurrencia', elegida: -180, claseCampo: 'c', onElegir: minutos => elegidas.push(minutos) };
  const ver = async props => { const view = hookView(OcurrenciaPlazo, { ...base, ...props }); await view.flush(); view.close(); return view.tree; };
  assert.equal(await ver({ resolucion: null }), null);
  assert.equal(await ver({ resolucion: { zone: 'z', local: 'l', reason: 'NONEXISTENT', choices: [] } }), null);
  const campo = await ver({ numerar: true, resolucion: { zone: 'z', local: 'l', reason: 'AMBIGUOUS', choices } });
  assert.equal(campo.props['aria-label'], 'Ocurrencia');
  const opciones = descendants(campo, node => node.type?.name === 'Marca');
  assert.deepEqual(opciones.map(node => node.props.checked), [true, false]);
  assert.equal(opciones[0].props.children.join(''), '1 · -03:00 · i1');
  opciones[1].props.onChange();
  assert.deepEqual(elegidas, [-240]);
});

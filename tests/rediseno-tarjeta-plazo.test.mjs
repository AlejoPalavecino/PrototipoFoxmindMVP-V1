// Hallazgo H8 de la auditoría del frontend: la tarjeta de Inicio y Agenda y el campo de plazo se definen una sola vez.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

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

test('OcurrenciaPlazo aparece sólo con la hora repetida, numera si se pide y devuelve la elegida o null', () => {
  const choices = [{ instant: 'i1', offsetMinutes: -180, offset: '-03:00' }, { instant: 'i2', offsetMinutes: -240, offset: '-04:00' }];
  const base = { etiqueta: 'Ocurrencia', aria: 'Ocurrencia', elegida: null, claseCampo: 'c', onElegir() {} };
  assert.equal(OcurrenciaPlazo({ ...base, resolucion: null }), null);
  assert.equal(OcurrenciaPlazo({ ...base, resolucion: { zone: 'z', local: 'l', reason: 'NONEXISTENT', choices: [] } }), null);
  const elegidas = [];
  const campo = OcurrenciaPlazo({ ...base, numerar: true, onElegir: minutos => elegidas.push(minutos), resolucion: { zone: 'z', local: 'l', reason: 'AMBIGUOUS', choices } });
  const [, selector] = [].concat(campo.props.children);
  const opciones = [selector.props.children].flat(Infinity).filter(Boolean);
  assert.equal(opciones.length, 3);
  assert.equal(opciones[1].props.children.join(''), '1 · -03:00 · i1');
  selector.props.onChange({ target: { value: '-240' } });
  selector.props.onChange({ target: { value: '' } });
  assert.deepEqual(elegidas, [-240, null]);
  assert.equal(hijos(opciones[2]).length, 0);
});

// Hallazgo H8 de la auditoría del frontend: los selectores de un botón entre varios (aria-pressed) salen de Segmentado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const { Segmentado } = loadTsModule('apps/shared-ui/rediseno/segmentado.tsx');
const hijos = nodo => [nodo.props.children].flat(Infinity).filter(Boolean);

// Estos usan aria-pressed para otra cosa: días de un calendario, una fijación, el selector de un intento, un interruptor o
// listas de tarjetas (aulas y secciones del selector de contexto).
const permitidos = new Set([
  'apps/web/src/features/agenda/calendar/Calendario.tsx',
  'apps/web/src/features/agenda/event-editor/CamposEvento.tsx',
  'apps/web/src/features/communication/muro/PublicacionMuro.tsx',
  'apps/web/src/features/study/practice/presentation/study-practice-feedback.tsx',
  'apps/web/src/features/study/workspace/study-rail.tsx',
  'apps/web/src/features/foxy/context/foxy-context-picker.tsx',
  'apps/web/src/features/study/ui/study-context.tsx',
  'apps/web/src/features/notifications/inbox/Notifications.tsx',
  'apps/web/src/screens/notifications-screen.tsx',
  'apps/web/src/application/workflows/foxy-workspace/FoxyResourceWorkspace.tsx',
  'apps/web/src/application/workflows/foxy-workspace/llevar/LlevarAulas.tsx',
]);

test('ningún selector de uno entre varios se arma a mano fuera de Segmentado', () => {
  const r = spawnSync('git', ['grep', '-lE', 'aria-pressed', '--', 'apps/web/src/*.tsx'], { encoding: 'utf8' });
  assert.ok(r.status === 0 || r.status === 1, r.stderr);
  const sobran = r.stdout.split('\n').filter(Boolean).filter(ruta => !permitidos.has(ruta));
  assert.deepEqual(sobran, [], 'usá <Segmentado> de shared-ui/rediseno (o justificá el nuevo uso en la lista de este test)');
});

test('Segmentado es un grupo con un botón presionado y elige al tocar', () => {
  const elegidos = [];
  const arbol = Segmentado({ etiqueta: 'Vista', clase: 'x', valor: 'b', onElegir: valor => elegidos.push(valor),
    opciones: [{ valor: 'a', contenido: 'A' }, { valor: 'b', contenido: 'B', atributos: { 'data-k': 'b' } }, { valor: 'c', contenido: 'C', disabled: true }] });
  assert.equal(arbol.type, 'div');
  assert.equal(arbol.props.role, 'group');
  assert.equal(arbol.props['aria-label'], 'Vista');
  const botones = hijos(arbol);
  assert.deepEqual(botones.map(boton => boton.props['aria-pressed']), [false, true, false]);
  assert.ok(botones.every(boton => boton.props.type === 'button'));
  assert.deepEqual(botones.map(boton => boton.props.disabled), [false, false, true]);
  assert.equal(botones[1].props['data-k'], 'b');
  botones[0].props.onClick();
  assert.deepEqual(elegidos, ['a']);
});

test('Segmentado como nav conserva la etiqueta y deshabilita todo con disabled', () => {
  const arbol = Segmentado({ etiqueta: 'Preguntas', como: 'nav', disabled: true, valor: 0, onElegir() {}, opciones: [{ valor: 0, contenido: 'P1' }] });
  assert.equal(arbol.type, 'nav');
  assert.equal(arbol.props.role, undefined);
  assert.equal(arbol.props['aria-label'], 'Preguntas');
  assert.equal(hijos(arbol)[0].props.disabled, true);
});

// Hallazgo H10 de la auditoría del frontend: los botones se arman con `Boton` o `claseBoton`, no con la cadena de clases a mano.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

// Se dividen en otro pull request abierto y migran cuando éste entre.
const enOtroPr = /FoxyResourceWorkspace|FoxyLibraryPreparation|FoxyResourceFooter/u;
const git = (...args) => { const out = spawnSync('git', args, { encoding: 'utf8' }); assert.ok(out.status === 0 || out.status === 1, out.stderr); return out.stdout.split('\n').filter(Boolean); };

test('ninguna pantalla escribe las clases del botón a mano', () => {
  const sueltas = git('grep', '-nP', '(?<![\\w-])fmr-btn(?![\\w-])|fmr-btn-(primario|plano|ch|gr|ancho)', '--', 'apps/*.tsx', 'apps/*.ts', ':!apps/shared-ui/rediseno/formulario.tsx')
    .filter(linea => !enOtroPr.test(linea));
  assert.deepEqual(sueltas, [], 'usá Boton o claseBoton({ variante, tamano, ancho })');
});

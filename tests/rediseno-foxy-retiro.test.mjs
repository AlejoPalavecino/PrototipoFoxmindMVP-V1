import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Corte 9, TASK-008, parte 9g (REQ-006): con Foxy en el chat común se retiran la ventana anterior, la tarjeta compacta,
// la bandeja «Creaciones» de Foxy y los estilos que quedaron sin uso. La bandeja sigue en Mi estudio hasta el corte 11.

const files = dir => readdirSync(dir).flatMap(name => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? files(path) : [path];
});
const foxyCode = files('apps/web/src/features/foxy').filter(path => /\.(tsx?|mjs)$/.test(path) && !path.endsWith('.test.mjs'));
const read = path => readFileSync(path, 'utf8');

test('la ventana anterior, su modo en línea y el selector de herramientas ya no existen', () => {
  assert.equal(existsSync('apps/web/src/features/foxy/tools/foxy-tool-dialog.tsx'), false);
  assert.equal(existsSync('apps/shared-ui/FoxyToolPicker.tsx'), false);
  for (const path of [...foxyCode, ...files('apps/shared-ui').filter(path => /\.tsx?$/.test(path))]) {
    assert.doesNotMatch(read(path), /FoxyToolDialog|FoxyToolPicker|roomForInlineTool|parity-foxy-inlineTool/, path);
  }
});

test('el armazón anterior del chat, su bandeja y su hoja se retiraron; nadie los importa', () => {
  for (const path of ['apps/shared-ui/FoxyChatLayout.tsx', 'apps/shared-ui/foxy-chat-layout.module.css', 'apps/shared-ui/rediseno/heredado-foxy.css',
    'apps/web/src/features/foxy/conversations/foxy-wait.tsx']) assert.equal(existsSync(path), false, path);
  const codigo = [...files('apps/shared-ui'), ...files('apps/web/src')].filter(path => /\.(tsx?|css)$/.test(path));
  for (const path of codigo) assert.doesNotMatch(read(path), /FoxyChatLayout|foxy-chat-layout|heredado-foxy|fmr-h-ai-|parity-(foxy|ai)-|<FoxyDialog/, path);
  // Desde 11g, Mi estudio tampoco tiene bandeja: sus creaciones viven en el Historial del chat común.
  assert.doesNotMatch(read('apps/web/src/features/study/ui/study-workspace.tsx'), /creations=/);
});

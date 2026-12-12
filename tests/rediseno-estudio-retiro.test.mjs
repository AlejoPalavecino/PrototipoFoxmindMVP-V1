// Corte 11, parte 11n (TASK-014): retiro de lo anterior de Mi estudio. El dock de herramientas, el redactor y la
// conversación anteriores, los paneles de herramientas, creaciones e historial, la bienvenida anterior y el riel plegado
// ya no se usaban desde 11g–11m; se retiran con sus estilos. Se conservan StudyRail (el panel de temas) y las opciones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// fileURLToPath y no `.pathname`: en Windows, `.pathname` deja `/C:/…` y `join` lo convierte en `C:\C:\…`.
const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');
const study = 'apps/web/src/features/study/';
const retirados = [
  'tools/study-tool-dock.tsx', 'tools/study-tools-panel.tsx',
  'conversations/presentation/study-conversation.tsx', 'conversations/presentation/study-chat-composer.tsx',
  'conversations/presentation/study-history-panel.tsx', 'conversations/presentation/study-chat-welcome.tsx',
  'creations/presentation/study-creations-panel.tsx',
];
const archivos = dir => readdirSync(join(root, dir)).flatMap(name => {
  const path = join(dir, name);
  return statSync(join(root, path)).isDirectory() ? archivos(path) : [path];
});

test('the retired files are gone and nothing in the app imports them', () => {
  for (const file of retirados) assert.equal(existsSync(join(root, study, file)), false, file);
  const nombres = retirados.map(file => file.split('/').at(-1).replace('.tsx', ''));
  for (const file of archivos('apps').filter(path => /\.(tsx?|mjs)$/.test(path))) {
    const code = read(file);
    for (const nombre of nombres) assert.doesNotMatch(code, new RegExp(`/${nombre}['.]`), `${file} importa ${nombre}`);
    assert.doesNotMatch(code, /\bStudyRailMini\b|\bStudyToolDock\b|\bStudyChatComposer\b|\bStudyChatWelcome\b/, file);
  }
});

test('what stays: the topics rail, the folder options and the D2 suggestion type now live with the new pieces', () => {
  assert.match(read(study + 'workspace/study-rail.tsx'), /export function StudyRail\(/);
  assert.match(read(study + 'ui/study-workspace.tsx'), /import \{ StudyFolderOptions \} from '\.\.\/workspace\/study-folder-options';/);
  assert.match(read(study + 'workspace/study-carpeta.tsx'), /export type StudyWelcomeSuggestion = /);
});

test('the stylesheets no longer carry the retired classes', () => {
  const retiradas = ['study-tool-dock', 'study-tool-segments', 'study-tool-fields', 'study-composer-dock', 'study-composer-topic', 'study-rail-mini',
    'study-welcome', 'study-welcome-intents', 'study-welcome-suggestion', 'study-exact-tools-panel', 'study-exact-creation-item', 'parity-ai-composer',
    'parity-ai-conversation', 'parity-ai-messages', 'parity-chat-key-hint'];
  // parity-ai-fidelity.css se retiró con el tema anterior (terminación, TASK-004): si ya no está, no hay nada que revisar.
  const hojas = [...archivos(study + 'styles'), 'apps/web/src/application/shell/styles/parity-ai-fidelity.css'].filter(path => path.endsWith('.css') && existsSync(join(root, path)));
  for (const hoja of hojas) {
    const css = read(hoja);
    for (const clase of retiradas) assert.doesNotMatch(css, new RegExp(`\\.${clase}(?![\\w-])`), `${hoja}: .${clase}`);
  }
});

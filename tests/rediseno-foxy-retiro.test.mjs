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

test('Foxy ya no usa la tarjeta compacta ni la bandeja «Creaciones»: sólo toma el diálogo y la firma del archivo compartido', () => {
  for (const path of foxyCode) {
    const source = read(path);
    assert.doesNotMatch(source, /parity-foxy-creation(Card|Open|Reply)/, path);
    for (const match of source.matchAll(/import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*'[^']*shared-ui\/FoxyChatLayout'/g)) {
      const names = match[1].split(',').map(name => name.replace(/^\s*type\s+/, '').trim()).filter(Boolean);
      assert.deepEqual(names.filter(name => !['FoxyDialog', 'ChatByline', 'ChatIdentity'].includes(name)), [], path);
    }
  }
  // Desde 11g, Mi estudio tampoco: sus creaciones viven en el Historial del chat común.
  assert.doesNotMatch(read('apps/web/src/features/study/ui/study-workspace.tsx'), /<FoxyChatLayout|creations=/);
});

test('los estilos de lo retirado ya no están en las hojas', () => {
  const retired = [
    'parity-ai-welcome', 'parity-ai-suggestion', 'parity-ai-foxyMark', 'parity-ai-orbitOne', 'parity-ai-cards', 'parity-ai-cardBody',
    'parity-ai-cover', 'parity-ai-creationGrid', 'parity-ai-studyCreations', 'parity-ai-historyList', 'parity-ai-listRow',
    'parity-ai-collection', 'parity-ai-composerActions', 'parity-ai-toolbar', 'parity-ai-disclosure', 'parity-ai-empty', 'parity-ai-transcript',
    'parity-foxy-workspace', 'parity-foxy-welcome', 'parity-foxy-intents', 'parity-foxy-intentGroup', 'parity-foxy-recent', 'parity-foxy-toolGroups',
    'parity-foxy-chips', 'parity-foxy-chip', 'parity-foxy-stages', 'parity-foxy-creationReply', 'parity-foxy-libraryDialog', 'parity-foxy-conceptMap',
    'parity-foxy-tools', 'tray-tools',
  ];
  const sheets = [
    'apps/web/src/application/shell/styles/parity-ai-fidelity.css',
    'apps/web/src/features/foxy/styles/expedition-foxy.css',
    'apps/web/src/features/study/styles/expedition-desk.css',
  ];
  for (const sheet of sheets) {
    const css = read(sheet);
    for (const name of retired) assert.doesNotMatch(css, new RegExp(`\\.${name}(?![\\w-])`), `${sheet}: .${name}`);
  }
  // Lo que Mi estudio y el visual de Foxy todavía usan sigue.
  const fidelity = read(sheets[0]);
  assert.match(fidelity, /\.parity-ai-tray/);
  assert.match(fidelity, /\.parity-foxy-visualReady/);
});

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';

test('íconos: el trazo es 1,8 como la maqueta y lo fija el componente, no el sprite', async () => {
  const { FoxmindIcon } = componentWithPorts('apps/shared-ui/FoxmindIcon.tsx', {});
  for (const name of ['home', 'pencil']) assert.match(renderToStaticMarkup(createElement(FoxmindIcon, { name })), /^<svg[^>]* stroke-width="1\.8"/);
  const { HomeReferenceIcon } = componentWithPorts('apps/shared-ui/HomeReferenceIcon.tsx', {});
  assert.match(renderToStaticMarkup(createElement(HomeReferenceIcon, { name: 'home' })), /stroke-width="1\.8"/);
  const maqueta = await readFile('design/foxmind-rediseno/css/base.css', 'utf8');
  assert.match(maqueta, /\.ico \{[^}]*stroke-width: 1\.8;/);
  // Un grosor en el símbolo taparía el del componente y el de los tildes (`stroke-width: 3`).
  const sprite = await readFile('apps/web/public/brujula/icons.svg', 'utf8');
  assert.ok(sprite.includes('<symbol'));
  assert.doesNotMatch(sprite, /stroke-width/);
});

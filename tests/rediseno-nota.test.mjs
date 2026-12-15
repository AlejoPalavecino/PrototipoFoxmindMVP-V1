import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const { Nota } = loadTsModule('apps/shared-ui/rediseno/Nota.tsx');
const html = (props, hijo = 'Texto') => renderToStaticMarkup(React.createElement(Nota, props, hijo));

test('Nota usa tono info y rol status por defecto, como un párrafo', () => {
  const salida = html({});
  assert.match(salida, /^<p /);
  assert.match(salida, /class="fmr-nota"/);
  assert.match(salida, /data-tono="info"/);
  assert.match(salida, /role="status"/);
});

test('Nota anuncia el error como alerta y los demás tonos como estado', () => {
  assert.match(html({ tono: 'error' }), /data-tono="error"/);
  assert.match(html({ tono: 'error' }), /role="alert"/);
  for (const tono of ['info', 'ok', 'aviso', 'neutro']) {
    const salida = html({ tono });
    assert.match(salida, new RegExp(`data-tono="${tono}"`));
    assert.match(salida, /role="status"/);
  }
});

test('Nota admite título, clase extra, elemento y rol explícito', () => {
  const salida = html({ como: 'div', className: 'extra', rol: 'alert', tono: 'aviso', titulo: 'Ojo' });
  assert.match(salida, /^<div /);
  assert.match(salida, /class="fmr-nota extra"/);
  assert.match(salida, /role="alert"/);
  assert.match(salida, /<strong>Ojo<\/strong>/);
  assert.match(html({ rol: null }), /^<p (?![^>]*role=)/);
});

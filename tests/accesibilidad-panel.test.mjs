import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { ACCESSIBILITY_PREFERENCES, FACTORY_ACCESSIBILITY } from '../src/core/domain/identity/accessibility-preferences.ts';

// El panel «Accesibilidad» y sus accesos (odd/tasks/accesibilidad.md, TASK-010). El comportamiento en navegador real
// está en tests/helpers/rediseno/verificar-accesibilidad.mjs y en la prueba con la aplicación entera.
const ui = loadTsModule('apps/shared-ui/rediseno/index.ts');
const html = element => renderToStaticMarkup(element);
const nada = () => {};
const panel = (extra = {}) => html(h(ui.PanelAccesibilidad, { preferencias: FACTORY_ACCESSIBILITY, conCuenta: true, guardado: 'listo', sistema: { contraste: false, movimiento: false },
  onElegir: nada, onRestablecer: nada, onClose: nada, ...extra }));

test('panel: ofrece todo el catálogo, en grupos con título, y marca lo elegido', () => {
  const salida = panel({ preferencias: { ...FACTORY_ACCESSIBILITY, textSize: '130', font: 'dyslexia' } });
  assert.deepEqual([...salida.matchAll(/<legend>([^<]+)<\/legend>/g)].map(([, titulo]) => titulo), ['Tamaño', 'Contraste', 'Fuente', 'Espaciado', 'Movimiento', 'Leer en voz alta']);
  const { readingSpeed, ...enPantalla } = ACCESSIBILITY_PREFERENCES;
  // Con voces, las velocidades y la voz se prueban en navegador: tests/lectura-browser.test.mjs.
  assert.deepEqual([...readingSpeed], ['1', '0.75', '1.25', '1.5']);
  assert.doesNotMatch(salida, /name="acc-readingSpeed"/, 'sin una voz del dispositivo no ofrece velocidades que no harían nada');
  assert.match(salida, /<strong>Este navegador no tiene una voz en español instalada\.<\/strong>/);
  for (const [clave, valores] of Object.entries(enPantalla))
    assert.deepEqual([...salida.matchAll(new RegExp(`name="acc-${clave}"[^>]*value="([^"]+)"`, 'g'))].map(([, valor]) => valor), [...valores], clave);
  assert.deepEqual([...salida.matchAll(/<input[^>]*checked=""[^>]*>/g)].map(([radio]) => radio.match(/value="([^"]+)"/)[1]), ['130', 'auto', 'dyslexia', 'normal', 'auto']);
  assert.match(salida, /<fieldset aria-describedby="acc-ayuda-font"><legend>Fuente<\/legend><p id="acc-ayuda-font">/);
});

test('panel: dice qué hace «Automático» según el dispositivo', () => {
  assert.match(panel(), /que ahora no pide más contraste\./);
  const salida = panel({ sistema: { contraste: true, movimiento: true } });
  assert.match(salida, /que ahora pide más contraste\./);
  assert.match(salida, /que ahora pide menos movimiento\./);
});

test('panel: dice dónde se guarda, y si no se pudo guardar', () => {
  assert.match(panel(), /Se guarda en tu cuenta y te acompaña en cualquier dispositivo\. Tu docente no ve lo que elegís\./);
  assert.match(panel({ conCuenta: false }), /Por ahora se guarda en este navegador\. Al iniciar sesión pasa a tu cuenta/);
  const fallo = panel({ guardado: 'error' });
  assert.match(fallo, /role="status"[^>]*>.*No pudimos guardarlo en tu cuenta\. Quedó en este navegador y lo vamos a volver a intentar\./);
  assert.doesNotMatch(fallo, /te acompaña/);
  assert.doesNotMatch(panel({ conCuenta: false, guardado: 'error' }), /No pudimos/);
});

test('panel: «Restablecer» sólo cuando hay algo que restablecer', () => {
  const boton = salida => salida.match(/<button[^>]*>Restablecer<\/button>/)[0];
  assert.match(boton(panel()), /disabled/);
  assert.doesNotMatch(boton(panel({ preferencias: { ...FACTORY_ACCESSIBILITY, spacing: 'wide' } })), /disabled/);
});

test('resumen: nombra sólo lo que se cambió', () => {
  assert.deepEqual(ui.resumenAccesibilidad(FACTORY_ACCESSIBILITY), []);
  assert.deepEqual(ui.resumenAccesibilidad({ ...FACTORY_ACCESSIBILITY, textSize: '150', contrast: 'high', readingSpeed: '1.5' }), ['Tamaño: 150 %', 'Contraste: Alto', 'Velocidad de lectura: 1,5']);
});

test('accesos: con la palabra escrita en el menú, en la barra del celular y en las pantallas de acceso', () => {
  for (const lugar of ['menu', 'barra', 'esquina']) {
    const salida = html(h(ui.BotonAccesibilidad, { lugar, abierto: false, onAbrir: nada }));
    assert.match(salida, /^<button type="button"[^>]*aria-haspopup="dialog" aria-expanded="false"/, lugar);
    assert.equal(salida.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ''), 'Accesibilidad');
    assert.doesNotMatch(salida, /aria-label=/, 'el nombre es el texto a la vista');
  }
  const persona = { nombre: 'Ana Pérez', rol: 'Docente' }, items = [];
  const menu = html(h(ui.MenuPrincipal, { items, persona, inicio: '/inicio', saldo: h('i', { id: 'saldo' }), accesibilidad: lugar => h('i', { id: `acc-${lugar}` }) }));
  assert.match(menu, /<div class="fmr-nav-pie"><i id="acc-menu"><\/i><i id="saldo"><\/i>/, 'arriba del saldo');
});

test('accesos: la aplicación los pone en cada lugar y dibuja un solo panel', () => {
  const leer = ruta => readFileSync(`apps/web/src/${ruta}`, 'utf8');
  assert.match(leer('application/navigation/armazon-rediseno.tsx'), /accesibilidad: lugar => <AccesoAccesibilidad lugar=\{lugar\} \/>/);
  assert.equal((leer('application/shell/ApplicationShell.tsx').match(/<PanelDeAccesibilidad \/>/g) ?? []).length, 1);
  const identidad = leer('screens/identity-screen.tsx');
  assert.match(identidad, /<AccessFrame [^>]*accesibilidad=\{<AccesoAccesibilidad lugar="esquina" \/>\}/);
  assert.match(identidad, /<TarjetaAccesibilidad \/>/);
});

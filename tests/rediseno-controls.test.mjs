import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';

// Botón, campo y diálogo del rediseño (TASK-001 de odd/tasks/rediseno-acceso.md).
const ui = () => loadTsModule('apps/shared-ui/rediseno/index.ts');
const html = element => renderToStaticMarkup(element);

test('rediseño: el botón no envía formularios por accidente y dice cuándo está ocupado', () => {
  const { Boton, claseBoton } = ui();
  const simple = html(h(Boton, null, 'Cancelar'));
  assert.match(simple, /^<button[^>]*type="button"/, 'por defecto no es de envío');
  assert.match(simple, /class="fmr-btn"/);
  const envio = html(h(Boton, { type: 'submit', variante: 'primario', tamano: 'gr', ancho: true, ocupado: true }, 'Iniciando sesión…'));
  assert.match(envio, /type="submit"/);
  assert.match(envio, /class="fmr-btn fmr-btn-primario fmr-btn-gr fmr-btn-ancho"/);
  assert.match(envio, /aria-busy="true"/);
  assert.match(envio, /disabled=""/, 'ocupado no acepta otro clic');
  assert.equal(claseBoton({ variante: 'plano' }), 'fmr-btn fmr-btn-plano', 'un enlace puede verse como botón');
});

test('rediseño: el campo une etiqueta, ayuda y error con su control', () => {
  const { Campo } = ui();
  const campo = html(h(Campo, { id: 'email', name: 'email', label: 'Correo electrónico', type: 'email', ayuda: 'El de tu cuenta', autoComplete: 'username' }));
  assert.match(campo, /<label[^>]*for="email"[^>]*>Correo electrónico<\/label>/);
  const input = campo.match(/<input[^>]*>/)[0];
  assert.match(input, /id="email"/);
  assert.match(input, /name="email"/);
  assert.match(input, /aria-describedby="email-ayuda"/);
  assert.doesNotMatch(input, /aria-invalid/);
  const conError = html(h(Campo, { id: 'email', name: 'email', label: 'Correo electrónico', ayuda: 'El de tu cuenta', error: 'Revisá el correo' }));
  assert.match(conError.match(/<input[^>]*>/)[0], /aria-invalid="true"/);
  assert.match(conError.match(/<input[^>]*>/)[0], /aria-describedby="email-ayuda email-error"/);
  assert.match(conError, /id="email-error"[^>]*>Revisá el correo</);
});

test('rediseño: la contraseña se puede mostrar y ocultar con un botón que dice su estado', () => {
  const { Campo } = ui();
  const campo = html(h(Campo, { id: 'password', name: 'password', label: 'Contraseña', password: true, autoComplete: 'current-password' }));
  assert.match(campo.match(/<input[^>]*>/)[0], /type="password"/);
  assert.match(campo.match(/<input[^>]*>/)[0], /data-password-field="true"/, 'la pantalla la vacía después de cada envío');
  const boton = campo.match(/<button[^>]*>/)[0];
  assert.match(boton, /type="button"/);
  assert.match(boton, /aria-label="Mostrar contraseña"/);
  assert.match(boton, /aria-pressed="false"/);
  assert.match(boton, /aria-controls="password"/);
});

test('rediseño: el diálogo es nativo, toma su nombre del título y se puede cerrar', () => {
  const { Dialogo } = ui();
  const dialogo = html(h(Dialogo, { titulo: 'Recuperá tu acceso', sub: 'Te mandamos un enlace.', pie: h('button', { type: 'button' }, 'Cancelar'), onClose() {} }, 'contenido'));
  assert.match(dialogo, /^<dialog[^>]*class="fmr-dialogo"/);
  const id = dialogo.match(/aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(dialogo.includes(`<h2 id="${id}">Recuperá tu acceso</h2>`));
  assert.match(dialogo, /aria-label="Cerrar"/);
  assert.match(dialogo, /<footer[^>]*><button type="button">Cancelar<\/button><\/footer>/);
});

test('rediseño: las tarjetas de opción son un grupo de opciones nativas', () => {
  const { TarjetasOpcion } = ui();
  const grupo = html(h(TarjetasOpcion, { name: 'accountRole', label: '¿Cómo vas a usar FoxMind?', value: 'teacher', onChange() {},
    options: [{ value: 'teacher', titulo: 'Soy docente', desc: 'Creo aulas.' }, { value: 'student', titulo: 'Soy estudiante', desc: 'Entro a mis aulas.' }] }));
  assert.match(grupo, /^<fieldset/);
  assert.match(grupo, /<legend[^>]*>¿Cómo vas a usar FoxMind\?<\/legend>/);
  const radios = [...grupo.matchAll(/<input[^>]*>/g)].map(match => match[0]);
  assert.equal(radios.length, 2);
  assert.ok(radios.every(radio => /type="radio"/.test(radio) && /name="accountRole"/.test(radio)));
  assert.match(radios[0], /checked=""/);
  assert.doesNotMatch(radios[1], /checked/);
});

test('rediseño: el interruptor es una casilla con rol de llave y nombre propio', () => {
  const { Interruptor } = ui();
  const llave = html(h(Interruptor, { titulo: 'Compartir mi avance', desc: 'Lo ve tu docente', defaultChecked: true }));
  assert.match(llave, /<input[^>]*type="checkbox"[^>]*role="switch"/);
  assert.match(llave, /^<label[^>]*>.*Compartir mi avance.*<\/label>$/);
});

test('rediseño: una persona conserva su color en todas las pantallas', () => {
  const { Avatar, colorPersona } = ui();
  assert.equal(colorPersona('Ana', 'Demo'), colorPersona('Ana Demo'), 'da igual si el nombre llega junto o separado');
  assert.match(html(h(Avatar, { nombres: ['Ana', 'Demo'], tamano: 'ch' })), /class="fmr-av fmr-av-ch" data-color="[123]" aria-hidden="true">AD</);
});

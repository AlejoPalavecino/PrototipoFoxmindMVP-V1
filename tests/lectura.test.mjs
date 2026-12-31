// «Escuchar» sin navegador (odd/tasks/accesibilidad.md, etapa 3): cómo corta un texto, qué voces acepta y cómo se maneja
// la lectura. En la aplicación entera, con una voz simulada: tests/lectura-browser.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { LARGO_MAXIMO, paraDecir, partirOraciones } from '../apps/shared-ui/lectura/oraciones.ts';
import { nombreVoz, vocesDelDispositivo } from '../apps/shared-ui/lectura/voces.ts';
import { crearLector, LECTOR_QUIETO } from '../apps/shared-ui/lectura/lector.ts';
import { VOCES } from './helpers/voz.mjs';

const oraciones = texto => partirOraciones(texto).map(tramo => texto.slice(...tramo));

test('oraciones: corta donde termina cada una y no en una abreviatura', () => {
  assert.deepEqual(oraciones('  La luz viaja. ¿Y el sonido? ¡También!  '), ['La luz viaja.', '¿Y el sonido?', '¡También!']);
  assert.deepEqual(oraciones('La Dra. Ruiz vive en Rosario. Trabaja allí.'), ['La Dra. Ruiz vive en Rosario.', 'Trabaja allí.']);
  assert.deepEqual(oraciones('Lo escribió J. L. Borges. Mide 3,5 m. Pesa 1.200 kg.'), ['Lo escribió J. L. Borges.', 'Mide 3,5 m.', 'Pesa 1.200 kg.']);
  assert.deepEqual(oraciones('— … —'), [], 'lo que no tiene letras ni números no se lee');
});

test('oraciones: sin Intl.Segmenter corta igual', () => {
  const original = Intl.Segmenter;
  try {
    Intl.Segmenter = undefined;
    assert.deepEqual(oraciones('La luz viaja. ¿Y el sonido? También'), ['La luz viaja.', '¿Y el sonido?', 'También']);
  } finally { Intl.Segmenter = original; }
});

test('oraciones: una muy larga se corta en una pausa, sin perder texto', () => {
  const larga = `${Array.from({ length: 60 }, (_, i) => `parte número ${i}`).join(', ')}.`, partes = oraciones(larga);
  assert.ok(partes.length > 1 && partes.every(parte => parte.length <= LARGO_MAXIMO));
  assert.equal(partes.join(' '), larga);
  assert.ok(partes.slice(0, -1).every(parte => parte.endsWith(',')));
  assert.equal(oraciones('a'.repeat(700)).join(''), 'a'.repeat(700));
});

test('lo que se dice no lleva signos de formato ni dibujos', () => {
  assert.equal(paraDecir('**Célula** · unidad de la vida 🧬 .'), 'Célula, unidad de la vida.');
  assert.equal(paraDecir('La capital es ______ y nada más.'), 'La capital es espacio en blanco y nada más.');
  assert.equal(paraDecir('3*4 = 12'), '3*4 = 12');
});

test('voces: sólo en español e instaladas en el dispositivo', () => {
  assert.deepEqual(vocesDelDispositivo(VOCES).map(({ voiceURI }) => voiceURI), ['mexico', 'espana'], 'primero la más cercana');
  assert.deepEqual(vocesDelDispositivo([{ ...VOCES[2], localService: undefined }]), [], 'si el navegador no lo asegura, no se usa');
  assert.deepEqual(vocesDelDispositivo([{ ...VOCES[2], lang: 'es_AR' }, { ...VOCES[2], lang: 'est' }]).map(({ lang }) => lang), ['es_AR']);
  assert.equal(nombreVoz(VOCES[2]), 'Mónica · España');
  assert.equal(nombreVoz({ ...VOCES[2], name: 'Eddy (español (España))' }), 'Eddy (español (España))');
});

test('voces: en la aplicación, un solo lugar habla y pide las voces por el filtro', () => {
  const fuentes = globSync('{apps/shared-ui,apps/web/src,apps/web/pages}/**/*.{ts,tsx}').map(ruta => [ruta, readFileSync(ruta, 'utf8')]);
  const con = patron => fuentes.filter(([, texto]) => patron.test(texto)).map(([ruta]) => ruta.replaceAll('\\', '/'));
  assert.deepEqual(con(/\.speak\(/), ['apps/shared-ui/lectura/lector.ts']);
  assert.deepEqual(con(/getVoices\(/), ['apps/shared-ui/lectura/lector.ts']);
  assert.match(readFileSync('apps/shared-ui/lectura/lector.ts', 'utf8'), /vocesDelDispositivo\(entorno\.sintesis\(\)\?\.getVoices\(\) \?\? \[\]\)/);
  assert.deepEqual(con(/\bspeechSynthesis\b/), ['apps/shared-ui/lectura/escuchar.tsx']);
});

function armar({ voces = VOCES } = {}) {
  const pasos = [], guardado = { voz: null }, sintesis = { voces, speaking: false, pending: false, getVoices: () => sintesis.voces, avisar: null, addEventListener: (_, aviso) => { sintesis.avisar = aviso; },
    speak(frase) { sintesis.frase = frase; sintesis.speaking = true; pasos.push(`dice ${frase.texto} ${frase.voice.voiceURI} ${frase.rate}`); },
    cancel() { sintesis.speaking = false; pasos.push('calla'); } };
  const lector = crearLector({ sintesis: () => sintesis, frase: texto => ({ texto }), mostrar: oracion => pasos.push(oracion ? `marca ${oracion.texto}` : 'desmarca'),
    vozGuardada: () => guardado.voz, guardarVoz: id => { guardado.voz = id; } });
  lector.suscribir(() => {});
  const terminar = () => { sintesis.speaking = false; sintesis.frase.onend(); };
  return { lector, sintesis, guardado, terminar, pasos: () => pasos.splice(0) };
}
const texto = ['uno', 'dos'].map(parte => ({ texto: parte, rango: null, bloque: null }));

test('lectura: una oración por vez, y al terminar devuelve el foco antes de guardar el reproductor', () => {
  const { lector, terminar, pasos } = armar();
  let alTerminar = null;
  lector.empezar('a', texto, () => { alTerminar = lector.leer().quien; });
  assert.deepEqual(pasos(), ['marca uno', 'dice uno mexico 1']);
  terminar();
  assert.deepEqual([lector.leer().indice, pasos()], [1, ['marca dos', 'dice dos mexico 1']]);
  terminar();
  assert.deepEqual([lector.leer().quien, lector.leer().fase, pasos()], [null, 'quieta', ['desmarca']]);
  assert.equal(alTerminar, 'a', 'avisa mientras el reproductor todavía está');
});

test('lectura: pausar, seguir, cambiar la velocidad o la voz retoman la misma oración', () => {
  const { lector, guardado, pasos } = armar();
  lector.empezar('a', texto); pasos();
  lector.pausar();
  assert.deepEqual([lector.leer().fase, pasos()], ['pausada', ['calla']]);
  lector.velocidad(1.5);
  assert.deepEqual(pasos(), [], 'en pausa no vuelve a hablar sola');
  lector.seguir();
  assert.deepEqual(pasos(), ['desmarca', 'marca uno', 'dice uno mexico 1.5']);
  lector.velocidad(0.75);
  assert.deepEqual(pasos(), ['calla', 'marca uno', 'dice uno mexico 0.75']);
  lector.elegirVoz('espana'); lector.elegirVoz('remota');
  assert.deepEqual([guardado.voz, pasos()], ['espana', ['calla', 'marca uno', 'dice uno espana 0.75']], 'una voz que no es del dispositivo no se puede elegir');
});

test('lectura: lo que avisa una frase cancelada no cuenta', () => {
  const { lector, sintesis } = armar();
  lector.empezar('a', texto);
  const vieja = sintesis.frase;
  lector.velocidad(1.25); vieja.onerror(); vieja.onend();
  assert.deepEqual([lector.leer().quien, lector.leer().indice, lector.leer().fallo], ['a', 0, null]);
});

test('lectura: hay una sola a la vez, y cada pantalla corta sólo la suya', () => {
  const { lector } = armar();
  lector.empezar('a', texto); lector.empezar('b', texto);
  lector.detener('a');
  assert.equal(lector.leer().quien, 'b');
  lector.detener('b');
  assert.equal(lector.leer().quien, null);
});

test('lectura: si la voz falla lo dice, y si se desinstala deja de leer', () => {
  const { lector, sintesis, pasos } = armar();
  lector.empezar('a', texto); sintesis.frase.onerror();
  assert.deepEqual([lector.leer().quien, lector.leer().fallo], [null, 'a']);
  lector.empezar('a', texto); pasos();
  sintesis.voces = [VOCES[0], VOCES[1]]; sintesis.avisar();
  assert.deepEqual([lector.leer().voz, lector.leer().quien, pasos()], [null, null, ['calla', 'desmarca']]);
  lector.empezar('a', texto);
  assert.deepEqual([lector.leer().quien, pasos()], [null, []], 'sin una voz del dispositivo no habla');
});

test('lectura: sin sintetizador no ofrece voces ni se rompe', () => {
  const lector = crearLector({ sintesis: () => null, frase: () => assert.fail(), mostrar: () => assert.fail(), vozGuardada: () => null, guardarVoz: () => {} });
  lector.suscribir(() => {}); lector.revisarVoces(); lector.empezar('a', texto); lector.detener();
  assert.deepEqual(lector.leer(), LECTOR_QUIETO);
});

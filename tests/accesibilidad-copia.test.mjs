import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearPreferencias } from '../apps/web/src/application/accesibilidad/preferencias.ts';
import { ACCESSIBILITY_STORAGE_KEY } from '../apps/web/src/application/server/accessibility-script.ts';
import { FACTORY_ACCESSIBILITY as FABRICA } from '../src/core/domain/identity/accessibility-preferences.ts';
import { createAccountClient } from '../apps/web/src/features/identity/api/account-client.ts';
import { accountSeenEvent } from '../src/core/contracts/account-events.ts';

// La copia del navegador sigue a la cuenta (issue #235, etapa 1). El reloj, el almacén y el guardado son de prueba.
const ALTO = { ...FABRICA, contrast: 'high', textSize: '130' }, DISLEXIA = { ...FABRICA, font: 'dyslexia' };
function navegador({ guardado = null, almacenRoto = false, sistema = false } = {}) {
  const datos = new Map(guardado ? [[ACCESSIBILITY_STORAGE_KEY, JSON.stringify(guardado)]] : []);
  const roto = () => { if (almacenRoto) throw new Error('bloqueado'); };
  const estado = { atributos: {}, enviados: [], esperas: [], responder: async () => {}, sistema, ahora: 0 };
  const almacen = { getItem: clave => (roto(), datos.get(clave) ?? null), setItem: (clave, valor) => { roto(); datos.set(clave, valor); }, removeItem: clave => { roto(); datos.delete(clave); } };
  const copia = crearPreferencias({
    almacen: () => almacen, atributos: () => estado.atributos, sistemaPideContraste: () => estado.sistema, ahora: () => ++estado.ahora,
    guardar: async valor => { estado.enviados.push(valor); return estado.responder(valor); },
    esperar: (ms, tarea) => { const espera = { ms, tarea }; estado.esperas.push(espera); return () => { estado.esperas = estado.esperas.filter(una => una !== espera); }; },
  });
  return { estado, copia, leer: () => { const texto = datos.get(ACCESSIBILITY_STORAGE_KEY); return texto ? JSON.parse(texto) : null; },
    /** Vence la espera en curso y deja terminar lo que dispare. */
    async pasa() { const [una, ...resto] = estado.esperas; estado.esperas = resto; una?.tarea(); await new Promise(setImmediate); return una?.ms; } };
}
const cuenta = (accessibility, extra = {}) => ({ id: 'ana', emailVerified: true, accessibility, ...extra });
const falla = (code, status, retryAfter = 0) => async () => { throw Object.assign(new Error(code), { code, status, retryAfter }); };

test('accesibilidad: al entrar, la cuenta manda sobre lo que tenía el navegador', () => {
  const { copia, estado, leer } = navegador({ guardado: DISLEXIA });
  copia.iniciar();
  assert.deepEqual(estado.atributos, { fmFont: 'dyslexia' });
  copia.cuentaVista(cuenta(ALTO), 1);
  assert.deepEqual(copia.leer().preferencias, ALTO);
  assert.deepEqual(estado.atributos, { fmContrast: 'high', fmTextSize: '130' });
  assert.deepEqual(leer(), { ...ALTO, account: 'ana', pending: false });
  assert.equal(estado.enviados.length, 0);
});

test('accesibilidad: lo elegido antes de entrar pasa a la cuenta sólo si ella nunca eligió', async () => {
  const nueva = navegador();
  nueva.copia.iniciar();
  nueva.copia.elegir('font', 'dyslexia');
  assert.equal(nueva.estado.esperas.length, 0, 'sin cuenta no hay nada que mandar');
  assert.deepEqual(nueva.leer(), { ...DISLEXIA, account: null, pending: false });
  nueva.copia.cuentaVista(null, 1);
  assert.deepEqual(nueva.copia.leer().preferencias, DISLEXIA, 'ver que no hay sesión no borra lo elegido antes de entrar');
  nueva.copia.cuentaVista(cuenta(null), 2);
  await nueva.pasa();
  assert.deepEqual(nueva.estado.enviados, [DISLEXIA]);
  assert.deepEqual(nueva.leer(), { ...DISLEXIA, account: 'ana', pending: false });

  const sinElegir = navegador();
  sinElegir.copia.iniciar(); sinElegir.copia.cuentaVista(cuenta(null), 1);
  assert.equal(sinElegir.estado.esperas.length + sinElegir.estado.enviados.length, 0, 'los valores de fábrica no se guardan solos');
});

test('accesibilidad: cada cambio se aplica al instante y se guarda una sola vez cuando la persona para', async () => {
  const { copia, estado, leer, pasa } = navegador();
  copia.iniciar(); copia.cuentaVista(cuenta(FABRICA), 1);
  copia.elegir('textSize', '115'); copia.elegir('textSize', '130'); copia.elegir('contrast', 'high');
  assert.deepEqual(estado.atributos, { fmTextSize: '130', fmContrast: 'high' });
  assert.equal(leer().pending, true);
  assert.equal(estado.esperas.length, 1);
  await pasa();
  assert.deepEqual(estado.enviados, [ALTO]);
  assert.equal(copia.leer().guardado, 'listo'); assert.equal(leer().pending, false);
  copia.elegir('contrast', 'high');
  assert.equal(estado.esperas.length, 0, 'elegir lo que ya está no manda nada');
  copia.elegir('contrast', 'dark'); copia.elegir('theme', 'dark');
  assert.deepEqual(copia.leer().preferencias, ALTO, 'lo que no está en el catálogo se ignora');
});

test('accesibilidad: cerrar el panel guarda enseguida, y un cambio durante el envío sale después', async () => {
  const { copia, estado, pasa } = navegador();
  let soltar; estado.responder = () => new Promise(listo => { soltar = listo; });
  copia.iniciar(); copia.cuentaVista(cuenta(FABRICA), 1);
  copia.elegir('contrast', 'high'); copia.guardarAhora();
  assert.equal(estado.enviados.length, 1); assert.equal(estado.esperas.length, 0);
  copia.elegir('textSize', '130');
  // El cliente vuelve a leer la sesión en medio del envío, todavía con el valor viejo.
  copia.cuentaVista(cuenta(FABRICA), estado.ahora);
  assert.deepEqual(copia.leer().preferencias, ALTO);
  soltar(); await new Promise(setImmediate);
  estado.responder = async () => {};
  await pasa();
  assert.deepEqual(estado.enviados.at(-1), ALTO); assert.equal(copia.leer().guardado, 'listo');
});

test('accesibilidad: una lectura de la sesión que empezó antes de guardar no trae de vuelta el valor viejo', async () => {
  const { copia, estado, pasa } = navegador();
  copia.iniciar(); copia.cuentaVista(cuenta(FABRICA), 1);
  const empezo = estado.ahora;
  copia.elegir('contrast', 'high'); await pasa();
  copia.cuentaVista(cuenta(FABRICA), empezo);
  assert.equal(copia.leer().preferencias.contrast, 'high');
  copia.cuentaVista(cuenta(DISLEXIA), estado.ahora + 1);
  assert.deepEqual(copia.leer().preferencias, DISLEXIA, 'una lectura posterior sí manda: pudo cambiar en otro dispositivo');
});

test('accesibilidad: si falla el guardado, el cambio sigue aplicado, se avisa y se reintenta', async () => {
  const { copia, estado, leer, pasa } = navegador();
  copia.iniciar(); copia.cuentaVista(cuenta(FABRICA), 1);
  estado.responder = falla('RATE_LIMITED', 429, 120);
  copia.elegir('contrast', 'high'); await pasa();
  assert.equal(copia.leer().guardado, 'error');
  assert.deepEqual(estado.atributos, { fmContrast: 'high' }); assert.equal(leer().pending, true);
  assert.equal(estado.esperas[0].ms, 120_000, 'respeta la espera que pide la API');
  estado.responder = falla('SERVICE_UNAVAILABLE', 503); await pasa();
  assert.equal(estado.esperas[0].ms, 30_000);
  estado.responder = async () => {}; await pasa();
  assert.equal(copia.leer().guardado, 'listo'); assert.equal(estado.enviados.length, 3); assert.equal(leer().pending, false);
  // Un rechazo que no va a cambiar no se repite sin fin.
  estado.responder = falla('VALIDATION_ERROR', 422); copia.elegir('font', 'legible'); await pasa();
  assert.equal(copia.leer().guardado, 'error'); assert.equal(estado.esperas.length, 0);
});

test('accesibilidad: lo que quedó sin guardar se guarda en la próxima página, y no se pierde ante la cuenta', async () => {
  const { copia, estado, pasa } = navegador({ guardado: { ...ALTO, account: 'ana', pending: true } });
  copia.iniciar(); copia.cuentaVista(cuenta(DISLEXIA), 1);
  assert.deepEqual(copia.leer().preferencias, ALTO);
  await pasa();
  assert.deepEqual(estado.enviados, [ALTO]);
});

test('accesibilidad: al cerrar la sesión el dispositivo vuelve a los valores de fábrica', async () => {
  for (const pending of [false, true]) {
    const { copia, estado, leer } = navegador({ guardado: { ...ALTO, account: 'ana', pending } });
    copia.iniciar(); copia.cuentaVista(null, 1);
    assert.deepEqual(estado.atributos, {}); assert.equal(leer(), null);
    assert.deepEqual(copia.leer(), { preferencias: FABRICA, conCuenta: false, guardado: 'listo' });
  }
  // Una sesión que vence mientras se guarda es lo mismo que cerrarla.
  const vencida = navegador();
  vencida.copia.iniciar(); vencida.copia.cuentaVista(cuenta(FABRICA), 1);
  vencida.estado.responder = falla('AUTH_REQUIRED', 401); vencida.copia.elegir('contrast', 'high'); await vencida.pasa();
  assert.deepEqual(vencida.estado.atributos, {}); assert.equal(vencida.leer(), null); assert.equal(vencida.estado.esperas.length, 0);
});

test('accesibilidad: cerrar la sesión con un guardado en camino también limpia el dispositivo', async () => {
  for (const respuesta of [async () => {}, falla('SERVICE_UNAVAILABLE', 503)]) {
    const { copia, estado, leer, pasa } = navegador();
    let soltar; estado.responder = async () => { await new Promise(listo => { soltar = listo; }); return respuesta(); };
    copia.iniciar(); copia.cuentaVista(cuenta(FABRICA), 1); copia.elegir('contrast', 'high'); await pasa();
    copia.cuentaVista(null, 1);
    assert.deepEqual(estado.atributos, {}); assert.equal(leer(), null);
    soltar(); await new Promise(setImmediate); await new Promise(setImmediate);
    assert.deepEqual(estado.atributos, {}); assert.equal(leer(), null);
    assert.equal(estado.esperas.length, 0); assert.equal(copia.leer().guardado, 'listo');
  }
});

test('accesibilidad: otra cuenta en el mismo navegador no hereda ni recibe lo de la anterior', () => {
  const { copia, estado } = navegador({ guardado: { ...ALTO, account: 'beto', pending: true } });
  copia.iniciar(); copia.cuentaVista(cuenta(null), 1);
  assert.deepEqual(copia.leer().preferencias, FABRICA); assert.deepEqual(estado.atributos, {});
  assert.equal(estado.esperas.length + estado.enviados.length, 0);
});

test('accesibilidad: sin el correo verificado queda en el navegador, y se guarda al verificarlo', async () => {
  const { copia, estado, leer, pasa } = navegador();
  copia.iniciar(); copia.cuentaVista(cuenta(null, { emailVerified: false }), 1);
  copia.elegir('contrast', 'high');
  assert.equal(estado.esperas.length, 0); assert.equal(copia.leer().conCuenta, false); assert.equal(leer().account, 'ana');
  copia.cuentaVista(cuenta(null), 2); await pasa();
  assert.equal(estado.enviados.length, 1); assert.equal(copia.leer().conCuenta, true);
});

test('accesibilidad: restablecer vuelve a los valores de fábrica, también en la cuenta', async () => {
  const con = navegador();
  con.copia.iniciar(); con.copia.cuentaVista(cuenta(ALTO), 1); con.copia.restablecer(); await con.pasa();
  assert.deepEqual(con.estado.atributos, {}); assert.deepEqual(con.estado.enviados, [FABRICA]);
  const sin = navegador({ guardado: ALTO });
  sin.copia.iniciar(); sin.copia.restablecer();
  assert.equal(sin.leer(), null, 'sin cuenta no queda rastro en el navegador');
});

test('accesibilidad: «Automático» sigue al sistema, y elegir Normal o Alto lo reemplaza', () => {
  const { copia, estado } = navegador({ sistema: true });
  copia.iniciar();
  assert.deepEqual(estado.atributos, { fmContrast: 'high' });
  copia.elegir('contrast', 'normal'); assert.deepEqual(estado.atributos, { fmContrast: 'normal' });
  copia.elegir('contrast', 'auto'); estado.sistema = false; copia.sistemaCambio();
  assert.deepEqual(estado.atributos, {});
});

test('accesibilidad: otra pestaña que cambia o cierra la sesión se refleja acá', () => {
  const { copia, estado } = navegador();
  copia.iniciar(); copia.cuentaVista(cuenta(ALTO), 1);
  let avisos = 0; const dejar = copia.suscribir(() => avisos++);
  copia.otraPestana(JSON.stringify({ ...DISLEXIA, account: 'ana', pending: false }));
  assert.deepEqual(estado.atributos, { fmFont: 'dyslexia' });
  copia.otraPestana(null);
  assert.deepEqual(estado.atributos, {}); assert.equal(avisos, 2); dejar();
});

test('accesibilidad: con el almacenamiento bloqueado o roto, la elección vale mientras dure la página', () => {
  const { copia, estado } = navegador({ almacenRoto: true });
  copia.iniciar(); copia.elegir('textSize', '150');
  assert.deepEqual(estado.atributos, { fmTextSize: '150' });
  for (const guardado of ['x', 5, { ...ALTO, theme: 'dark' }, { contrast: 'high' }]) {
    const otra = navegador({ guardado }); otra.copia.iniciar();
    assert.ok(otra.copia.leer().preferencias.textSize, JSON.stringify(guardado));
  }
  assert.equal((() => { const otra = navegador({ guardado: { contrast: 'high' } }); otra.copia.iniciar(); return otra.copia.leer().preferencias.contrast; })(), 'high', 'una copia incompleta conserva lo válido');
});

test('accesibilidad: el cliente de la cuenta avisa cada sesión que lee, y el cierre aunque no pueda releerla', async () => {
  const vistas = [], escuchar = evento => vistas.push(evento.detail);
  const antes = [globalThis.dispatchEvent, globalThis.CustomEvent];
  const destino = new EventTarget(); destino.addEventListener(accountSeenEvent, escuchar);
  globalThis.dispatchEvent = evento => destino.dispatchEvent(evento);
  try {
    let sesiones = 0;
    const user = { ...cuenta(ALTO), firstName: 'Ana', email: 'ana@example.test' };
    const client = createAccountClient(async (ruta, { method = 'GET' } = {}) => {
      if (ruta.endsWith('/auth/session')) { if (++sesiones === 3) throw new Error('sin red'); return Response.json({ authenticated: true, user }); }
      return ruta.endsWith('/auth/csrf') ? Response.json({ csrfToken: 'x' }) : new Response(null, { status: 204 });
    });
    await client.session();
    assert.deepEqual(vistas.map(vista => vista.user), [{ id: 'ana', emailVerified: true, accessibility: ALTO }], 'sólo lo necesario: sin nombre ni correo');
    assert.equal(typeof vistas[0].since, 'number');
    await client.mutate('/auth/logout');
    assert.equal(vistas.at(-1).user, null);
  } finally { [globalThis.dispatchEvent, globalThis.CustomEvent] = antes; }
});

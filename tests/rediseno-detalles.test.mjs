// Corte 10 de la revisión de fidelidad: detalles de Acceso, Inicio, Agenda y Perfil, y retiro del CSS sin consumidores.
// La bienvenida ofrece los primeros pasos por rol; un error de acceso que es de un campo lo marca; «Cómo sigue» son tres
// paradas sobre el sendero; el estudiante ve primero sus devoluciones; los colores de la agenda llevan tilde y volver a
// los originales se puede deshacer; el aviso de un evento creado dice qué y cuándo, con «Ver el día»; el saldo del perfil
// es un resumen que abre el panel del menú. Se conservan las reglas y los contratos. Sin red ni proveedores.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';
import { privateEvent, zone } from './agenda-event-form-helpers.test.mjs';

const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));
const leer = ruta => fs.readFileSync(ruta, 'utf8');
const sinComentarios = css => css.replace(/\/\*[\s\S]*?\*\//g, '');
const texto = node => node == null || typeof node === 'boolean' ? '' : typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(texto).join('') : texto(node.props?.children);

// ---------- Acceso ----------
const forms = () => loadTsModule('apps/web/src/features/identity/authentication/account-flow-forms.tsx').AccountFlowForms;
const usuario = { id: 'u', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.test', emailVerified: true, accountRole: 'student' };
const base = { session: { authenticated: false }, verified: false, classroomNext: null, nextAccountHref: target => `/${target}`,
  locked: false, busy: false, hasToken: false, submit: () => () => {}, signOut: null, load: async () => {}, action: async () => {} };
const verificado = (user, extra = {}) => ({ ...base, view: 'verify-email', verified: true, session: { authenticated: true, user }, user, ...extra });

test('bienvenida: los primeros pasos por rol, el primero principal, sin quitar «Ir a Inicio» ni los destinos pedidos', () => {
  const Forms = forms(), pasos = [];
  const docente = { ...usuario, accountRole: 'teacher' };
  const props = verificado(docente, { onFirstStep: paso => pasos.push(paso) }), verificacion = Forms(props);
  const primeros = descendants(verificacion.type(verificacion.props), node => node.type?.name === 'FirstSteps')[0];
  const botones = descendants(primeros.type(primeros.props), node => node.type === 'button');
  assert.deepEqual(botones.map(texto), ['Crear mi primera aula']);
  botones[0].props.onClick();
  assert.deepEqual(pasos, ['classroom']);
  const html = render(Forms, verificado(docente, { onFirstStep() {} }));
  assert.match(html, /<ul class="fmr-acceso-primeros" aria-label="Para empezar">/);
  assert.match(html, /<button type="button" class="fmr-btn fmr-btn-primario fmr-btn-gr fmr-btn-ancho">.*?Crear mi primera aula<\/button>/, 'el primer paso es el botón principal');
  assert.match(html, /<a class="fmr-btn fmr-btn-plano fmr-btn-ancho" href="\/inicio">Ir a Inicio<\/a>/, 'Inicio sigue a mano');

  const deEstudiante = render(Forms, verificado(usuario, { onFirstStep() {} }));
  assert.match(deEstudiante, /<button type="button" class="fmr-btn fmr-btn-primario fmr-btn-gr fmr-btn-ancho">.*?Entrar a un aula con un código<\/button>/);
  assert.match(deEstudiante, /<a class="fmr-btn fmr-btn-gr fmr-btn-ancho" href="\/carpetas-de-estudio\?crear=1">.*?Crear una carpeta de estudio<\/a>/);
  assert.match(render(Forms, verificado(usuario)), /Crear una carpeta de estudio/, 'sin la pantalla, la carpeta sigue siendo un enlace');
  assert.doesNotMatch(render(Forms, verificado(docente)), /fmr-acceso-primeros/, 'sin la pantalla no hay pasos que ofrecer al docente');
  assert.doesNotMatch(render(Forms, verificado(usuario, { onFirstStep() {}, classroomNext: '/mis-aulas?invitacion=x' })), /fmr-acceso-primeros/,
    'con una invitación pendiente se va derecho a Mis aulas');

  const pantalla = leer('apps/web/src/screens/identity-screen.tsx');
  assert.match(pantalla, /dejarPedido\(\{ kind: 'join', userId: user\.id, destino: '\/mis-aulas' \}\)/, 'el código abre el ingreso de Mis aulas, como desde Inicio');
  assert.match(pantalla, /createDraft\(\);\s*dejarPedido\(\{ kind: 'draft', draft, userId: user\.id, destino: '\/mis-aulas' \}\)/, 'la primera aula abre el asistente con su borrador');
  assert.match(leer('apps/web/src/features/identity/styles/rediseno/acceso.css'), /\.fmr \.fmr-acceso-primeros \{/);
});

test('acceso: el error que es de un campo lo marca y lo une al aviso, sin repetir el texto', () => {
  const { invalidAccountField, validateAccountFields } = loadTsModule('apps/web/src/features/identity/api/account-client.ts');
  assert.deepEqual(invalidAccountField({ email: 'ada@example.test', password: 'corta' }), { field: 'password', text: 'La contraseña debe tener entre 16 y 128 caracteres.' });
  assert.deepEqual(invalidAccountField({ firstName: 'Ada', lastName: ' ' }), { field: 'lastName', text: 'Completá nombre y apellido, con hasta 80 caracteres cada uno.' });
  assert.equal(invalidAccountField({ email: 'ada@example.test', password: 'una contraseña larga de prueba' }), null);
  assert.equal(validateAccountFields({ email: '' }), 'Escribí tu correo electrónico.', 'el texto de siempre');

  const Forms = forms(), error = field => ({ error: true, text: 'x', field });
  const login = render(Forms, { ...base, view: 'sign-in', message: error('password') });
  assert.match(login, /<input[^>]*id="password"[^>]*aria-invalid="true" aria-describedby="acceso-aviso"/);
  assert.doesNotMatch(login, /<input[^>]*id="email"[^>]*aria-invalid/, 'el correo no se marca');
  const registro = render(Forms, { ...base, view: 'register', message: error('password') });
  assert.match(registro, /<input[^>]*id="password"[^>]*aria-invalid="true" aria-describedby="password-ayuda acceso-aviso"/, 'conserva su ayuda');
  assert.match(render(Forms, { ...base, view: 'register', message: error('firstName') }), /<input[^>]*id="firstName"[^>]*aria-invalid="true"/);
  const recuperar = render(Forms, { ...base, view: 'recover-password', hasToken: true, message: error('confirmPassword') });
  assert.match(recuperar, /<input[^>]*id="confirmPassword"[^>]*aria-invalid="true" aria-describedby="acceso-aviso"/);
  assert.doesNotMatch(render(Forms, { ...base, view: 'sign-in', message: { error: false, text: 'ok', field: 'password' } }), /aria-invalid/,
    'una confirmación no marca nada');

  const pantalla = leer('apps/web/src/screens/identity-screen.tsx');
  assert.match(pantalla, /id=\{entry \? ACCESS_NOTICE : undefined\}/, 'el aviso de acceso tiene el id que nombran los campos');
  assert.match(pantalla, /text: 'Las contraseñas nuevas deben coincidir\.', field: 'confirmPassword'/);
});

// ---------- Inicio ----------
test('Inicio del estudiante: devoluciones, abierto y Mi estudio, en ese orden; lo abierto vacío lleva a Foxy', () => {
  const fuente = leer('apps/web/src/features/home/inicio/InicioEstudiante.tsx');
  const orden = ['<DevolucionesNuevas', '<LoQueTenesAbierto', '{estudio}\n'].map(pieza => fuente.indexOf(pieza));
  assert.ok(orden.every(posicion => posicion > 0) && orden[0] < orden[1] && orden[1] < orden[2], `orden ${orden}`);

  const { LoQueTenesAbierto } = loadTsModule('apps/web/src/features/home/inicio/index.ts');
  const datos = participation => ({ version: 1, subjectId: 'a', generatedAt: '2026-12-05T13:30:00.000Z', timeZone: 'UTC', participation,
    memberships: { study: 1, teach: 0, archived: 0 }, setup: { drafts: 0, invitations: 0 },
    modules: { pending: { status: 'ready', items: [], totalItems: 0, nextCursor: null } } });
  const vacio = LoQueTenesAbierto({ data: datos('study'), onAction() {}, onList() {} });
  const estado = descendants(vacio, node => node.type?.name === 'EstadoVacio')[0];
  assert.equal(estado.props.foxy, 'exito');
  assert.equal(estado.props.titulo, 'No te queda nada por entregar');
  assert.match(renderToStaticMarkup(vacio), /<div class="fmr-estado"><img src="\/rediseno\/foxy-exito\.webp"/);
  assert.equal(descendants(LoQueTenesAbierto({ data: datos('none'), onAction() {}, onList() {} }), node => node.type?.name === 'EstadoVacio')[0].props.titulo,
    'Todavía no hay actividades');
});

test('«Cómo sigue»: tres paradas unidas por el sendero punteado; en celular, una debajo de otra', () => {
  const css = sinComentarios(leer('apps/shared-ui/rediseno/inicio.css'));
  assert.match(css, /\.fmr \.fmr-inicio-pasos \{ display: grid; grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/);
  assert.match(css, /\.fmr \.fmr-inicio-pasos li::after \{[^}]*border-top: 3px dotted var\(--fmr-sendero\);/);
  assert.match(css, /\.fmr \.fmr-inicio-pasos li:last-child::after \{ display: none; \}/);
  assert.match(css, /\.fmr \.fmr-inicio-pasos b \{[^}]*box-shadow: inset 0 0 0 3px var\(--fmr-sendero\);/);
  assert.match(css, /@media \(max-width: 700px\) \{\s*\.fmr \.fmr-inicio-pasos \{ grid-template-columns: 1fr;/);
});

// ---------- Agenda ----------
const ORIGINALES = { CLASS: 'BLUE', MEETING: 'PURPLE', ACTIVITY: 'GREEN', EVALUATION: 'RED', STUDY: 'PINK', REMINDER: 'YELLOW', OTHER: 'GRAPHITE', DEADLINE: 'ORANGE' };
function navegador(inicial) {
  const datos = new Map(Object.entries(inicial)), antes = globalThis.window;
  globalThis.window = Object.assign(new EventTarget(), { localStorage: {
    getItem: clave => datos.get(clave) ?? null, setItem: (clave, valor) => datos.set(clave, String(valor)), removeItem: clave => datos.delete(clave) } });
  return { datos, cerrar() { if (antes === undefined) delete globalThis.window; else globalThis.window = antes; } };
}

test('colores: cada círculo lleva el tilde, sin la «A»; «Automático» queda primero y separado', () => {
  const { CamposEvento } = loadTsModule('apps/web/src/features/agenda/event-editor/CamposEvento.tsx');
  const { eventDraft } = loadTsModule('apps/web/src/features/agenda/index.ts');
  const html = render(CamposEvento, { draft: eventDraft(undefined, '2026-10-27', zone), issues: [], onChange() {} });
  const circulos = [...html.matchAll(/<label class="fmr-ag-color [^"]+"[^>]*>(.*?)<\/label>/g)].map(match => match[1]);
  assert.equal(circulos.length, 8, '«Automático» y siete colores, como hoy');
  assert.ok(circulos.every(circulo => /<i aria-hidden="true"><svg/.test(circulo)), 'cada uno con su tilde');
  assert.doesNotMatch(html, />A<\/i>/);
  const css = sinComentarios(leer('apps/web/src/features/agenda/styles/rediseno/agenda.css'));
  assert.match(css, /\.fmr \.fmr-ag-color i \{[^}]*transform: scale\(0\);/);
  assert.match(css, /\.fmr \.fmr-ag-color:has\(input:checked\) i \{ transform: scale\(1\); \}/);
  assert.match(css, /\.fmr \.fmr-ag-color:has\(input\[value="AUTO"\]\)::after \{/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.fmr \.fmr-ag-color i \{ transition: none; \} \}/);
});

test('«Volver a los colores originales» avisa con «Deshacer», que repone los de antes (AG-5, en el navegador)', async () => {
  const CLAVE = 'foxmind.agenda.coloresPorTipo', nav = navegador({ [CLAVE]: '{"CLASS":"RED"}' }), avisos = [];
  try {
    const ui = componentWithPorts('apps/shared-ui/rediseno/index.ts', {});
    const { ColoresAgenda } = componentWithPorts('apps/web/src/features/agenda/calendar/ColoresAgenda.tsx', {
      '../../../../../shared-ui/rediseno/index.ts': { ...ui, useAvisosSiHay: () => aviso => avisos.push(aviso) },
    });
    const view = hookView(ColoresAgenda, { colores: { ...ORIGINALES, CLASS: 'RED' }, onClose() {} });
    await view.flush();
    try {
      descendants(view.tree, node => node.type?.name === 'Boton' && [].concat(node.props.children).includes('Volver a los colores originales'))[0].props.onClick();
      await view.flush();
      assert.equal(nav.datos.has(CLAVE), false, 'vuelve a los originales');
      assert.equal(avisos.length, 1);
      assert.equal(avisos[0].titulo, 'Volviste a los colores originales');
      assert.equal(avisos[0].accion.label, 'Deshacer');
      assert.doesNotMatch(renderToStaticMarkup(view.tree), /Volviste a los colores originales/, 'con el aviso común no se repite en la página');
      avisos[0].accion.fn();
      assert.deepEqual(JSON.parse(nav.datos.get(CLAVE)), { CLASS: 'RED' }, '«Deshacer» repone los colores de antes');
    } finally { view.close(); }
  } finally { nav.cerrar(); }
});

test('evento creado: el aviso dice qué y cuándo, y «Ver el día» abre ese día', async () => {
  const avisos = [], ui = componentWithPorts('apps/shared-ui/rediseno/index.ts', {});
  const { AgendaRediseno } = componentWithPorts('apps/web/src/features/agenda/calendar/AgendaRediseno.tsx', {
    '../../../../../shared-ui/rediseno/index.ts': { ...ui, useAvisosSiHay: () => aviso => avisos.push(aviso) },
  });
  const hoy = '2026-10-27T12:00:00.000Z';
  const api = { async list() { return { serverTime: hoy, items: [], nextCursor: null }; }, async upcoming() { return []; },
    async get() { assert.fail('get'); }, async open(value) { return value; }, async put() { assert.fail('put'); } };
  const antes = { window: globalThis.window, storage: globalThis.sessionStorage, now: Date.now };
  globalThis.window = new EventTarget();
  globalThis.sessionStorage = { getItem: () => JSON.stringify({ month: '2026-10', day: '2026-10-27', zone }), setItem() {} };
  Date.now = () => Date.parse(hoy);
  const view = hookView(AgendaRediseno, { api, onOpen() {} });
  const pieza = nombre => descendants(view.tree, node => node.type?.name === nombre)[0];
  const crear = async () => {
    descendants(view.tree, node => node.type?.name === 'Boton' && texto(node.props.children) === 'Crear evento')[0].props.onClick();
    await view.flush();
  };
  try {
    await view.flush();
    await crear();
    const evento = privateEvent({ title: 'Reunión de padres', schedule: { kind: 'ALL_DAY', startDate: '2026-10-29', endDateExclusive: '2026-10-30' } });
    pieza('EditorEvento').props.onSaved({ kind: 'saved', mode: 'created', event: evento });
    await view.flush();
    assert.equal(avisos.length, 1);
    assert.equal(avisos[0].titulo, 'Evento creado.');
    assert.equal(avisos[0].texto, 'Reunión de padres · jueves, 29 de octubre');
    assert.equal(avisos[0].accion.label, 'Ver el día');
    avisos[0].accion.fn();
    await view.flush();
    assert.equal(pieza('DiaCompleto')?.props.day, '2026-10-29', 'abre el día del evento');
    pieza('DiaCompleto').props.onCerrar();
    await view.flush();
    await crear();
    pieza('EditorEvento').props.onSaved({ kind: 'saved', mode: 'created', event: privateEvent({ repeat: { kind: 'WEEKLY', untilDate: '2026-12-01' } }) });
    await view.flush();
    assert.equal(avisos[1].accion.label, 'Ver inicio de la serie', 'una serie conserva su acción');
  } finally { view.close(); globalThis.window = antes.window; globalThis.sessionStorage = antes.storage; Date.now = antes.now; }
});

// ---------- Perfil ----------
test('saldo del perfil: un resumen con el porcentaje y la renovación; el detalle es el panel del menú', () => {
  const { SaldoPerfil } = loadTsModule('apps/web/src/features/identity/profile/saldo-perfil.tsx');
  const snapshot = { subjectId: 'cuenta', limitMicrousd: 1000, consumedMicrousd: 850, reservedMicrousd: 0, remainingMicrousd: 150,
    periodStart: '2026-12-01T03:00:00.000Z', renewsAt: '2027-01-01T03:00:00.000Z', tools: [] };
  let abierto = 0;
  const resumen = SaldoPerfil({ estado: { snapshot, connected: true }, nombreHerramienta: c => c, onVerDetalle: () => { abierto++; } });
  assert.equal(descendants(resumen, node => node.type?.name === 'DetalleSaldoIA').length, 0, 'sin el detalle en la página');
  const html = renderToStaticMarkup(resumen);
  assert.match(html, /<b>85 %<\/b><span>usado este mes<\/span>/);
  assert.match(html, /class="fmr-saldo-barra fmr-saldo-barra-gruesa fmr-saldo-alta" role="progressbar" aria-label="Saldo de IA usado"[^>]*aria-valuenow="85"/);
  assert.match(html, /Se renueva el 1 de enero, a medianoche de Buenos Aires\./);
  descendants(resumen, node => node.type === 'button' && texto(node) === 'Ver en qué lo usé')[0].props.onClick();
  assert.equal(abierto, 1);
  assert.equal(descendants(SaldoPerfil({ estado: { snapshot: null, connected: false }, nombreHerramienta: c => c, onVerDetalle() {} }), node => node.type === 'button').length, 0,
    'sin saldo no hay detalle que abrir');
  assert.match(leer('apps/web/src/screens/identity-screen.tsx'), /onVerDetalle=\{compartido\?\.ver\}/, 'abre el mismo panel que el menú');
});

// ---------- CSS sin consumidores ----------
test('se retiraron las hojas y reglas que ninguna pantalla usaba', () => {
  for (const hoja of ['apps/web/src/features/study/ui/study.module.css', 'apps/shared-ui/rediseno/heredado-aula-actividades.css'])
    assert.equal(fs.existsSync(hoja), false, hoja);
  assert.doesNotMatch(leer('apps/web/src/application/shell/styles/product.css'), /heredado-aula-actividades/);
  const foxy = sinComentarios(leer('apps/web/src/features/foxy/workspace/foxy-workspace.module.css'));
  assert.doesNotMatch(foxy, /\.workspace(?![\w-])/, 'ningún componente usa la clase .workspace');
  for (const clase of ['tool', 'editor', 'partialText', 'visualPreview']) assert.match(foxy, new RegExp(`\\.${clase}(?![\\w-])`), clase);
});

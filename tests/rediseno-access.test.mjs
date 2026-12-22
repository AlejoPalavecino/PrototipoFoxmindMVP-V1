import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { appStylesheets } from './helpers/global-style-fixture.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

// Corte 2 del rediseño, Acceso (odd/tasks/rediseno-acceso.md). Cambia cómo se ven las pantallas de entrada;
// las rutas, los campos, los textos de los botones y las reglas de la cuenta son los vigentes.
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));
const router = pathname => ({ 'next/router': { useRouter: () => ({ pathname, isReady: true, query: {}, push: async () => true, events: { on() {}, off() {} } }) } });
const screen = () => loadTsModule('apps/web/src/screens/identity-screen.tsx', { stubs: router('/sign-in') }).AccountScreen;
const forms = () => loadTsModule('apps/web/src/features/identity/authentication/account-flow-forms.tsx').AccountFlowForms;
const textOf = node => node == null || typeof node === 'boolean' ? '' : typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(textOf).join('') : textOf(node.props?.children);
const ENTRY = ['sign-in', 'register', 'verify-email', 'recover-password', 'cancel-account-deletion'];
const user = { id: 'u', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.test', emailVerified: false, accountRole: 'student' };
const base = { session: { authenticated: false }, verified: false, classroomNext: null, nextAccountHref: target => `/${target}?next=%2Fagenda`,
  locked: false, busy: false, hasToken: false, submit: () => () => {}, signOut: null, load: async () => {}, action: async () => {} };
const names = html => [...html.matchAll(/<input[^>]* name="([^"]+)"/g)].map(match => match[1]).sort();

test('armazón: toda ruta usa el rediseño, también las que antes quedaban en el tema anterior (16a)', () => {
  const shell = pathname => render(loadTsModule('apps/web/src/application/shell/ApplicationShell.tsx', { stubs: router(pathname) }).ApplicationShell, { children: 'x' });
  for (const path of ['/', ...ENTRY.map(view => `/${view}`), '/notificaciones', '/inicio', '/mis-aulas', '/aulas/[id]/[[...seccion]]', '/profile', '/foxy-ai', '/_error'])
    assert.equal(shell(path), '<div class="fmr">x</div>', path);
});

for (const view of ENTRY) test(`acceso ${view}: marco nuevo con el título, la región y el salto al contenido vigentes`, () => {
  const { accountContent } = loadTsModule('apps/web/src/features/identity/model/account-view.ts');
  const html = render(screen(), { view });
  const title = accountContent[view].title;
  assert.match(html, /<a class="skip-link" href="#main">/);
  assert.match(html, /<div class="fmr-acceso">/);
  assert.match(html, new RegExp(`<main id="main"[^>]*>[\\s\\S]*<section class="fmr-acceso-caja" aria-label="${title}" aria-busy="true"><h1>${title}</h1>`));
  assert.match(html, /<aside class="fmr-acceso-lado fmr-oscuro">/);
  assert.equal((html.match(/<a class="fmr-acceso-logo[^"]*" href="\/sign-in">/g) ?? []).length, 2, 'el logo vuelve a iniciar sesión, en la columna y en el celular');
  assert.match(html, /<img class="fmr-acceso-foxy" src="\/rediseno\/foxy-[a-z]+\.webp" alt=""/);
  assert.match(html, /role="status"[^>]*>Cargando tu cuenta…/);
  assert.equal((html.match(/<h1/g) ?? []).length, 1);
  assert.doesNotMatch(html, /xp-auth|entry-page|data-scene|foxy-saludo|fm3d|button-primary/);
});

test('Mi perfil ya usa el rediseño (13b): mientras comprueba la sesión no muestra el menú ni el tema anterior', () => {
  const html = render(screen(), { view: 'profile' });
  assert.match(html, /<main id="profile-main" class="fmr-pf-pantalla" tabindex="-1" aria-busy="true"><header class="fmr-pf-cab"><h1>Mi perfil<\/h1>/i);
  assert.match(html, /Cargando tu cuenta…/);
  assert.doesNotMatch(html, /entry-page|parity-account|fm3d|skip-link/);
});

test('iniciar sesión: mismos campos y enlaces, con los controles del rediseño', () => {
  const html = render(forms(), { ...base, view: 'sign-in' });
  assert.deepEqual(names(html), ['email', 'password']);
  assert.match(html, /<form noValidate=""><fieldset>/);
  assert.match(html, /<label for="email">Correo electrónico<\/label><input[^>]*autoComplete="username"[^>]*id="email" class="fmr-entrada"/);
  assert.match(html, /<label for="password">Contraseña<\/label>[\s\S]*autoComplete="current-password"[\s\S]*aria-label="Mostrar contraseña"/);
  assert.match(html, /<button type="button" class="fmr-enlace" aria-haspopup="dialog">Olvidé mi contraseña<\/button>/);
  assert.doesNotMatch(html, /<dialog/, 'la recuperación sólo se dibuja cuando se pide');
  assert.match(html, /<button type="submit" class="fmr-btn fmr-btn-primario fmr-btn-gr fmr-btn-ancho">Iniciar sesión/);
  assert.match(html, /¿Todavía no tenés cuenta\? <a class="fmr-enlace" href="\/register\?next=%2Fagenda">Crear cuenta<\/a>/);
  assert.doesNotMatch(html, /Recordarme/, 'AC-3 sigue abierta: no hay sesión recordada');
  const open = render(forms(), { ...base, view: 'sign-in', session: { authenticated: true, user }, user, busy: true, locked: true });
  assert.match(open, /Ya tenés una sesión abierta\. <a class="fmr-enlace" href="\/verify-email\?next=%2Fagenda">Continuar con mi cuenta<\/a>/);
  assert.match(open, /<fieldset disabled="">[\s\S]*aria-busy="true">Iniciando sesión…/);
});

function registerView(overrides = {}) {
  const { RegisterForm } = loadTsModule('apps/web/src/features/identity/authentication/register-form.tsx');
  const calls = [];
  const props = { locked: false, busy: false, message: undefined, nextAccountHref: target => `/${target}`,
    submit: (path, success) => event => { calls.push({ path, success, event }); }, ...overrides };
  return { view: hookView(RegisterForm, props), props, calls };
}
const roleControl = tree => descendants(tree, node => node.props?.name === 'accountRole')[0];
const event = fields => ({ preventDefault() { this.prevented = true; }, currentTarget: { fields, querySelectorAll: () => [] } });

test('registro: una sola pantalla con el rol, los dos nombres, el correo y la contraseña', () => {
  const html = render(forms(), { ...base, view: 'register' });
  assert.deepEqual(names(html), ['accountRole', 'accountRole', 'email', 'firstName', 'lastName', 'password']);
  assert.doesNotMatch(html, /Continuar|Volver|xp-|checked=""/, 'no hay pasos intermedios ni rol elegido de antemano');
  for (const [value, label] of [['teacher', 'Docente'], ['student', 'Estudiante']])
    assert.match(html, new RegExp(`<input type="radio" id="account-role-${value}" aria-label="${label}" aria-describedby="account-role-${value}-desc" name="accountRole" value="${value}"/>`));
  assert.match(html, /<legend>¿Cómo vas a usar FoxMind\?<\/legend>/);
  assert.match(html, /No vas a poder cambiar el rol después\./);
  assert.match(html, /id="password-ayuda"><span class="fmr-regla">Entre (?:<!-- -->)?16(?:<!-- -->)? y (?:<!-- -->)?128(?:<!-- -->)? caracteres\.(?:<!-- -->)? (?:<!-- -->)?Podés usar espacios y cualquier idioma\./);
  assert.match(html, /autoComplete="given-name"[\s\S]*autoComplete="family-name"[\s\S]*autoComplete="email"[\s\S]*autoComplete="new-password"/);
  assert.match(html, /<button type="submit" class="fmr-btn fmr-btn-primario fmr-btn-gr fmr-btn-ancho">Crear cuenta<\/button>/);
  assert.match(html, /¿Ya tenés cuenta\? <a class="fmr-enlace" href="\/sign-in\?next=%2Fagenda">Iniciar sesión<\/a>/);
  assert.doesNotMatch(html, /13 años|términos|privacidad|Alumno/i, 'AC-5 y AC-6 siguen abiertas');
});

test('registro: sin rol no envía y avisa; con rol usa el envío vigente y muestra «Revisá tu correo»', async () => {
  const { view, props, calls } = registerView();
  const previous = globalThis.FormData;
  globalThis.FormData = class { constructor(form) { return Object.entries(form.fields); } };
  try {
    await view.flush();
    const form = () => descendants(view.tree, node => node.type === 'form')[0];
    const blocked = event({});
    form().props.onSubmit(blocked); await view.flush();
    assert.equal(calls.length, 0); assert.equal(blocked.prevented, true);
    assert.equal(roleControl(view.tree).props.error, 'Elegí si tu cuenta es docente o estudiante.', 'el error marca las tarjetas');

    roleControl(view.tree).props.onChange('teacher'); await view.flush();
    assert.equal(roleControl(view.tree).props.value, 'teacher');
    assert.equal(roleControl(view.tree).props.error, undefined);
    props.message = { error: false, text: 'Si los datos son válidos para crear una cuenta, vas a recibir un correo de verificación.' };
    form().props.onSubmit(event({ accountRole: 'teacher', firstName: 'Ada', lastName: 'Lovelace', email: ' ada@example.test ', password: 'una contraseña larga de prueba' })); await view.flush();
    assert.deepEqual(calls.map(call => call.path), ['/auth/register']);
    const sent = textOf(view.tree);
    assert.match(sent, /Revisá tu correo/); assert.match(sent, /ada@example\.test/); assert.match(sent, /vas a recibir un correo de verificación/);
    assert.equal(descendants(view.tree, node => node.type === 'form').length, 0, 'el formulario se reemplaza por el aviso');
    assert.equal(descendants(view.tree, node => node.props?.id === 'register-sent-title')[0].props.tabIndex, -1, 'el título nuevo recibe el foco');
  } finally { globalThis.FormData = previous; view.close(); }
});

test('verificación: los cuatro estados conservan sus textos, botones y destinos', () => {
  const Forms = forms(), view = 'verify-email';
  const token = render(Forms, { ...base, view, hasToken: true });
  assert.match(token, /<h2>Confirmá tu dirección<\/h2>[\s\S]*<button type="submit" class="fmr-btn fmr-btn-primario fmr-btn-gr fmr-btn-ancho">Confirmar verificación<\/button>/);
  const pending = render(Forms, { ...base, view, session: { authenticated: true, user }, user, signOut: React.createElement('button', null, 'Cerrar sesión') });
  assert.match(pending, /<h2>Revisá tu correo<\/h2>[\s\S]*<strong>ada@example\.test<\/strong>/);
  for (const label of ['Reenviar correo', 'Actualizar estado', 'Cerrar sesión']) assert.match(pending, new RegExp(`<button[^>]*>${label}</button>`));
  const done = { ...base, view, verified: true, session: { authenticated: true, user: { ...user, emailVerified: true } }, user: { ...user, emailVerified: true } };
  const student = render(Forms, done);
  const { welcomeContent } = loadTsModule('apps/web/src/features/identity/model/account-view.ts');
  assert.doesNotMatch(student, /Tu cuenta está lista|verificado/, 'el título y el texto van una sola vez, en el marco');
  assert.equal(welcomeContent({ ...user, accountRole: 'student' }, null).title, 'Tu cuenta está lista, Ada');
  assert.match(welcomeContent({ ...user, accountRole: 'student' }, null).description, /^Si tu docente te pasó un código/);
  assert.match(student, /href="\/inicio">Ir a Inicio<\/a>/);
  const teacher = { ...user, emailVerified: true, accountRole: 'teacher' };
  assert.match(welcomeContent(teacher, null).description, /^Lo primero es armar un aula/);
  assert.match(render(Forms, { ...done, session: { authenticated: true, user: teacher }, user: teacher }), /fmr-btn-primario fmr-btn-gr fmr-btn-ancho" href="\/inicio">Ir a Inicio/, 'sin pasos, Inicio es el principal');
  assert.match(render(Forms, { ...done, classroomNext: '/mis-aulas?invitacion=x' }), /href="\/mis-aulas\?invitacion=x">Ir a Mis Aulas<\/a>/);
  assert.match(render(Forms, { ...done, classroomNext: '/profile' }), /href="\/profile">Ir a Mi perfil<\/a>/);
  const anonymous = render(Forms, { ...base, view });
  assert.match(anonymous, /Abrí el enlace original del correo/);
  assert.match(anonymous, /href="\/sign-in\?next=%2Fagenda">Iniciar sesión<\/a>[\s\S]*href="\/register\?next=%2Fagenda">Crear cuenta<\/a>/);
  const confirmada = render(Forms, { ...base, view, message: { error: false, text: 'ok' } });
  assert.match(confirmada, />Iniciar sesión<\/a>/); assert.doesNotMatch(confirmada, /Crear cuenta|Abrí el enlace/, 'ya tiene cuenta verificada: sólo falta entrar');
  assert.deepEqual(welcomeContent(undefined, null), { title: 'Tu cuenta está lista', description: 'Iniciá sesión: en Inicio te mostramos por dónde empezar.' });
  assert.equal(welcomeContent(undefined, '/agenda').description, 'Iniciá sesión para seguir con lo que ibas a hacer.');
  assert.doesNotMatch(token + pending + anonymous, /código de 6 dígitos|Revisa tu correo/, 'AC-2: la verificación sigue siendo por enlace');
});

test('recuperación: «Olvidé mi contraseña» abre un diálogo con el mismo pedido y su respuesta adentro', async () => {
  const status = React.createElement('div', { role: 'status' }, 'respuesta genérica');
  const html = render(forms(), { ...base, view: 'sign-in', recovering: true, recoveryStatus: status, onRecovering: () => {} });
  const dialog = html.slice(html.indexOf('<dialog'), html.indexOf('</dialog>'));
  assert.match(dialog, /^<dialog class="fmr-dialogo" aria-labelledby="[^"]+">[\s\S]*<h2 id="[^"]+">Recuperá tu acceso<\/h2><p>Te mandamos un enlace para elegir una contraseña nueva\.<\/p>/);
  assert.match(dialog, /<div role="status">respuesta genérica<\/div><form noValidate="">/, 'la respuesta y la espera se ven dentro del diálogo');
  assert.match(dialog, /<label for="recoveryEmail">Correo de tu cuenta<\/label><input[^>]*autoComplete="email"[^>]*id="recoveryEmail"/);
  assert.match(dialog, />Enviar enlace de recuperación<\/button>/);
  assert.deepEqual(names(dialog), ['email']);
  const { RecoveryDialog } = loadTsModule('apps/web/src/features/identity/authentication/recovery-dialog.tsx');
  const calls = [], closed = [];
  const view = hookView(RecoveryDialog, { locked: false, busy: false, status: null, onClose: () => closed.push(true),
    submit: (path, success) => event => calls.push({ path, success, event }) });
  try {
    await view.flush();
    descendants(view.tree, node => node.type === 'form')[0].props.onSubmit({});
    assert.equal(calls[0].path, '/auth/password-recovery/request');
    assert.match(calls[0].success, /^Si existe una cuenta con ese correo/);
    descendants(view.tree, node => typeof node.props?.onClick === 'function' && textOf(node) === 'Cancelar')[0].props.onClick();
    assert.deepEqual(closed, [true]);
  } finally { view.close(); }
});

test('/forgot-password lleva a iniciar sesión con la recuperación abierta y conserva sólo un destino seguro', async () => {
  const { getServerSideProps } = loadTsModule('apps/web/pages/forgot-password.tsx');
  const headers = {};
  const go = query => getServerSideProps({ query, res: { setHeader: (name, value) => { headers[name] = value; } } });
  assert.deepEqual(await go({}), { redirect: { destination: '/sign-in?recuperar=1', permanent: false } });
  assert.deepEqual(await go({ next: '/agenda' }), { redirect: { destination: '/sign-in?recuperar=1&next=%2Fagenda', permanent: false } });
  assert.deepEqual(await go({ next: 'https://otro.example/' }), { redirect: { destination: '/sign-in?recuperar=1', permanent: false } });
  assert.equal(headers['Cache-Control'], 'no-store');
  assert.equal(headers['Referrer-Policy'], 'no-referrer');
});

test('nueva contraseña y cancelación del borrado: mismos campos, textos y enlaces', () => {
  const Forms = forms();
  const recover = render(Forms, { ...base, view: 'recover-password', hasToken: true });
  assert.deepEqual(names(recover), ['confirmPassword', 'newPassword']);
  assert.match(recover, /<label for="newPassword">Nueva contraseña<\/label>[\s\S]*<label for="confirmPassword">Repetir contraseña<\/label>[\s\S]*>Confirmar nueva contraseña<\/button>/);
  assert.equal((recover.match(/Entre 16 y 128 caracteres/g) ?? []).length, 1, 'la ayuda va en la contraseña nueva, no en la repetición');
  assert.equal((recover.match(/data-password-field="true"/g) ?? []).length, 2, 'la pantalla borra las dos contraseñas después de enviar');
  const stale = render(Forms, { ...base, view: 'recover-password' });
  assert.match(stale, /abrí el enlace original del correo/); assert.deepEqual(names(stale), []);
  assert.match(stale, /href="\/sign-in">Iniciar sesión<\/a>[\s\S]*href="\/sign-in\?recuperar=1">Solicitar otro enlace<\/a>/);
  const cancel = render(Forms, { ...base, view: 'cancel-account-deletion', hasToken: true });
  assert.match(cancel, />Cancelar la eliminación<\/button>[\s\S]*href="\/sign-in">Iniciar sesión<\/a>/);
  assert.match(render(Forms, { ...base, view: 'cancel-account-deletion' }), /Para cancelar la eliminación, abrí el enlace original/);
  assert.doesNotMatch(render(Forms, { ...base, view: 'cancel-account-deletion', message: { error: false, text: 'ok' } }), /abrí el enlace original/);
});

test('estilos: la hoja de acceso sigue las reglas de la capa y el diseño anterior se retira', () => {
  const sheets = appStylesheets().map(file => file.replaceAll('\\', '/'));
  const sheet = sheets.findIndex(file => file.endsWith('/features/identity/styles/rediseno/acceso.css'));
  assert.ok(sheet > sheets.findIndex(file => file.endsWith('/shared-ui/rediseno/componentes.css')), 'carga después de los componentes compartidos');
  assert.ok(sheets.at(-1).includes('/rediseno/'), 'la última hoja de la cascada es del rediseño');
  const css = readFileSync(sheets[sheet], 'utf8');
  assert.match(css, /@media \(max-width: 900px\)[^{]*\{[\s\S]*\.fmr \.fmr-acceso-lado \{ display: none; \}/, 'en pantallas angostas queda sólo el formulario');
  assert.equal(sheets.some(file => file.endsWith('expedition-auth.css')), false);
  assert.doesNotMatch(readFileSync(sheets.at(-1), 'utf8'), /xp-auth/);
  assert.equal(loadTsModule('apps/web/src/features/identity/model/account-view.ts').accountContent['forgot-password'], undefined, 'la recuperación ya no es una pantalla');
  for (const gone of ['apps/web/src/features/identity/authentication/register-steps.tsx', 'apps/web/src/features/identity/styles/expedition-auth.css'])
    assert.equal(existsSync(gone), false, gone);
  assert.equal(loadTsModule('apps/web/src/features/identity/model/account-view.ts').accountScene, undefined);
});

test('la contraseña nueva dice cuánto falta y se tilda al cumplir la regla de 16 a 128', async () => {
  const { CampoClaveNueva } = loadTsModule('apps/web/src/features/identity/authentication/campo-clave-nueva.tsx');
  const view = hookView(CampoClaveNueva, { id: 'password', name: 'password', label: 'Contraseña' });
  const escribir = async value => { view.tree.props.onChange({ target: { value } }); await view.flush(); return view.tree.props.ayuda; };
  try {
    await view.flush();
    assert.equal(view.tree.props.password, true);
    assert.equal(view.tree.props.autoComplete, 'new-password');
    const corta = await escribir('a'.repeat(15));
    assert.equal(corta.props['data-ok'], undefined);
    assert.match(textOf(corta), /Te faltan 1\./);
    assert.equal((await escribir('ñ'.repeat(16))).props['data-ok'], true);
    assert.match(textOf(await escribir('a'.repeat(130))), /Te sobran 2\./);
  } finally { view.close(); }
});

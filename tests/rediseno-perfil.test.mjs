import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

// Corte 13, parte 13b (odd/tasks/rediseno-notificaciones-perfil.md): Mi perfil y Configuración en una sola pantalla con el diseño nuevo.
const { AccountProfile } = loadTsModule('apps/web/src/features/identity/profile/account-profile.tsx');
const { AccountSettings } = loadTsModule('apps/web/src/features/identity/settings/account-settings.tsx');
const { SaldoPerfil } = loadTsModule('apps/web/src/features/identity/profile/saldo-perfil.tsx');
const { ACCOUNT_AVATARS } = loadTsModule('src/core/domain/identity/account-avatar.ts');
const text = node => typeof node === 'string' || typeof node === 'number' ? String(node)
  : Array.isArray(node) ? node.map(text).join('') : node?.props ? text(node.props.children) : '';
const campos = arbol => descendants(arbol, n => n.type?.name === 'Campo');
const boton = (arbol, nombre) => descendants(arbol, n => n.type === 'button' && text(n) === nombre)[0];
const perfil = { id: 'cuenta', firstName: 'Ana', lastName: 'Pérez', email: 'ana@example.test', accountRole: 'teacher', avatarKey: 'initials', emailVerified: true };

test('tus datos: nombre y apellido separados (AC-4, PE-5), correo sólo de lectura (PE-1) y validación antes de pedir el cambio', async () => {
  const pedidos = [];
  const vista = hookView(AccountProfile, { profile: perfil, firstName: '', lastName: 'Pérez', locked: false, busy: false,
    onFirstName() {}, onLastName() {}, submit: (...config) => () => pedidos.push(config) });
  try {
    await vista.flush();
    const tarjeta = descendants(vista.tree, n => n.props?.['aria-label'] === 'Vista previa de tu perfil')[0];
    assert.match(text(tarjeta), /Pérez/);
    assert.match(text(tarjeta), /Docente · ana@example\.test/);
    assert.deepEqual(campos(vista.tree).map(n => [n.props.id, n.props.label]),
      [['firstName', 'Nombre'], ['lastName', 'Apellido'], ['profile-email', 'Correo electrónico']]);
    const correo = campos(vista.tree)[2];
    assert.equal(correo.props.readOnly, true);
    assert.equal(correo.props.name, undefined, 'el correo no viaja en el formulario');
    assert.equal(descendants(vista.tree, n => n.type === 'input' && n.props.type === 'file').length, 0, 'sin subir imágenes (PE-2)');
    assert.equal(descendants(vista.tree, n => n.props?.id === 'profile-role').length, 0, 'el rol se lee en la tarjeta, no es un campo');
    descendants(vista.tree, n => n.type === 'form')[0].props.onSubmit({ preventDefault() {} });
    await vista.flush();
    assert.deepEqual(pedidos, [], 'un nombre vacío no llega a la API');
    assert.equal(campos(vista.tree)[0].props.error, 'Completá tu nombre.');
    assert.equal(campos(vista.tree)[1].props.error, undefined);
  } finally { vista.close(); }
});

test('avatar: el diálogo ofrece sólo el catálogo y el pie confirma o cancela (PE-2)', async () => {
  const vista = hookView(AccountProfile, { profile: perfil, firstName: 'Ana', lastName: 'Pérez', locked: false, busy: false,
    onFirstName() {}, onLastName() {}, submit: () => () => {} });
  try {
    await vista.flush();
    const abrir = boton(vista.tree, 'Cambiar avatar');
    assert.equal(abrir.props['aria-haspopup'], 'dialog');
    abrir.props.onClick(); await vista.flush();
    const dialogo = descendants(vista.tree, n => n.type?.name === 'Dialogo')[0];
    assert.equal(dialogo.props.titulo, 'Elegí tu avatar');
    assert.deepEqual(descendants(dialogo, n => n.type === 'input' && n.props.type === 'radio').map(n => n.props.value), ACCOUNT_AVATARS.map(a => a.key));
    assert.deepEqual(descendants(dialogo.props.pie, n => n.type === 'button').map(text), ['Cancelar', 'Usar este avatar']);
  } finally { vista.close(); }
});

test('contraseña y cuenta: las reglas vigentes, la sesión y la eliminación en un diálogo sólo con la bandera (PE-6)', () => {
  const salir = React.createElement('button', null, 'Cerrar sesión');
  const base = { user: perfil, locked: false, busy: false, submit: () => () => {}, signOut: salir };
  const sin = AccountSettings(base);
  assert.deepEqual(campos(sin).map(n => [n.props.name, n.props.autoComplete]),
    [['currentPassword', 'current-password'], ['newPassword', 'new-password'], ['confirmPassword', 'new-password']]);
  assert.match(campos(sin)[1].props.ayuda, /Entre 16 y 128 caracteres/);
  assert.ok(descendants(sin, n => n === salir).length, 'cerrar sesión vive en «Tu cuenta»');
  assert.equal(descendants(sin, n => n.type?.name === 'AccountDeletion').length, 0, 'sin la bandera no se ofrece');
  const aviso = React.createElement('div', { role: 'alert' }, 'Contraseña incorrecta.');
  const con = AccountSettings({ ...base, accountDeletion: true, deletionOpen: true, aviso });
  const fila = descendants(con, n => n.type?.name === 'AccountDeletion')[0];
  const abierto = fila.type(fila.props);
  const dialogo = descendants(abierto, n => n.type?.name === 'Dialogo')[0];
  assert.equal(dialogo.props.titulo, '¿Eliminar tu cuenta?');
  assert.ok(descendants(dialogo, n => n === aviso).length, 'la respuesta de la API se ve dentro del diálogo');
  assert.deepEqual(campos(dialogo).map(n => n.props.name), ['password', 'confirmation']);
  assert.match(text(dialogo), /se elimina a los 14 días/);
  assert.match(text(dialogo), /archivalas antes/);
  const enviar = descendants(dialogo.props.pie, n => n.type === 'button' && n.props.type === 'submit')[0];
  assert.equal(enviar.props.form, 'account-deletion-form');
  assert.equal(text(enviar), 'Eliminar mi cuenta');
});

test('saldo de IA: el mismo dato que el menú, sin prometer nada sobre el tope (D-P7)', () => {
  const snapshot = { subjectId: 'cuenta', limitMicrousd: 1000, consumedMicrousd: 300, reservedMicrousd: 0, remainingMicrousd: 700,
    periodStart: '2026-12-01T03:00:00.000Z', renewsAt: '2027-01-01T03:00:00.000Z', tools: [] };
  const con = SaldoPerfil({ estado: { snapshot, connected: true }, nombreHerramienta: c => c });
  assert.equal(text(descendants(con, n => n.type === 'h2')[0]), 'Saldo de IA');
  assert.match(text(con), /Se renueva el 1 de enero, a medianoche de Buenos Aires\./);
  assert.equal(descendants(con, n => n.type?.name === 'DetalleSaldoIA')[0].props.s, snapshot);
  assert.doesNotMatch(text(con), /tope diario|sin tope/i);
  assert.match(text(SaldoPerfil({ estado: { snapshot: null, connected: false }, nombreHerramienta: c => c })), /Estamos actualizando tu saldo\./);
  assert.match(text(SaldoPerfil({ estado: { snapshot: null, connected: false, unavailable: true }, nombreHerramienta: c => c })), /No pudimos consultar tu saldo/);
});

test('una sola pantalla: /profile dentro del armazón y /settings redirige desde el servidor (PE-3)', async () => {
  const { usaRediseno } = loadTsModule('apps/web/src/application/shell/rediseno-routes.ts');
  assert.equal(usaRediseno('/profile'), true);
  const pantalla = fs.readFileSync('apps/web/src/screens/identity-screen.tsx', 'utf8');
  assert.match(pantalla, /<ArmazonRediseno key=\{user\.id\} user=\{shown\} actual="\/profile" principalId="profile-main"/);
  assert.match(pantalla, /useSaldoArmazon\(\)/, 'el saldo sale del armazón, sin otra suscripción');
  assert.match(pantalla, /authHref\('sign-in', '\/profile'\)/);
  assert.match(pantalla, /router\.replace\('\/verify-email'\)/);
  assert.doesNotMatch(pantalla, /AccountNavbar|parity-account|entry-page|view === 'settings'/);
  const { getServerSideProps } = loadTsModule('apps/web/pages/settings.tsx');
  const headers = {};
  assert.deepEqual(await getServerSideProps({ res: { setHeader: (k, v) => { headers[k] = v; } } }), { redirect: { destination: '/profile', permanent: false } });
  assert.equal(headers['Cache-Control'], 'no-store');
  assert.match(fs.readFileSync('apps/web/pages/profile.tsx', 'utf8'), /accountDeletion: process\.env\.ACCOUNT_DELETION_ENABLED === 'true'/);
  const { safeDestination } = loadTsModule('apps/web/src/application/navigation/destinations.ts');
  assert.equal(safeDestination('/profile'), '/profile');
  assert.equal(safeDestination('/settings'), '/profile', 'un enlace viejo a Configuración vuelve a Mi perfil');
});

test('la hoja nueva vive en la capa .fmr y lo anterior de perfil y configuración salió de la cascada', async () => {
  const producto = fs.readFileSync('apps/web/src/application/shell/styles/product.css', 'utf8');
  assert.match(producto, /identity\/styles\/rediseno\/perfil\.css/);
  assert.doesNotMatch(producto, /expedition-account\.css/);
  const estilos = fs.readFileSync('apps/web/src/features/identity/styles/rediseno/perfil.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const regla of estilos.split('}').map(parte => parte.split('{').at(-2) ?? '').map(s => s.trim()).filter(s => s && !s.startsWith('@')))
    for (const selector of regla.split(/,(?![^(]*\))/)) assert.match(selector.trim(), /^\.fmr /, `regla fuera de la capa: ${selector}`);
  assert.doesNotMatch(estilos, /outline:\s*(none|0)/);
  for (const linea of estilos.split('\n')) assert.ok(linea.length <= 200, linea.slice(0, 80));
  const { appStylesheets } = await import('./helpers/global-style-fixture.mjs');
  const retiradas = /\.(entry-profile|profile-main|profile-account|parity-account|br-account-[\w-]+|br-avatar-[\w-]+|pf-[\w-]+|password-section|fm3d-account-card|fm-profile-actions)(?![\w-])/;
  for (const hoja of appStylesheets()) {
    const css = fs.readFileSync(hoja, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const selector of css.split('}').map(parte => parte.split('{').at(-2) ?? '').filter(Boolean))
      assert.doesNotMatch(selector, retiradas, `${hoja.replaceAll('\\', '/').split('apps/').at(-1)}:${selector.trim().slice(0, 120)}`);
  }
  for (const retirado of ['apps/web/src/features/identity/controls/account-field.tsx', 'apps/web/src/features/identity/controls/account-surface.module.css',
    'apps/web/src/features/identity/profile/account-profile.module.css', 'apps/web/src/features/identity/styles/expedition-account.css',
    'apps/web/public/brand/banners/perfil-2400.webp', 'apps/web/public/brand/banners/perfil-1200.webp',
    'apps/web/public/brand/banners/configuracion-2400.webp', 'apps/web/public/brand/banners/configuracion-1200.webp'])
    assert.equal(fs.existsSync(retirado), false, `${retirado} se retiró en la 13b`);
  assert.doesNotMatch(fs.readFileSync('apps/shared-ui/NavbarParts.tsx', 'utf8'), /href="\/settings"/, 'el menú anterior ya no ofrece Configuración aparte');
});

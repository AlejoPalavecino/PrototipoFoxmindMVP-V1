import test from 'node:test';
import assert from 'node:assert/strict';
import { componentWithPorts } from './foxmind-3d-flows-loader.test.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

function fixture(session) {
  const routes = [], calls = [], user = { id: '11111111-1111-4111-8111-111111111111', firstName: 'Synthetic', lastName: 'User', email: 'synthetic@example.test', emailVerified: true };
  const account = loadTsModule('apps/web/src/features/identity/index.ts');
  const navigation = ({...loadTsModule("apps/web/src/application/clients/classroom-client.ts"),classroomDestination:loadTsModule('apps/web/src/application/navigation/destinations.ts').safeDestination,classroomAuthHref:loadTsModule('apps/web/src/application/navigation/destinations.ts').authHref,classroomHomeHref:loadTsModule('apps/web/src/application/navigation/destinations.ts').classroomHomeHref,classroomHomeDestination:loadTsModule('apps/web/src/application/navigation/destinations.ts').classroomHomeDestination});
  const noop = () => null, placeholder = new Proxy({ default: noop }, { get: (target, key) => key === '__esModule' ? true : target[key] ?? noop });
  const client = { session: async () => session ?? { authenticated: true, user },
    read: async path => { calls.push(['read', path]); return user; },
    mutate: async (path, fields, method) => { calls.push(['mutate', path, fields, method]); return { result: user, session: { authenticated: false } }; } };
  const ports = { 'next/head': placeholder, 'next/link': placeholder,
    'next/router': { useRouter: () => ({ isReady: true, query: {}, push: async path => routes.push(path) }) },
    '../features/identity/index': { ...account, createAccountClient: () => client }, '../lib/classroom-client': navigation,
  };
  for (const name of ['./ui/button', './ui/input', './ui/label', '../application/navigation/account-navbar',
    '../../../shared-ui/VerificationGuidance', '../../../shared-ui', '../../../shared-ui/index',
    '../../../shared-ui/FoxmindIllustration']) ports[name] = placeholder;
  return { AccountScreen: componentWithPorts('apps/web/src/screens/identity-screen.tsx', ports).AccountScreen, calls, routes };
}
const fields = tree => descendants(tree, node => typeof node.props.name === 'string').map(node => node.props.name);

// Desde la 13b, Perfil y Configuración son una sola pantalla (PE-3): datos y seguridad siguen en formularios separados.
test('D2 Mi perfil keeps personal fields and account security in separate forms of one screen', async () => {
  const oldWindow = globalThis.window, oldStorage = globalThis.sessionStorage;
  globalThis.window = new EventTarget(); globalThis.sessionStorage = { getItem: () => null };
  let view, childView;
  try {
    const f = fixture(); view = hookView(f.AccountScreen, { view: 'profile' }); await view.flush();
    const child = name => descendants(view.tree, node => node.type?.name === name)[0];
    assert.ok(child('AccountProfile') && child('AccountSettings'), 'datos y seguridad, en la misma pantalla');
    childView = hookView(child('AccountProfile').type, child('AccountProfile').props); await childView.flush();
    const personal = fields(childView.tree);
    assert.ok(personal.includes('firstName') && personal.includes('lastName'));
    assert.equal(personal.includes('currentPassword'), false); assert.equal(personal.includes('newPassword'), false);
    assert.ok(descendants(childView.tree, node => node.props.id === 'profile-email' && node.props.readOnly).length);
    const security = fields(child('AccountSettings').type(child('AccountSettings').props));
    assert.ok(security.includes('currentPassword') && security.includes('newPassword'));
    assert.equal(security.includes('firstName'), false); assert.equal(security.includes('lastName'), false);
    assert.equal(f.calls.filter(([type]) => type === 'mutate').length, 0, 'Opening the screen performs no mutation');
  } finally {
    childView?.close(); view?.close(); if (oldWindow === undefined) delete globalThis.window; else globalThis.window = oldWindow;
    if (oldStorage === undefined) delete globalThis.sessionStorage; else globalThis.sessionStorage = oldStorage;
  }
});

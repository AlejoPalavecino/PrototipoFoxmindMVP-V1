import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { proxyAccountRequest } from '../apps/web/src/application/server/identity-proxy.ts';
import { tokenCaptureScript } from '../apps/web/src/application/server/token-capture.ts';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { hookView, descendants } from './agenda-ui-helpers.test.mjs';

// Account deletion in the web (S8, C; TASK-003 of odd/tasks/audit-closure.md), shown only behind its flag.
const origin = 'http://127.0.0.1:3001';

test('the identity proxy forwards exactly the two deletion operations', async () => {
  for (const path of ['/account/deletion', '/auth/account-deletion/cancel']) {
    let observed;
    const upstream = async url => { observed = String(url); return Response.json({ status: 'ok' }); };
    const request = new Request(`http://localhost:3000/api/v1${path}`, { method: 'POST', body: '{}',
      headers: { origin: 'http://localhost:3000', 'content-type': 'application/json' } });
    assert.equal((await proxyAccountRequest(request, origin, upstream)).status, 200);
    assert.equal(observed, `${origin}/api/v1${path}`);
    const wrong = new Request(`http://localhost:3000/api/v1${path}`, { method: 'GET' });
    observed = undefined;
    assert.notEqual((await proxyAccountRequest(wrong, origin, upstream)).status, 200);
    assert.equal(observed, undefined, 'other methods never reach the API');
  }
});

test('the cancel link is a one-time proof taken from the fragment like the other account links', () => {
  const token = 'x'.repeat(43), events = [];
  const context = { window: new EventTarget(), location: { pathname: '/cancel-account-deletion', search: '', hash: `#token=${token}` },
    history: { state: null, replaceState: (...args) => events.push(args) }, URLSearchParams, Event };
  vm.runInNewContext(tokenCaptureScript, context);
  assert.equal(events[0][2], '/cancel-account-deletion', 'the fragment is cleared');
  assert.equal(context.window.__foxmindTakeToken(), token);
  assert.equal(context.window.__foxmindTakeToken(), null);
});

test('Mi perfil offers account deletion only with the flag, in a dialog, with the teacher note for teachers', async () => {
  const feature = loadTsModule('apps/web/src/features/identity/index.ts');
  assert.deepEqual([...feature.proofViews], ['verify-email', 'recover-password', 'cancel-account-deletion']);
  assert.ok(feature.accountContent['cancel-account-deletion'].title);
  const user = { id: 'u', firstName: 'Ana', lastName: 'Pérez', email: 'ana@example.test', emailVerified: true, accountRole: 'teacher' };
  const submit = () => () => undefined;
  const render = async props => { const view = hookView(feature.AccountSettings, { user, locked: false, busy: false, submit, signOut: null, ...props }); await view.flush(); return view; };
  const fields = tree => descendants(tree, node => node.type?.name === 'Campo').map(node => node.props.name);
  const texts = tree => JSON.stringify(descendants(tree, node => node.type === 'p').map(node => node.props.children));
  const section = tree => descendants(tree, node => node.type?.name === 'AccountDeletion')[0];
  const off = await render({});
  assert.equal(section(off.tree), undefined, 'hidden without the flag');
  off.close();
  // Cerrado (13b) muestra sólo el renglón con el botón que abre el diálogo; abrirlo es decisión de la pantalla.
  const opened = [];
  const closed = await render({ accountDeletion: true, onDeletionOpen: open => opened.push(open) });
  const row = section(closed.tree), rowView = hookView(row.type, row.props); await rowView.flush();
  assert.deepEqual(fields(rowView.tree), []);
  descendants(rowView.tree, node => node.type === 'button' && node.props['aria-haspopup'] === 'dialog')[0].props.onClick();
  assert.deepEqual(opened, [true]);
  rowView.close(); closed.close();
  for (const [role, note] of [['teacher', true], ['student', false]]) {
    const on = await render({ accountDeletion: true, deletionOpen: true, user: { ...user, accountRole: role } });
    const found = section(on.tree);
    assert.ok(found, 'shown with the flag');
    const inner = hookView(found.type, found.props); await inner.flush();
    assert.deepEqual(fields(inner.tree), ['password', 'confirmation']);
    const confirm = descendants(inner.tree, node => node.type === 'button' && node.props.type === 'submit')[0];
    assert.equal(confirm.props.form, 'account-deletion-form', 'el botón del pie envía el formulario del diálogo');
    assert.ok(descendants(inner.tree, node => node.type === 'form' && node.props.id === 'account-deletion-form').length);
    assert.match(texts(inner.tree), /14 días/u);
    assert.equal(/archivalas antes/u.test(texts(inner.tree)), note, 'the classroom note is for teachers only');
    inner.close(); on.close();
  }
  for (const code of ['ACCOUNT_DELETION_BLOCKED', 'ACCOUNT_DELETION_PENDING'])
    assert.doesNotMatch(new feature.AccountError(code, 409).message, /No pudimos conectar/u, `${code} has its own message`);
});

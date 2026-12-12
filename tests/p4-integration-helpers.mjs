import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

export const password = 'Integration private files password 😀';
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
/**
 * Junta los errores de página por documento. Si un documento perdió un recurso por net::ERR_NETWORK_CHANGED (Docker
 * cambia redes en el runner y Chromium aborta las cargas en curso) y después se reemplaza, como hace `account` al
 * recargar, sus errores se retiran de `sink`: los provocó el corte, no la aplicación, y ese documento ya no existe.
 * Cualquier otro error, o el de un documento cortado que sigue en pantalla, queda en `sink` y hace fallar la prueba.
 */
export function trackPageErrors(page, sink, map = error => error.message) {
  let current = { cut: false, errors: [] };
  page.on('pageerror', error => { const entry = map(error); sink.push(entry); current.errors.push(entry); });
  page.on('requestfailed', request => {
    if (request.frame() === page.mainFrame() && request.failure()?.errorText?.includes('ERR_NETWORK_CHANGED')) current.cut = true;
  });
  page.on('request', request => {
    if (!request.isNavigationRequest() || request.frame() !== page.mainFrame()) return;
    const previous = current; current = { cut: false, errors: [] };
    if (!previous.cut || !previous.errors.length) return;
    for (const entry of previous.errors) { const index = sink.indexOf(entry); if (index >= 0) sink.splice(index, 1); }
    console.log(`Page errors of a document cut by ERR_NETWORK_CHANGED and then replaced: ${JSON.stringify(previous.errors)}`);
  });
}
/** Navega y, si Chromium corta la navegación misma con net::ERR_NETWORK_CHANGED (redes de Docker en el runner), reintenta una sola vez. */
export async function gotoAcrossNetworkChange(page, url, action = () => page.goto(url)) {
  try { return await action(); } catch (error) {
    if (!String(error?.message).includes('ERR_NETWORK_CHANGED')) throw error;
    console.log(`Navigation cut by ERR_NETWORK_CHANGED, retried once: ${new URL(url).pathname}`);
    return action();
  }
}
export async function account(page, origin, inbox, email, beforeVerification, role) {
  // If the form never becomes editable, say why: the page text and identity responses tell a missing session
  // from a cooldown or a disabled form, which a bare locator timeout cannot.
  const responses = []; const record = response => {
    if (response.status() >= 400 || response.url().includes('/auth/')) responses.push(`${response.status()} ${response.request().method()} ${new URL(response.url()).pathname}`);
  };
  // Si el formulario no aparece, distinguir «la página no arrancó» de «la sesión quedó colgada»: peticiones fallidas,
  // errores de consola o de página y pedidos sin respuesta.
  const events = [], pending = new Set();
  const started = request => pending.add(request), ended = request => pending.delete(request);
  const failed = request => { pending.delete(request); events.push(`requestfailed ${new URL(request.url()).pathname} ${request.failure()?.errorText ?? ''}`); };
  const consoled = message => { if (message.type() === 'error') events.push(`console ${message.text().slice(0, 160)}`); };
  const crashed = error => events.push(`pageerror ${String(error?.message ?? error).slice(0, 160)}`);
  const listeners = [['response', record], ['request', started], ['requestfinished', ended], ['requestfailed', failed], ['console', consoled], ['pageerror', crashed]];
  for (const [name, listener] of listeners) page.on?.(name, listener);
  await gotoAcrossNetworkChange(page, `${origin}/register`);
  // En el runner del CI, Docker crea y reinicia redes durante las pruebas y Chromium aborta las cargas en curso con
  // net::ERR_NETWORK_CHANGED: sin su JavaScript, la página queda en «Cargando tu cuenta…». Se recarga una sola vez,
  // sólo ante ese corte de red; cualquier otra falla sigue saliendo con su diagnóstico.
  if (events.some(event => event.includes('ERR_NETWORK_CHANGED'))) { events.length = 0; await gotoAcrossNetworkChange(page, `${origin}/register`, () => page.reload()); }
  try {
    // Registration is one screen: role, names, email and password, then the sent notice.
    if (role) await page.getByRole('radio', { name: role === 'teacher' ? 'Docente' : 'Estudiante', exact: true }).check();
    for (const [label, value] of Object.entries({ Nombre: 'Files', Apellido: 'Fixture', 'Correo electrónico': email, 'Contraseña': password })) {
      await page.getByLabel(label, { exact: true }).fill(value);
    }
  } catch (error) {
    const text = (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 600);
    const hydrated = await page.evaluate(() => Boolean(window.next?.router)).catch(() => 'unknown');
    const open = [...pending].map(request => new URL(request.url()).pathname).slice(-12).join('; ') || 'none';
    throw new Error(`${error.message}\nRegistration page ${page.url()}: ${text}\nResponses: ${responses.slice(-12).join('; ') || 'none'}`
      + `\nHydrated: ${hydrated}\nPending: ${open}\nEvents: ${events.slice(-12).join('; ') || 'none'}`, { cause: error });
  } finally { for (const [name, listener] of listeners) page.off?.(name, listener); }
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await page.getByText('recibir un correo de verificación', { exact: false }).waitFor();
  await gotoAcrossNetworkChange(page, `${origin}/sign-in`);
  await page.getByLabel('Correo electrónico', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await page.waitForURL('**/verify-email');
  await beforeVerification?.();
  const deadline = Date.now() + 10000; let link;
  while (!link && Date.now() < deadline) {
    const messages = await (await fetch(`${inbox}/api/v1/messages`)).json();
    for (const message of messages.messages.filter(message => message.To.some(to => to.Address === email))) {
      const detail = await (await fetch(`${inbox}/api/v1/message/${message.ID}`)).json();
      const candidate = /http:\/\/127\.0\.0\.1:\d+\/verify-email#token=[A-Za-z0-9_-]{43}/.exec(detail.Text)?.[0];
      if (candidate) { link = candidate; break; }
    }
    if (!link) await delay(100);
  }
  assert.ok(link, 'Actual captured verification email is required');
  await gotoAcrossNetworkChange(page, link);
  await page.getByRole('button', { name: 'Confirmar verificación', exact: true }).click();
  await page.getByRole('heading', { name: /^Tu cuenta está lista, / }).waitFor();
  return (await api(page, 'GET', '/auth/session')).body.user;
}
export async function api(page, method, path, body, headers = {}, options = {}) {
  return page.evaluate(async ({ method, path, body, headers, options }) => {
    const requestHeaders = { ...headers };
    if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
      const result = await fetch('/api/v1/auth/csrf');
      if (!result.ok && options.stopOnCsrfFailure) {
        const responseHeaders = Object.fromEntries(result.headers);
        const responseBody = result.headers.get('content-type')?.includes('application/json') ? await result.json() : await result.text();
        return { status: result.status, headers: responseHeaders, body: responseBody };
      }
      if (result.ok && !requestHeaders['x-csrf-token']) requestHeaders['x-csrf-token'] = (await result.json()).csrfToken;
    }
    let content;
    if (body?.base64 !== undefined) {
      content = Uint8Array.from(atob(body.base64), value => value.charCodeAt(0));
      requestHeaders['content-type'] = 'application/octet-stream';
    } else if (body !== undefined) { content = JSON.stringify(body); requestHeaders['content-type'] = 'application/json'; }
    const result = await fetch(`/api/v1${path}`, { method, headers: requestHeaders, body: content });
    return serialize(result);
    async function serialize(result) {
      const responseHeaders = Object.fromEntries(result.headers);
      if (result.status === 204) return { status: result.status, headers: responseHeaders };
      if (result.headers.get('content-type')?.includes('application/json')) return { status: result.status, headers: responseHeaders, body: await result.json() };
      const bytes = await result.arrayBuffer();
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), x => x.toString(16).padStart(2, '0')).join('');
      return { status: result.status, headers: responseHeaders, length: bytes.byteLength, digest: hash };
    }
  }, { method, path, body, headers, options });
}
export async function fileSnapshot(db) {
  const rows = [];
  for (const [table, key] of [['files', 'id'], ['uploads', 'id'], ['file_custodies', 'file_id']]) {
    rows.push((await db.query(`SELECT row_to_json(t)::text AS data FROM ${table} t ORDER BY ${key}`)).rows);
  }
  return digest(JSON.stringify(rows));
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTsModule } from './helpers/load-ts-module.mjs';
import { descendants, hookView } from './agenda-ui-helpers.test.mjs';

// Corte 10, TASK-002, parte 10b (REQ-002, DO-1): «Así queda el PDF» muestra el mismo archivo que se imprime y se descarga.

const ui = () => loadTsModule('apps/shared-ui/rediseno/index.ts');
const texto = node => renderToStaticMarkup(node);
const boton = (tree, etiqueta) => descendants(tree, node => node.type?.name === 'Boton' && texto(node).includes(etiqueta))[0];

function navegador() {
  const urls = [], revocadas = [], descargas = [];
  const previo = { document: globalThis.document, create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  URL.createObjectURL = blob => { urls.push(blob); return `blob:foxmind-${urls.length}`; };
  URL.revokeObjectURL = url => { revocadas.push(url); };
  globalThis.document = { createElement: () => { const a = { click() { descargas.push(a.download); }, remove() {} }; return a; }, body: { append() {} } };
  return { urls, revocadas, descargas, restaurar() {
    URL.createObjectURL = previo.create; URL.revokeObjectURL = previo.revoke; globalThis.document = previo.document;
  } };
}

test('la vista previa arma el PDF una vez, lo muestra y descarga esos mismos bytes', async () => {
  const { VistaPreviaPdf } = ui();
  const nav = navegador();
  const bytes = new Uint8Array([37, 80, 68, 70]);
  let llamadas = 0;
  const view = hookView(VistaPreviaPdf, { titulo: 'Plan de clase', nombre: 'Plan de clase', crear: async () => { llamadas++; return bytes; }, onClose() {} });
  try {
    view.tree; await view.flush();
    const html = texto(view.tree);
    assert.match(html, /Así queda el PDF/u);
    assert.match(html, /<iframe[^>]*title="Vista previa: Plan de clase"[^>]*src="blob:foxmind-1"/u);
    assert.match(html, /Es la versión guardada/u);
    assert.equal(llamadas, 1, 'el PDF se arma una sola vez');
    boton(view.tree, 'Descargar PDF').props.onClick();
    await view.flush();
    assert.equal(llamadas, 1, 'descargar no vuelve a dibujar');
    assert.equal(nav.urls.length, 2);
    assert.deepEqual(new Uint8Array(await nav.urls[1].arrayBuffer()), bytes, 'se descargan los mismos bytes de la vista previa');
    assert.equal(nav.urls[1].type, 'application/pdf');
    assert.match(texto(view.tree), /Descargamos el PDF\./u);
    view.close();
    assert.ok(nav.revocadas.includes('blob:foxmind-1'), 'al cerrar se libera la vista previa');
  } finally { nav.restaurar(); }
});

test('mientras se prepara no deja imprimir ni descargar, y un error se avisa', async () => {
  const { VistaPreviaPdf } = ui();
  let falla;
  const view = hookView(VistaPreviaPdf, { titulo: 'Rúbrica', nombre: 'Rúbrica', crear: () => new Promise((_, rechazar) => { falla = rechazar; }), onClose() {} });
  view.tree; await view.flush();
  assert.match(texto(view.tree), /Preparando el PDF…/u);
  assert.equal(boton(view.tree, 'Imprimir').props.disabled, true);
  assert.equal(boton(view.tree, 'Descargar PDF').props.disabled, true);
  falla(new Error('sin fuentes')); await view.flush();
  assert.match(texto(view.tree), /role="alert"[^>]*>No pudimos preparar el PDF/u);
  assert.doesNotMatch(texto(view.tree), /<iframe/u);
  view.close();
});

test('las descargas ofrecen «Ver el PDF» y abren la vista previa con el documento guardado', async () => {
  const source = readFileSync(new URL('../apps/shared-ui/document-downloads.tsx', import.meta.url), 'utf8');
  assert.match(source, /Ver el PDF/u);
  assert.doesNotMatch(source, /downloadFoxMindPdf/u, 'el PDF ya no se descarga sin pasar por la vista previa');
  assert.match(source, /<VistaPreviaPdf titulo=\{title\} nombre=\{title\} crear=\{pdfBytes\}/u);
  const files = readFileSync(new URL('../apps/shared-ui/foxmind-document-files.ts', import.meta.url), 'utf8');
  assert.match(files, /export async function createFoxMindPdfBytes/u);
});

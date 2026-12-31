import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Corte 16, parte 16a: todas las páginas usan el rediseño. El armazón ya no elige entre dos temas por ruta.

test('el armazón envuelve toda página en el rediseño y ya no hay lista de rutas migradas', () => {
  const shell = fs.readFileSync('apps/web/src/application/shell/ApplicationShell.tsx', 'utf8');
  assert.match(shell, /return <div className="fmr"><ProveedorLectura [^>]+>\{children\}<PanelDeAccesibilidad \/><\/ProveedorLectura><\/div>;/);
  assert.doesNotMatch(shell, /foxmind-product|fm3d-theme|usaRediseno/);
  assert.equal(fs.existsSync('apps/web/src/application/shell/rediseno-routes.ts'), false);
});

test('cada página dibuja una pantalla del rediseño o redirige', () => {
  const paginas = fs.readdirSync('apps/web/pages', { recursive: true })
    .filter(nombre => /\.tsx$/u.test(nombre) && !/^_(app|document)\.tsx$/u.test(nombre));
  assert.ok(paginas.length > 10);
  for (const nombre of paginas) {
    const fuente = fs.readFileSync(`apps/web/pages/${nombre}`, 'utf8');
    // Una página redirige desde el servidor o monta una pantalla de src/screens, que es la que adopta el armazón.
    assert.match(fuente, /redirect|Redirect|screens\//u, nombre);
  }
});

// Arma una aplicación Next descartable con la cascada real de estilos y la galería de componentes del rediseño.
// Sólo para pruebas: no copia APIs ni cargadores de servidor, y no usa proveedores ni datos reales.
import fs from 'node:fs';
import path from 'node:path';

export const PORT = 53191;
export function prepare(root = process.cwd()) {
  const dest = path.join(root, '.test-artifacts', 'rediseno-galeria');
  const pages = path.join(dest, 'apps/web/pages');
  fs.mkdirSync(pages, { recursive: true });
  for (const rel of ['node_modules', 'src', 'apps/shared-ui', 'apps/web/src', 'apps/web/public', 'apps/web/styles']) {
    const target = path.join(dest, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    // lstat y no exists: un enlace a una carpeta que ya no está (apps/web/styles) existe igual y no se puede volver a crear.
    if (!fs.lstatSync(target, { throwIfNoEntry: false })) fs.symlinkSync(path.join(root, rel), target, 'junction');
  }
  const galeria = fs.readFileSync(path.join(root, 'tests/helpers/rediseno/galeria.tsx'), 'utf8');
  fs.writeFileSync(path.join(pages, 'index.tsx'), galeria.replace("'../../../apps/shared-ui/rediseno'", "'../../shared-ui/rediseno'"));
  const armazon = fs.readFileSync(path.join(root, 'tests/helpers/rediseno/armazon-galeria.tsx'), 'utf8');
  fs.writeFileSync(path.join(pages, 'armazon.tsx'), armazon.replace("'../../../apps/shared-ui/rediseno'", "'../../shared-ui/rediseno'").replaceAll("'../../../apps/web/src/", "'../src/"));
  const inicio = fs.readFileSync(path.join(root, 'tests/helpers/rediseno/inicio-galeria.tsx'), 'utf8');
  fs.writeFileSync(path.join(pages, 'inicio.tsx'), inicio.replace("'../../../apps/web/src/features/home/inicio/index.ts'", "'../src/features/home/inicio/index.ts'")
    .replace("'../../../apps/web/src/features/teacher-support/SemaforoDocente.tsx'", "'../src/features/teacher-support/SemaforoDocente.tsx'")
    .replace("'../../../apps/shared-ui/rediseno/index.ts'", "'../../shared-ui/rediseno/index.ts'"));
  const estudiante = fs.readFileSync(path.join(root, 'tests/helpers/rediseno/inicio-estudiante-galeria.tsx'), 'utf8');
  fs.writeFileSync(path.join(pages, 'inicio-estudiante.tsx'), estudiante.replace("'../../../apps/web/src/features/home/inicio/index.ts'", "'../src/features/home/inicio/index.ts'"));
  const chat = fs.readFileSync(path.join(root, 'tests/helpers/rediseno/chat-galeria.tsx'), 'utf8');
  fs.writeFileSync(path.join(pages, 'chat.tsx'), chat.replaceAll("'../../../apps/shared-ui/", "'../../shared-ui/"));
  const esquemas = fs.readFileSync(path.join(root, 'tests/helpers/rediseno/esquemas-galeria.tsx'), 'utf8');
  fs.writeFileSync(path.join(pages, 'esquemas.tsx'), esquemas.replaceAll("'../../../apps/shared-ui/", "'../../shared-ui/"));
  fs.copyFileSync(path.join(root, 'tests/helpers/diagram-samples.mjs'), path.join(dest, 'apps/web/diagram-samples.mjs'));
  fs.writeFileSync(path.join(pages, '_app.tsx'), `import '../src/application/shell/styles/product.css';
export default function App({ Component, pageProps }: { Component: React.ComponentType; pageProps: object }) { return <Component {...pageProps} />; }\n`);
  fs.writeFileSync(path.join(dest, 'apps/web/package.json'), JSON.stringify({ private: true, type: 'module' }));
  fs.writeFileSync(path.join(dest, 'apps/web/next.config.mjs'), 'export default {experimental:{externalDir:true},devIndicators:false,distDir:".next-rediseno"};');
  fs.copyFileSync(path.join(root, 'apps/web/tsconfig.json'), path.join(dest, 'apps/web/tsconfig.json'));
  return { app: path.join(dest, 'apps/web'), url: `http://127.0.0.1:${PORT}/` };
}

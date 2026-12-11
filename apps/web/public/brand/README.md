# Assets de marca

Copias de la guía de marca FoxMind (`FoxMind/brand`, v0.3 del 2026-12-03). La guía manda: si cambia, se vuelven a copiar desde ahí.

| Archivo | Origen | Uso en la app |
|---|---|---|
| `wordmark.svg` | `brand/logo/wordmark.svg` | Logo sobre fondos claros (acceso) |
| `wordmark-crema.svg` | `brand/logo/wordmark-crema.svg` | Logo sobre el lago (barra lateral) |
| `foxy-mark-128.webp`, `foxy-mark-256.webp` | `brand/logo/foxy-mark-clay-512.png`, reducida y pasada a WebP | Marca junto al wordmark y barra plegada |
| `favicon-cara-16.png`, `favicon-cara-32.png` | `brand/logo/` | Pestaña del navegador (por debajo de 32 px va la «cara») |
| `favicon-16.png`, `favicon-32.png`, `favicon-48.png` | `brand/logo/` | Íconos de 48 px |
| `apple-touch-icon-180.png` | `brand/logo/` | Acceso directo en iOS |

Los tokens de color viven en `apps/web/src/application/shell/styles/brand-tokens.css`. Las pantallas anteriores al rediseño usan sólo Nunito, que ya está en `public/foxmind/`. Las pantallas del rediseño usan además Bricolage Grotesque en los títulos (decisión del usuario del 2026-12-07): la fuente y su licencia están en `public/fonts/` y la declara `apps/shared-ui/rediseno/tokens.css`, no `brand-tokens.css`.

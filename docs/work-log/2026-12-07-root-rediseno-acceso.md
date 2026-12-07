# 2026-12-07 · Acceso con el rediseño

- **Alcance autorizado:** corte 2 del [mapa de migración](../verification/rediseno-migracion-mapa.md). El usuario respondió «Sí, corte 2» el 2026-12-07 a la pregunta que incluía el botón del rediseño. Commit, push de rama y pull request por parte. Sin push a `main`, sin merge y sin despliegue.
- **Rol:** coordinador (sesión de Claude Code; id no expuesto). Sin delegación.
- **Tablero:** [odd/tasks/rediseno-acceso.md](../../odd/tasks/rediseno-acceso.md).
- **Decisiones que se aplican sin volver a preguntar:** el usuario eligió conservar las reglas vigentes en las contradicciones del mapa y el corte no toca contratos. Por eso no entran «Recordarme» (AC-3), la casilla de 13 años (AC-5), los enlaces a términos que no existen (AC-6) ni el código de 6 dígitos (AC-2). Las tres primeras siguen abiertas.

## Parte 2a · Botón, campo, tarjetas de opción y diálogo

- **Rama:** `claude/rediseno-acceso-controles`, apilada sobre `claude/rediseno-cimientos-capas` (PR 41).

### Qué se hizo

- `apps/shared-ui/rediseno/formulario.tsx`: `Boton`, `claseBoton`, `Campo` y `TarjetasOpcion`.
- `apps/shared-ui/rediseno/capas.tsx`: `Dialogo`, que comparte con `Panel` una misma capa sobre el diálogo nativo.
- Estilos en `componentes.css`; exportaciones en `index.ts`.
- `tests/rediseno-controls.test.mjs` (5 pruebas, grupo `fast`); la galería y la verificación en navegador suman un formulario y el diálogo.
- `AGENTS.md`: párrafo con la autorización de este corte.

### Decisiones técnicas

- **El botón es `type="button"` por defecto.** Un botón sin tipo dentro de un formulario lo envía; acá hay que pedir `submit`.
- **Un enlace de navegación sigue siendo un enlace.** `claseBoton` le da la forma del botón sin cambiarle el rol.
- **El botón de mostrar la contraseña conserva el nombre accesible vigente** («Mostrar contraseña»), que usan los recorridos de navegador.
- **Las tarjetas de opción son opciones nativas** dentro de un `fieldset`: flechas y Espacio funcionan sin código propio.
- **El diálogo fija `inset` y `margin`**: sin eso quedaba pegado arriba a la izquierda, porque una hoja anterior le quita el margen automático.

### Evidencia

| Comando | Resultado |
| --- | --- |
| `node --test tests/rediseno-controls.test.mjs` antes de implementar | 5 de 5 fallan: los componentes no existen |
| `node --test tests/rediseno-*.test.mjs` | 27 pruebas, 27 pasan |
| `node tests/helpers/rediseno/verificar.mjs` (primera corrida) | 70 de 74: ver «Fallos» |
| `node tests/helpers/rediseno/verificar.mjs` | 74 de 74 |
| `tsc --noEmit` sobre `apps/shared-ui/rediseno` y la galería | Sin errores |
| `npm run test:complete -- --group fast` | `Fast tests: 3474 passed, 0 failed, 0 skipped` |
| `npm run docs:check` | `Checked 272 files and 1415 links; 0 issues.` |

### Fallos y omisiones

- La prueba de la capa rechazó una regla que le fijaba el radio al campo enfocado: sobraba, porque el campo ya gana por especificidad. Se quitó.
- Primera corrida en navegador, cuatro fallas. Dos eran reales: el diálogo quedaba en la esquina superior izquierda a 375 y a 1440 px. Dos eran de la verificación, que leía colores en mitad de una transición.
- `npm run lint:boundaries` sigue sin correr en este equipo; ESLint queda para el trabajo `verify` del pull request.
- Sólo Chromium, sin lector de pantalla.

### Límites

- Ninguna pantalla usa todavía estos controles: eso es la parte 2b. Implementado y verificado localmente; no integrado ni desplegado.

## Primer paso pendiente

Parte 2b: migrar las pantallas de acceso (TASK-002).

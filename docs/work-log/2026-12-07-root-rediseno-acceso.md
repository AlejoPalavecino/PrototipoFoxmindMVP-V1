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

## Parte 2b · Pantallas de acceso con el marco nuevo

Rama `claude/rediseno-acceso-pantallas`, apilada sobre la 2a. Tarea TASK-002 de [odd/tasks/rediseno-acceso.md](../../odd/tasks/rediseno-acceso.md).

### Qué se hizo

- El armazón elige el contenedor según la ruta. Las siete rutas de acceso (`/`, `/sign-in`, `/register`, `/verify-email`, `/forgot-password`, `/recover-password`, `/cancel-account-deletion`) se dibujan dentro de `<div class="fmr">`, fuera de `#foxmind-product`. La lista está en `apps/web/src/application/shell/rediseno-routes.ts`. `/profile`, `/settings` y el resto de la app no cambian.
- Marco nuevo (`access-frame.tsx`): columna de lago con logo, mensaje y escena de Foxy por pantalla a la izquierda; formulario de 440 px a la derecha. Por debajo de 900 px queda sólo el formulario con el logo arriba. Estilos en `features/identity/styles/rediseno/acceso.css`, con las reglas de la capa.
- Formularios con `Boton`, `Campo` y `TarjetasOpcion`: mismas rutas, campos, nombres accesibles, textos de botones y mensajes. El registro es una sola pantalla (`register-form.tsx`), sin rol elegido de antemano.
- `TarjetasOpcion` ahora nombra cada opción sólo por su título, deja la descripción aparte y acepta una ayuda debajo. Así los recorridos que buscan la opción «Docente» o «Estudiante» por nombre exacto siguen funcionando.
- Se retiraron `register-steps.tsx`, `expedition-auth.css`, `accountScene` y las reglas `.xp-auth` de los banners. Se sumó la escena `foxy-warm` al catálogo, copiada de la maqueta.
- Se actualizaron las pruebas que fijaban el diseño anterior (`expedition-access`, `brand-banners`, `brand-foundation`, `folder-platform`) y los recorridos de navegador que pasaban por «Continuar» en el registro (`p3-browser`, `p4-integration-helpers`, `p5-integration`, `entry-glass-browser`).
- Documentación: guía de diseño (sección Acceso, tabla de cortes, componentes), identidad y capturas vigentes.

### Decisiones

- Se conservan las reglas vigentes: contraseña de 16 a 128, verificación por enlace, nombre y apellido separados. No hay «Recordarme» (AC-3), casilla de 13 años (AC-5) ni enlaces a términos (AC-6).
- Los títulos y descripciones de cada pantalla son los actuales, no los de la maqueta, para no cambiar textos que ya leen las pruebas y la gente.
- El diálogo de recuperación y la bienvenida por rol pasaron a TASK-003 (parte 2c): con ellos el pull request superaba con holgura el presupuesto de revisión. Hasta entonces `/forgot-password` sigue siendo una pantalla propia y la verificación confirmada muestra «Tu correo está verificado» con la escena de bienvenida.
- Quedan reglas `.entry-auth-polish` y `.after-form` en `account-surface.module.css` que ya no alcanzan a ninguna pantalla de acceso. Se retiran en el corte de cierre, con el resto de las hojas anteriores.

### Evidencia

| Comando | Resultado |
|---|---|
| `node --test tests/rediseno-access.test.mjs` (antes de implementar) | 1 de 14: falla por falta del marco, del registro y de la hoja |
| `node --test tests/rediseno-access.test.mjs` | 14 de 14 |
| `node --test tests/rediseno-*.test.mjs` | 41 de 41 |
| `node tests/helpers/rediseno/acceso.mjs` | 44 de 44: anchos 375, 1024 y 1440 en las seis pantallas, teclado, inicio fallido, demasiados intentos, sesión sin respuesta, registro sin rol y aceptado, verificación pendiente y confirmada, recuperación, perfil sin cambios y consola sin errores |
| `node tests/helpers/rediseno/verificar.mjs` | 74 de 74 (revalida `TarjetasOpcion`) |
| `node scripts/run-complete-suite.mjs --group fast` | `Fast tests: 3483 passed, 0 failed, 0 skipped` |
| `npx tsc --noEmit -p apps/web/tsconfig.json` y sobre los ayudantes del rediseño | Sin errores |
| `npm run web:build` | Compila |
| `node scripts/check-frontend-architecture.mjs` y `check-boundaries.mjs` | Pasan (con la línea base de tamaño achicada) |
| `npm run docs:check` | `0 issues` |

### Fallos y omisiones

- La primera corrida en navegador falló dos comprobaciones por la verificación, no por la pantalla. Next agrega su propio anunciador con `role="alert"` y la prueba lo tomaba por el aviso del formulario. Además, las páginas de cuenta no mandan Referer, así que el modo de la API sintética pasó a una cookie.
- La revisión de tamaño marcó líneas de más de 200 caracteres en tres archivos. Se partieron.
- Los recorridos con base y correo propios (`p3-browser`, `p4`, `p5`, `entry-glass-browser`, `login-inicio`) no se corrieron: Docker no está levantado en este equipo. Se actualizaron sus selectores, pero no están verificados. En CI tampoco corren solos: el grupo `owned-browser` es manual.
- `npm run lint:boundaries` sigue sin correr acá; ESLint queda para el trabajo `verify` del pull request.
- Sólo Chromium, sin lector de pantalla.

- **Detectado después, en el corte 4a (2026-12-07):** con Docker arriba, `entry-glass-browser` falló porque el borde del campo de correo tenía 1,87:1 sobre blanco (`--fmr-linea-fuerte: #CDBBA5`, tomado de la maqueta); un borde de control necesita 3:1. Por decisión del usuario se corrigió en la parte 4a, no en esta rama: la variable pasa a `#8F7A62` y `tests/rediseno-foundation.test.mjs` lo exige sobre los cuatro fondos claros. Ver [el registro del corte 4](2026-12-07-root-rediseno-inicio.md).

### Límites

Implementado y verificado localmente; no integrado ni desplegado.

## Parte 2c · Recuperación en un diálogo y bienvenida por rol

Rama `claude/rediseno-acceso-recuperacion`, apilada sobre la 2b. El usuario respondió «Sí, parte 2c». Tarea TASK-003 de [odd/tasks/rediseno-acceso.md](../../odd/tasks/rediseno-acceso.md).

### Qué se hizo

- `recovery-dialog.tsx`: `RecoveryDialog` usa el `Dialogo` compartido y envía al mismo `POST /auth/password-recovery/request`, con la misma respuesta genérica. Pide sólo el correo (`#recoveryEmail`, «Correo de tu cuenta»).
- Iniciar sesión es dueña del diálogo: «Olvidé mi contraseña» pasó de enlace a botón con `aria-haspopup="dialog"`. La pantalla le pasa el aviso y la espera, y el formulario los muestra arriba o dentro del diálogo, según lo que esté a la vista. Abrir o cerrar el diálogo limpia el aviso y la espera del formulario anterior, como al cambiar de pantalla.
- Al cerrar, `forgetRecoveryParam` quita `recuperar` de la dirección con `history.replaceState`, sin pasar por el router: así no cuenta como navegación y el foco vuelve al botón, no al título.
- `/forgot-password` ya no es una pantalla: su `getServerSideProps` redirige a `/sign-in?recuperar=1`, más `next` si `safeDestination` lo acepta, y conserva `no-store` y `no-referrer`. Se retiraron la vista `forgot-password` del modelo, el formulario `Forgot` y la ruta de la lista del rediseño. «Solicitar otro enlace» apunta a `/sign-in?recuperar=1`.
- La verificación confirmada dice «Tu cuenta está lista, {nombre}», conserva «Tu correo está verificado.» como estado y suma el primer paso según el rol. El destino no cambia.
- En pantallas angostas las acciones del diálogo se apilan del mismo ancho, con la principal arriba.
- Se actualizaron las pruebas y ayudantes que pasaban por la pantalla vieja: `folder-platform`, `p3-browser` (la etiqueta del correo), `p4-integration-helpers` (el título de la bienvenida), `brujula-browser` (comentario), `auth-reference` y `platform-polish`. El recorrido de navegador del acceso copia ahora las páginas reales, con su `getServerSideProps`.

### Decisiones

- El foco al abrir queda donde lo pone `showModal`: la cruz para cerrar, como en todos los diálogos del rediseño. El correo está a un Tab. Cambiarlo tocaría el componente compartido, fuera de este corte.
- La espera de 60 segundos después de pedir el enlace ya existía en la pantalla vieja: se conserva, ahora dentro del diálogo.

### Evidencia

| Comando | Resultado |
|---|---|
| `node --test tests/rediseno-access.test.mjs` (antes de implementar) | 9 de 15: fallan el diálogo, la redirección, la bienvenida y el retiro de la vista |
| `node --test tests/rediseno-access.test.mjs` | 15 de 15 |
| `node tests/helpers/rediseno/acceso.mjs` | 51 de 51: anchos en las cinco pantallas, diálogo con la respuesta y la espera adentro, Escape y «Cancelar» devuelven el foco, `/forgot-password?next=%2Fagenda` llega con el diálogo abierto y el destino, diálogo a 375 px, bienvenida, consola sin errores |
| `node scripts/run-complete-suite.mjs --group fast` (primera corrida) | 2753 pasan, 1 falla: `identity-composition` fijaba las exportaciones de `account-page.ts`; se sumó `forgotPasswordRedirect` |
| `node scripts/run-complete-suite.mjs --group fast` | `Fast tests: 3484 passed, 0 failed, 0 skipped` |
| `npx tsc --noEmit -p apps/web/tsconfig.json` | Sin errores |
| `npm run web:build` | Compila; `/forgot-password` queda como página dinámica que redirige |
| `node scripts/check-frontend-architecture.mjs` y `check-boundaries.mjs` | Pasan |
| `npm run docs:check` | `0 issues` |

### Fallos y omisiones

- Primera corrida en navegador: 47 de 50. Las tres fallas eran del recorrido: buscaba un id que el botón no tiene y esperaba el foco en el correo al abrir. Además, a 375 px las acciones del diálogo quedaban desparejas; se apilaron.
- Los recorridos con base y correo propios (`p3-browser`, `p4`, `entry-glass-browser`) se actualizaron pero no se corrieron: Docker no está levantado. `lint:boundaries` (ESLint) queda para CI. Sólo Chromium, sin lector de pantalla.

- **Detectado después, en el corte 4a (2026-12-07):** con Docker arriba, `entry-glass-browser` falló porque el borde del campo de correo tenía 1,87:1 sobre blanco (`--fmr-linea-fuerte: #CDBBA5`, tomado de la maqueta); un borde de control necesita 3:1. Por decisión del usuario se corrigió en la parte 4a, no en esta rama: la variable pasa a `#8F7A62` y `tests/rediseno-foundation.test.mjs` lo exige sobre los cuatro fondos claros. Ver [el registro del corte 4](2026-12-07-root-rediseno-inicio.md).

### Límites

Implementado y verificado localmente; no integrado ni desplegado.

## Primer paso pendiente

Revisar y fusionar los pull requests en orden. El corte 3 (Armazón) necesita su propia autorización.

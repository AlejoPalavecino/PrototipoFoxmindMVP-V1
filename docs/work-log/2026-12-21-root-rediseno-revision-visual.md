# Rediseño: correcciones de la revisión visual del corte 10

## Alcance

El 2026-12-21 se comparó en el navegador Acceso, Inicio, Agenda y Perfil con la maqueta, a 1366 y 390 px, con cuentas sintéticas y proveedor sintético. El usuario autorizó corregir todo lo encontrado en un corte aparte y mergearlo («Sí, corregí todo en un corte aparte y mergealo»). Incluye que en la bienvenida el botón principal sea el primer paso.

No cambia contratos, datos ni las decisiones abiertas de la sección 8 de la [revisión de fidelidad](../verification/2026-12-18-rediseno-fidelidad.md).

- Rol: coordinador, único escritor.
- Rama: `claude/gifted-ritchie-kcszsn`, desde main en `e010d4c`.
- Sesión: nube, sin exponer.

## Cambios

- **«Crear una carpeta de estudio» no abría nada** (`study-screen.tsx`). La pantalla sólo abría el asistente si `?crear=1` traía un aula. Ahora sin aula abre en blanco, y con un aula que ya no está queda la colección. Además, la colección cierra el asistente antes de cargar y no después, porque al terminar podía cerrar uno recién abierto.
- **«Estás al día: entregaste todo»** (`banda-estudiante.ts`) aparece sólo con una entrega o una devolución a la vista. Si no, dice «Por ahora no tenés actividades para entregar».
- **Bienvenida** (`account-view.ts`, `access-frame.tsx`, `account-flow-forms.tsx`, `identity-screen.tsx`):
  - un solo título, «Tu cuenta está lista», y una sola confirmación del correo;
  - el botón principal es el primer paso del rol; «Ir a Inicio» queda debajo. Con otro destino pedido, el principal lleva ahí;
  - sin sesión también da la bienvenida y pide iniciarla. El login sigue llevando a Inicio, por la especificación, y ahí están los mismos pasos.
- **Registro sin rol:** `TarjetasOpcion` recibe `error`, que marca las dos tarjetas y une el texto al grupo.
- **Agenda:** los colores del editor en un renglón; Repetición y Avisarme a todo el ancho; Desde y Hasta juntos en celular; en «Tipos y colores», el nombre a la izquierda y los círculos a la derecha. `America/Buenos_Aires` se lee «Horario de Buenos Aires», igual que su otro nombre.
- **Perfil:** «Nueva contraseña» y «Repetir contraseña» a la misma altura.
- **Inicio:** 14 px entre el aviso de «Hoy» y «Crear evento».
- **Títulos de tarjeta:** 19 px en Inicio y Agenda, 16 px en Perfil y «Lo que viene», como la maqueta. Antes, 23 px.
- **Pruebas:** `tests/rediseno-revision-visual.test.mjs`, sumada al inventario. Se ajustaron las que fijaban lo anterior, también `p9-home-integration`, que esperaba «entregaste todo» para un estudiante sin actividades.

## Comandos y resultados

| Comando | Resultado |
|---|---|
| `tsc --noEmit -p apps/web`, `lint:boundaries`, `docs:check` | Sin errores |
| `test:complete -- --group fast` | 3904 pasan, 0 fallan |
| `p3-browser`, `login-inicio-integration`, `rediseno-estudio-coleccion-browser`, `rediseno-agenda-browser`, `rediseno-notificaciones-browser`, `brujula-material-agenda-browser` | Pasan |
| `p9-home-integration` | 13 de 13, con la expectativa corregida |
| `tests/helpers/rediseno/verificar.mjs` | 207 de 207 |
| `tests/helpers/rediseno/acceso.mjs` | 50 de 51. La que fallaba exigía que Perfil conservara el tema anterior, vencida desde el corte 13; se retiró |
| Recorrido en el navegador, con la web compilada de nuevo | El enlace abre el asistente entrando directo y desde Inicio; los primeros pasos llevan a su diálogo; sin desborde |

## Fallos, límites y omisiones

- `rediseno-estudio-coleccion-browser` falló dos veces en su última parte mientras otra tarea ocupaba o reemplazaba la compilación de la web. Con la máquina libre pasó completa.
- No se probó el Inicio del estudiante con entregas y devoluciones reales; lo cubren las pruebas con datos sintéticos.
- **Corrección a un registro anterior:** el del corte 8 (Progreso) dice que el entorno no tiene Docker. Está instalado: sólo faltaba iniciar `dockerd`, y las pruebas de navegador corren acá.
- No se desplegó, no se corrió `local:up` y no se tocaron datos retenidos.

## Primer paso pendiente

Que el usuario tome las decisiones abiertas de la sección 8 de la revisión de fidelidad.

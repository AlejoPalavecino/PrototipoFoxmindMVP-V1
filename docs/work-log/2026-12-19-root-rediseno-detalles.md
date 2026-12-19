# Rediseño: Detalles y retiro del CSS sin uso

## Alcance

Corte 10 de los 10 de la [revisión de fidelidad](../verification/2026-12-18-rediseno-fidelidad.md). El 2026-12-19 el usuario autorizó completar los 10 cortes, con un pull request por corte y su merge en main (ver `AGENTS.md`).

Cubre las secciones 3.6 (Acceso e Inicio) y 3.7 (Agenda, Notificaciones y Perfil), y los candidatos a código muerto de la sección 2.5. No cambia contratos, reglas ni datos. Quedan como están las decisiones abiertas de la sección 8 y la tira de cinco días de «Hoy», el orden de Entregas y Consultas, los textos de Acceso, los renglones por estudiante de «Por acompañar» y las horas iniciales del editor.

- Rol: un agente escribió el corte, delegado por el coordinador, que lo integró, lo verificó y lo publicó.
- Rama: `claude/gifted-ritchie-kcszsn`, sobre los cortes 1 a 9.
- Sesión: nube, sin exponer.

## Cambios

- **Bienvenida tras verificar** (`account-flow-forms.tsx`, `identity-screen.tsx`): si no hay otro destino pedido, muestra los primeros pasos por rol, como la maqueta:
  - docente: «Crear mi primera aula», que crea el borrador y abre el asistente en Mis aulas;
  - estudiante: «Entrar a un aula con un código», que abre el ingreso en Mis aulas, y «Crear una carpeta de estudio»;
  - usan el mismo pedido de una vez que deja Inicio (`dejarPedido`). «Ir a Inicio» sigue siendo el botón principal, y con una invitación, Agenda o el perfil pedidos no hay pasos.
- **Errores de acceso:** un error que es de un campo lo marca con `aria-invalid` y lo une al aviso con `aria-describedby="acceso-aviso"`. El texto sigue en el aviso, una sola vez. `invalidAccountField` dice qué campo falló; `validateAccountFields` devuelve el mismo texto que antes. `Campo` suma el `aria-describedby` de afuera a su ayuda.
- **«Cómo sigue»** (`inicio.css`): tres paradas en fila unidas por el sendero punteado (`--fmr-sendero`), la actual en brasa. En celular, una debajo de otra.
- **Inicio del estudiante:** Devoluciones nuevas, Lo que tenés abierto y Seguí donde dejaste, en ese orden. Lo abierto vacío usa `EstadoVacio` con Foxy de éxito, con los mismos textos.
- **Agenda:**
  - cada círculo de color lleva el tilde al estar elegido, con un anillo, en el editor y en «Tipos y colores». «Automático» pierde la «A», queda primero y separado por una raya, porque puede repetir uno de los colores;
  - «Volver a los colores originales» avisa en el aviso común con «Deshacer», que repone los colores de antes. Sin proveedor de avisos sigue el texto en el diálogo;
  - el aviso de un evento guardado dice el título y el día. Un evento suelto recién creado ofrece «Ver el día», que abre el día; los demás conservan «Ver evento» y «Ver inicio de la serie».
- **Perfil:** el saldo de IA es un resumen (porcentaje, barra y renovación) con «Ver en qué lo usé», que abre el panel del menú. Sin armazón, `SaldoPerfil` sigue mostrando el detalle completo.
- **CSS retirado:**
  - `apps/web/src/features/study/ui/study.module.css`: ningún archivo la importa. Se corrigió la nota de `docs/engineering/study/README.md`, que decía que la exportaba `studySurface`.
  - `apps/shared-ui/rediseno/heredado-aula-actividades.css` y su `@import`: todas sus reglas cuelgan de `#classroom-main` o `#foxy-main`. Hoy `#classroom-main` envuelve sólo la colección de aulas, que no usa ninguna de esas clases. El aula está en `#aula-principal` desde 7e, y el selector «Contexto del chat» de `#foxy-main` ya no existe.
  - Las reglas `.workspace` de `foxy-workspace.module.css` (169 reglas y 7 selectores): ningún componente usa `styles.workspace`. Se conservan las demás clases del módulo.
- **Pruebas:**
  - `tests/rediseno-detalles.test.mjs` (9 pruebas, sumada al inventario de la suite);
  - en `tests/rediseno-aulas-cabecera.test.mjs` se dejó de exigir una regla para `.classroom-inline-empty`. Esa regla vivía sólo bajo `#classroom-main` y no alcanzaba al Progreso.

Ya estaban hechos por cortes anteriores:
- confirmaciones de Perfil y Notificaciones como avisos emergentes (corte 3);
- selector Mes/Semana/Día en píldora (corte 1);
- tilde en las tarjetas de rol (corte 7, `TildeOpcion` en `TarjetasOpcion`), que ya iban en dos columnas.

## Comandos y resultados

| Comando | Resultado |
|---|---|
| `tsc --noEmit -p apps/web` | Sin errores |
| `npm run lint:boundaries` | Pasa |
| `npm run docs:check` | 0 problemas |
| `node --test` de 67 archivos: los que leen lo tocado, `rediseno-cierre` y `rediseno-detalles` | 519 pruebas, 514 pasan. Las 5 que fallaban, fallaban también sin estos cambios (ver abajo) |
| `npm run test:complete -- --group fast` | 3901 pasan, 0 fallan (corrida única con los cortes 8, 9 y 10 juntos) |

## Fallos, límites y omisiones

- Mientras se escribía el corte, cinco archivos fallaban también sin sus cambios:
  - `rediseno-botones` y `rediseno-foundation`, por clases de botón escritas a mano y un selector con coma dentro de `:is(...)`. Los arreglaron los cortes 7 y 9 antes de su merge.
  - `foxy-quiz-types`, `home-study-module` y `teacher-support-flow`, que necesitan la API compilada en `.build/`. En la suite rápida pasan los cinco.
- **Ficha desde el semáforo:** no se hizo. `rediseno-inicio.test.mjs` y la integración `p8-progress-integration` fijan que Inicio abre `TeacherSupportDialog` con un botón, y el diálogo resuelve en el lugar el acceso retirado. El enlace a `/aulas/<id>/estudiantes/<estudiante>` necesita reescribir esas pruebas.
- **`MaterialCatalog.tsx`:** no se retiró. El aula ya no lo muestra, pero `Library` lo usa como vista por defecto y lo ejercitan cinco archivos de pruebas (`classroom-library-search`, `classroom-library-modes`, `classroom-sections-redesign`, `classroom-plan-library-exact`, `classroom-interior-redesign`).
- Quedan reglas `:global(#classroom-main)` en `catalog.module.css`, `ActivityAuthoring.module.css`, `grading.module.css` y `classroom-experience.module.css`. Están fuera de los candidatos de la revisión y no se midieron.
- El color «Automático» puede verse igual a uno de los siete colores. El contrato los distingue: con «Automático», el evento sigue al color de su tipo. Se separó con una raya en vez de quitar el círculo repetido.
- El dorado sigue sin ofrecerse como color propio nuevo (regla vigente): el editor muestra 8 círculos, y 9 cuando el evento ya tiene el dorado guardado.
- No se hizo verificación visual en navegador de las pantallas de este corte. `tests/helpers/rediseno/verificar.mjs` da 207 de 207 con los cortes 8, 9 y 10 juntos, pero no recorre estas pantallas.

## Primer paso pendiente

Abrir el pull request del corte 10 cuando el del corte 9 esté en main y esperar las pruebas de navegador en CI. Con este corte se completan los 10 de la revisión de fidelidad.

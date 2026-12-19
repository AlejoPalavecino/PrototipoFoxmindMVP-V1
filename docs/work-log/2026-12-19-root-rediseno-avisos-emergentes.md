# Rediseño: avisos emergentes

## Alcance

Corte 3 de los 10 de la [revisión de fidelidad](../verification/2026-12-18-rediseno-fidelidad.md) (sección 2.1). El 2026-12-19 el usuario autorizó completar los 10 cortes, con un pull request por corte y su merge en main (ver `AGENTS.md`).

La maqueta confirma cada acción con un aviso arriba a la derecha que no mueve la página. La app sólo lo hacía en Agenda, «Retirar» de Biblioteca y el borrador de carpeta. Este corte lleva el aviso a Aulas, Actividades, Corregir, Foxy, Notificaciones y Perfil.

No cambia contratos, reglas ni datos. Los errores que piden una acción siguen junto a lo que falló.

- Rol: agente único, escritor.
- Rama: `claude/gifted-ritchie-kcszsn`, sobre el corte 2.
- Sesión: nube, sin exponer.

## Cambios

- **Capa común** (`apps/shared-ui/rediseno/Avisos.tsx`):
  - `useConfirmacion()` tiene la misma firma que `useState('')`. Dentro del armazón muestra la confirmación como aviso y devuelve `''` para la página; sin proveedor (pruebas o pantallas sueltas) la deja en la página como antes.
  - `ConfirmacionComoAviso` sirve para pantallas cuyo estado vive por encima del armazón (Perfil y Notificaciones). Puesto dentro del armazón, convierte la confirmación en aviso.
- **Aulas:**
  - la confirmación del aula (código copiado, invitación renovada, cambios de ajustes);
  - Biblioteca (material publicado, temas relacionados) y la publicación de materiales;
  - Plan: temas relacionados, «Tema marcado como dado» y «Plan actualizado».
  - En el Plan, «Deshacer» va dentro del aviso. Usa la revisión vigente del aula mediante una referencia, no la del momento en que se marcó el tema.
- **Actividades:** las confirmaciones de guardar, asignar y publicar.
- **Corregir:**
  - «Borrador guardado» y «Devolución publicada» salen como aviso;
  - la rectificación de una calificación publicada también;
  - la línea de estado del pie se conserva.
- **Foxy:**
  - «Copiamos el resultado» (o el error de copia) sale como aviso;
  - «Sumamos la clase a tu agenda» sale como aviso con «Ver agenda»;
  - en el lector de una creación, «Guardaste tu creación».
- **Notificaciones:** marcar leída, no leída y todas, y el resultado de revisar una entrega.
- **Perfil:** el nombre, el avatar y la contraseña guardados. Iniciar sesión, el registro y el pedido de eliminación conservan su nota en la página, porque ahí la nota es la respuesta del formulario.
- **Pruebas:**
  - `rediseno-components` comprueba que, sin armazón, la confirmación queda en la página y, con armazón, no;
  - `verificar.mjs` comprueba que `useConfirmacion` sale como aviso y deja la página vacía;
  - se baja la línea base de `useState` de `Aula.tsx`, `MaterialPublishing.tsx` y `Notifications.tsx`.

## Comandos y resultados

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit -p apps/web` | Sin errores |
| `npx eslint` sobre lo tocado | Sin errores |
| `npm run lint:boundaries` | Pasa |
| `npm run test:complete -- --group fast` | 3868 pasan, 0 fallan |
| `node tests/helpers/rediseno/verificar.mjs` | 207 de 207 |

Una corrida intermedia falló en `p8-corrections-client`. Esa prueba exige, en una línea, que el éxito de la rectificación llegue después de releer y de `onChanged`. Se dejó en una línea.

## Fallos, límites y omisiones

- En el PR, `integration-owned` falló en `p7-authoring-integration`: buscaba «Actividad asignada…» como estado dentro de Actividades, y ahora es un aviso. Se revisaron las pruebas de integración que esperaban una confirmación de este corte dentro de su sección: asignar una actividad, marcar un tema como dado, publicar un material y rectificar una calificación. Ahora la buscan en la región «Avisos». Las que la buscan en toda la página no cambian.

- Mis aulas (aula creada, unirse) no estaba en la lista de la revisión y conserva su nota.
- Siguen fuera:
  - el aviso con Foxy ocupada;
  - el aviso al cambiar de contexto en Foxy;
  - «Volver a los colores originales» y «Ver el día» en Agenda (corte 10).
- No se recorrió cada pantalla en la app real: las pantallas usan el mismo proveedor que Agenda, que ya estaba probado en navegador.

## Primer paso pendiente

Abrir el pull request de este corte cuando el del corte 2 (#207) esté en main. Después sigue el corte 4, el hilo de la carpeta de Mi estudio.

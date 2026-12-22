# 2026-12-22 — «Convertir en actividad» desde una respuesta libre

- **Estado:** terminado
- **Autoría:** root (coordinador)
- **Pedido:** «Seguí con «Convertir en actividad» desde una respuesta libre».
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md), TASK-018

## Cambios

- Una respuesta libre de Foxy docente ofrece «Convertir en actividad» junto a «Copiar» y «Otra versión», si el docente tiene un aula no archivada.
- Abre el mismo traspaso que un plan: aula, unidad, temas, objetivo, consignas y criterios, con revisión antes de crear el borrador privado. La respuesta llega como consignas para ajustar.
- La API ya aceptaba una respuesta libre como recurso y como origen de un borrador. No cambian contratos ni datos.
- El recurso de una respuesta libre se rotula «Respuesta» y no ofrece «Llevar a Biblioteca», que sigue sin autorizar.
- Un botón con borde al pie de una respuesta empieza donde el texto, también si baja de línea.

## Diferencia con la maqueta

La maqueta pide el aula y abre «Crear con Foxy». Acá se usa el traspaso de las tarjetas, que lleva el contenido de la respuesta y no gasta saldo de IA.

## Verificación

- Pruebas nuevas del botón, del panel sin Biblioteca y, con base de datos, del borrador creado desde una respuesta libre.
- Recorrido en el navegador con proveedor sintético, a 1366 y 390 px, desde la pregunta hasta el borrador abierto en Actividades.
- Si el aula cambia durante la revisión, se avisa y no se crea el borrador: apareció al correr dos recorridos a la vez.
- La suite completa corre en el CI del pull request.

## Límites

- Una respuesta de más de 5000 caracteres hay que acortarla en las consignas; el formulario ya lo indica.
- La respuesta convertida no aparece en Creaciones. Se vuelve a abrir desde la conversación.

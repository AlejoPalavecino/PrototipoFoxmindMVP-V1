# Rediseño: hilo de la carpeta de Mi estudio

## Alcance

Corte 4 de los 10 de la [revisión de fidelidad](../verification/2026-12-18-rediseno-fidelidad.md). El 2026-12-19 el usuario autorizó completar los 10 cortes, con un pull request por corte y su merge en main (ver `AGENTS.md`).

La maqueta muestra el hilo de la carpeta así:
- el pedido en una línea, con la herramienta y los temas;
- la espera común del chat;
- el resultado como tarjeta ancha.

Además, los temas van en un panel lateral, la práctica tiene opciones en tarjetas y «Organizar mi repaso» usa tarjetas y un contador. La app seguía con:
- el mensaje propio del tema anterior y una caja de espera propia;
- un botón chico «tipo · título · abrir» para el resultado;
- los temas en un diálogo centrado;
- radios y un número nativos.

No cambia contratos, reglas ni datos. Rigen ES-5 (sólo las etapas reales), ES-6 (sin fuentes no se envía) y ES-8 (Foxy sólo sugiere y practicar exige temas).

- Rol: agente único, escritor.
- Rama: `claude/gifted-ritchie-kcszsn`, sobre los cortes 2 y 3.
- Sesión: nube, sin exponer.

## Cambios

- **Pedido en una línea** (`study-message-list.tsx` y `study-chat-progress.tsx`):
  - el pedido a una herramienta se muestra con `MensajePropio` y su herramienta;
  - el texto es el de los temas elegidos, unidos por « · », o «Toda la carpeta» (`pedidoEnUnaLinea`);
  - un mensaje libre se muestra como burbuja común.
- **Espera común:**
  - la preparación de una propuesta y el «Foxy está pensando» del chat usan `EsperaChat`, con «Detener» adentro cuando se puede detener;
  - la caja con el logo anterior se retiró;
  - la respuesta que se está escribiendo va dentro de `MensajeFoxy`, con su «Detener».
- **Resultado como tarjeta:**
  - cada creación guardada se muestra con `TarjetaResultado`: tipo, título y cuerpo;
  - el apunte, la explicación, el material, el resumen y el repaso se leen enteros en la tarjeta, y el resto muestra su descripción;
  - el botón que abre la creación exacta se conserva (`fmr-estudio-generation-result`, con `data-resultado`);
  - una explicación ofrece «Practicar este tema», que abre el paso de práctica del circuito de recuperación para ese tema;
  - las fuentes citadas y las acciones del turno siguen debajo.
- **Temas como panel** (`study-temas-panel.tsx`):
  - «Temas» y el contexto del redactor abren «Temas de la carpeta», un panel lateral;
  - el panel lleva las unidades, el dominio de cada tema, la cuenta de temas, «Toda la carpeta» y «Listo»;
  - el contexto de la carpeta (aula vinculada y materiales) sigue a un paso, con «Contexto» en el pie y desde la biblioteca;
  - el diálogo de contexto ya no repite los temas.
- **Práctica:**
  - las opciones son tarjetas con el anillo naranja al elegir y verde en la correcta;
  - verdadero o falso se muestra en dos botones grandes con ✓ y ✕;
  - las opciones siguen siendo radios y casillas nativos ocultos, así que teclado y lector de pantalla funcionan igual.
- **«Organizar mi repaso»:**
  - el tiempo por sesión son tres tarjetas (`TarjetasOpcion`);
  - la cantidad de sesiones tiene −/+, con el mismo campo numérico de 2 a 5;
  - el horario exacto se conserva. La franja del día de la maqueta cambiaría el pedido, así que no entra.
- **Pruebas:**
  - se actualizan las que buscaban el mensaje propio (`article`), el botón «Detener» suelto, el `strong` del resultado y el diálogo de contexto con los temas;
  - `descendants` expande `StudyTemasPanel`;
  - la línea base de `study-workspace.tsx` baja a 661 líneas.

## Comandos y resultados

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit -p apps/web` | Sin errores |
| `npx eslint apps/web/src/features/study` | Sin errores |
| `npm run lint:boundaries` | Pasa |
| `npm run test:complete -- --group fast` | 3868 pasan, 0 fallan |
| `node tests/helpers/rediseno/verificar.mjs` | 207 de 207 |
| `npm run docs:check` | 0 problemas |

## Fallos, límites y omisiones

- Una corrida intermedia falló en `rediseno-foundation` («nunca se apaga el contorno»): el foco de las opciones de la práctica tenía `outline: 0`. Ahora conserva el contorno.

- No se vio en la app real con datos: el hilo con resultados necesita IA. La revisión ya lo marcaba como «sólo leído en código».
- Siguen fuera de este corte:
  - los temas de la ventana de herramienta como fichas con «Cambiar»;
  - la franja del día del repaso;
  - el PDF y el Word en las tarjetas de la sesión, el informe y el esquema.

## Primer paso pendiente

Abrir el pull request de este corte cuando el del corte 3 esté en main. Después sigue el corte 5, «Imágenes y esquemas» de Foxy.

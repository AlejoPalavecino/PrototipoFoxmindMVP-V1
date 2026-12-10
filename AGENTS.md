# Continuidad de ingeniería en FoxMind

## Base vigente

Empezar por docs/README.md, docs/implementation-roadmap.md y docs/foxmind-v1-functional-spec.md. Esta base se reconstruyó el 2026-11-07 por pedido explícito del usuario, contrastando código y aplicación real con Ego Lite. La documentación histórica fue retirada del árbol; no restaurarla como fuente de verdad ni inferir permisos desde antiguos commits/chats.

Precedencia: decisión humana vigente > especificación/decisión aprobada de esta base > comportamiento comprobado > memoria > hipótesis. Una divergencia debe señalarse, no resolverse cambiando silenciosamente reglas o aceptando un bug como contrato.

## Antes de editar

1. Inspeccionar rama, commit y árbol; preservar trabajo ajeno.
2. Leer arquitectura, guía de dominio, política documental y tarea activa cuando corresponda.
3. Confirmar alcance desde el pedido vigente. Un roadmap, captura o tarea anterior no autoriza producto, proveedor, datos, commits, publicación o despliegue.
4. Abrir registro propio antes de implementar según docs/work-log/README.md.

## Trabajo y documentación

- Aplicar controles proporcionales. Una pantalla exige roles/estados/responsive y evidencia real cuando corresponda; capturas no prueban por sí solas permisos o persistencia.
- Actualizar fuentes canónicas con el comportamiento, conforme a docs/documentation-policy.md. Mantener un único registro TTP por funcionalidad R2 en odd/tasks; coordinador único escritor.
- Cada agente usa registro propio. Agentes de sólo lectura devuelven evidencia atribuida al coordinador; no escriben fuera de su rol.
- Delegación con objetivo, contexto, superficies, prohibiciones, entregables y evidencia; no solapar escritores. El coordinador reconcilia resultados antes de marcar DONE.
- Conservar fallos, límites y resultados del candidato actual sin fabricar pruebas o atribución. Historial Git no sustituye el estado recuperable actual.

## Límites técnicos

No leer secretos ni acceder/modificar datos retenidos o servicios sensibles sin autorización específica. Usar cuentas sintéticas y recursos propios para QA. No ejecutar helpers de proveedor real por descubrimiento ni reutilizar configuraciones privadas históricas. No reiniciar/eliminar recursos ajenos, volúmenes retenidos o la antigua copia P3.

No hacer commits, push, PR, merge o despliegue sin autorización explícita. La entrega actual sólo autoriza revisión de UI/UX, reconstrucción documental y retiro de documentación anterior; no cambios de producto o proveedores pagos.

Las rutas docs/api/accounts-sessions.openapi.json y odd/tasks/grading-ai-issue-2.md son contratos vigentes consumidos por pruebas/CI. No eliminarlas para suprimir cobertura. El mapa documental describe únicamente la base actual; su parser y pruebas siguen activos.

## Cierre

Registrar cambios, comandos/resultados, fallos/omisiones, límites y primer paso pendiente. Actualizar roadmap/tarea sólo tras reconciliar evidencia. Distinguir implementado, verificado localmente, integrado, publicado y desplegado. No inventar hash de commit propio ni permisos de aislamiento.

Usar memoria como apoyo si está disponible; toda continuidad esencial debe quedar en repositorio. No guardar tokens, contraseñas, URLs con credenciales, prompts privados o datos personales reales en registros/capturas.

## Publicación autorizada actual

El 2026-11-08 el usuario autorizó commits, push, integración de todo el trabajo pendiente a main y dejar main como única rama. Seguir docs/work-log/2026-11-08-root-main-publication.md para el resultado comprobado. Esta autorización amplía el límite Git anterior de esta entrega; no concede despliegue, cambios de producto, proveedores reales ni acceso a datos retenidos.

El 2026-11-10 autorizó integrar la migración por dominios y sus correcciones verificadas a main, hacer push y conservar main como única rama. El registro vigente de esta publicación es docs/work-log/2026-11-10-root-architecture-publication.md; distingue verificación local, integración y publicación comprobada. No concede despliegue ni nuevos cambios funcionales.

El 2026-11-16 el usuario autorizó commits, integración en main y push de la arquitectura IA con SDK oficiales y perfiles persistentes por trabajo. El registro es docs/work-log/2026-11-16-root-ai-runtime-publication.md. Se preservan main y los otros worktrees con sus cambios ajenos. Esta publicación no concede despliegue, migración sobre datos retenidos ni activación real de Claude.

El 2026-11-24 el usuario autorizó commit y push a main de los pendientes de estabilidad (dirección del cliente detrás de un proxy de borde local, diagnóstico del 503 de Inicio, corrección de p5-integration, presupuesto del build de la API y disparo de CI en push a main). El registro es docs/work-log/2026-11-23-root-stability-followups.md. No concede despliegue.

El 2026-11-25 el usuario autorizó integrar en main y hacer push del pulido de Foxy AI y Mi Estudio (opciones de quiz mezcladas, velocidad y calidad de Gemini, rediseño «Mesa de trabajo»). El registro es docs/work-log/2026-11-24-root-foxy-study-polish.md. No concede despliegue ni activación de las visuales de Foxy.

El 2026-11-26 el usuario autorizó commit y push a main de los arreglos acotados de la auditoría (B1, B2, S10, S11, D13 y F10). El registro es docs/work-log/2026-11-26-root-audit-bounded-fixes.md. No concede despliegue.

El 2026-11-26 el usuario autorizó commit y push a main de los cupos compartidos S2–S5 de la auditoría, si las suites pasaban. El registro es docs/work-log/2026-11-26-root-audit-shared-limits.md. No concede despliegue.

El 2026-11-26 el usuario autorizó commit y push a main del rol de base con permisos mínimos (S1, sin RLS), si las suites pasaban, y aplicar ese cambio a su entorno local con local:up. El registro es docs/work-log/2026-11-26-root-audit-database-role.md. No concede despliegue.

El 2026-11-26 el usuario autorizó commit y push a main, corte por corte y con fast, owned-db y wrappers en verde, de la unificación del transporte web y de la admisión de la API (F1, F2 y D2 de la auditoría). El registro es docs/work-log/2026-11-26-root-audit-shared-transport.md. No concede despliegue.

El 2026-11-27 el usuario autorizó commit y push a main, subcorte por subcorte y con fast, owned-db y wrappers en verde, de F2 de la auditoría: retirar de los proxies web las reglas de dominio que la API ya valida. Antes de quitar cada regla hay que probar que la API rechaza lo mismo con el mismo código. Ya están agenda y Home; faltan los subcortes de aulas, TASK-007 a TASK-009. Rigen sus decisiones: la API decide el orden (sesión, permisos y conflicto antes que la forma), Home conserva la validación de la respuesta, y las divergencias se llevan a la API antes de retirar la regla. El tablero es odd/tasks/audit-shared-transport.md y el registro, docs/work-log/2026-11-26-root-audit-shared-transport.md. No concede despliegue.

El 2026-11-28 el usuario autorizó commit y push a main, con fast, owned-db y wrappers en verde, de F8 de la auditoría: reemplazar el plazo fijo de subida por uno según el tamaño (100 kB/s, mínimo 10 s) y conservar el corte por inactividad de 5 s, en la API y en los proxies. El registro es docs/work-log/2026-11-28-root-audit-upload-deadline.md. No concede despliegue.

El 2026-11-28 el usuario eligió la opción A de D3 y D4 de la auditoría (transporte HTTP propio extraído a platform/http, y una primitiva de colas propia sin dependencias nuevas ni migraciones) y autorizó commit y push a main corte por corte, con fast, owned-db y wrappers en verde. D3 va primero. Aprobó ampliar la regla de límites para que las capas de presentación importen sólo apps/api/src/platform/http/. Los tableros son odd/tasks/audit-api-transport.md y odd/tasks/audit-job-queues.md; el registro, docs/work-log/2026-11-28-root-audit-transport-queues.md. No concede despliegue.

El 2026-11-29 el usuario autorizó commit y push a main de S14 de la auditoría: prefijo `__Host-` en la cookie de sesión con `Secure` (el nombre sin prefijo queda sólo en HTTP local de loopback), con fast, owned-db y wrappers en verde. El registro es docs/work-log/2026-11-29-root-audit-host-cookie.md. No concede despliegue.

El 2026-11-29 el usuario eligió, de los restos de S7 y S8 de la auditoría, implementar A (purga a 30 días de las conversaciones de Foxy borradas, sin tocar lo publicado en aulas) y B (migración que agrega `created_at` a `classroom_ai_requests` y `activity_ai_requests`, con retención de 90 días), y autorizó commit y push a main corte por corte con fast, owned-db y wrappers en verde. El tablero es odd/tasks/audit-data-retention.md y el registro, docs/work-log/2026-11-29-root-audit-data-retention.md. El borrado de cuenta (C) y los pasos pendientes de S7 quedan sin autorizar. No concede despliegue ni operar sobre el entorno local del usuario.

El 2026-11-29 el usuario decidió el resto de S7 y S8:
- aislar cada regla de retención y verificar en el catálogo que ninguna tabla de la retención tenga un disparador que rechace borrados;
- conservar los recibos inmutables de Foxy;
- dejar como están las conversaciones de Foxy borradas que tienen publicaciones o visuales;
- escribir la especificación del borrado de cuenta (C), sin implementarla hasta que la apruebe;
- en S7, el usuario corre `rehash-classroom-codes --apply` en su entorno, y sólo después de que lo confirme se quita la lectura por SHA-256; no se regeneran los códigos de 6 dígitos;
- como deuda siguiente, eligió D11 y D12.

Autorizó commit y push a main corte por corte, con fast, owned-db y wrappers en verde. Los registros son docs/work-log/2026-11-29-root-audit-data-retention.md y el de D11/D12. No concede despliegue ni operar sobre el entorno local del usuario.

El 2026-11-30 el usuario decidió todo lo que quedaba de la auditoría y autorizó commit y push a main de todo el plan, corte por corte, con fast, owned-db y wrappers en verde:
- **Borrado de cuenta:**
  - 14 días de gracia;
  - el docente tiene que archivar antes sus aulas activas con alumnos;
  - la historia académica del alumno se conserva anonimizada;
  - el muro conserva el texto con el autor «Cuenta eliminada»;
  - se implementa detrás de una bandera apagada hasta una revisión legal.
- **Acceso a datos y base:**
  - SQL con tipos generados desde una base migrada, e identidad al mismo estilo (B5 y D5);
  - columna `linked_classroom_id` con clave foránea en carpetas de estudio (B4);
  - reglas B7 a B10.
- **Arquitectura:**
  - fragmentos SQL de acceso de aula en classrooms (D1);
  - `RequestContext` tipado en toda la API (D7);
  - imports de pruebas al código fuente y límites para las pruebas (D10);
  - los focos de complejidad más un tope de 30 con línea base congelada (D8);
  - D9, D6, D14 y los lectores de cuerpo de D3.
- **S7:** el usuario no tiene datos que conservar en su entorno local, así que se quita la lectura por SHA-256 sin el recálculo.
- **Orden:** primero el riesgo.

El tablero es odd/tasks/audit-closure.md y el registro, docs/work-log/2026-11-30-root-audit-closure.md. Las migraciones llegan al entorno local del usuario sólo cuando él corre `local:up`. No concede despliegue ni activar el borrado de cuenta.

Ese mismo día, el 2026-11-30, completó el borrado de cuenta y los tipos generados:
- se vacía el contenido de las conversaciones de Foxy que sostienen material publicado;
- se crea un limpiador de los archivos de visuales descartadas;
- las aulas activas vacías se archivan al pedir el borrado;
- además de los tipos generados, se verifica el SQL fijo con `PREPARE` contra una base migrada.

El 2026-12-02 el usuario autorizó commit y push a main de la propuesta de herramientas de Foxy y Mi Estudio (docs/product/foxy-estudio-herramientas-propuesta.md) y del prototipo de documentos (design/documentos-foxmind/). Las decisiones D1–D8, D5.1, D5.2 y D5.2a quedan en la propuesta. El registro es docs/work-log/2026-12-02-root-foxy-estudio-propuesta.md. No concede implementar fases, desplegar ni cambiar el producto.

El 2026-12-02, para F0 y S0 de esa propuesta, el usuario decidió:

- Autorizó commit y push a la rama `claude/exciting-ptolemy-7fjliu`. La integración en main se hará al terminar todo el trabajo, con su confirmación.
- La guía de redacción se aplica rechazando el apunte que la incumple.
- La calibración de S0 con `scripts/consumo-cuota-por-capacidad.sql` queda pendiente.

El registro es docs/work-log/2026-12-02-root-foxy-estudio-f0.md. No concede desplegar ni integrar en main todavía. Con la misma autorización siguió F1 (práctica con tipos de pregunta, corrección por niveles e informe); su registro es docs/work-log/2026-12-02-root-foxy-estudio-f1.md. Después siguió F2 (Mapa de temas, sugerencias de Foxy y estudio compartido con el docente, D5); su registro es docs/work-log/2026-12-03-root-foxy-estudio-f2.md. Después siguió F3 (compartir en varias aulas, material teórico docente y quiz docente con selección múltiple y desarrollo); su registro es docs/work-log/2026-12-03-root-foxy-estudio-f3.md. Después siguió F4 (esquemas interactivos dibujados por FoxMind: catálogo de tipos, «Ponete a prueba», Presentar y exportación como imagen y PDF); su registro es docs/work-log/2026-12-03-root-foxy-estudio-f4.md.

El 2026-12-03 el usuario pidió integrar en main todo ese trabajo (F0 a F4). El registro es docs/work-log/2026-12-03-root-foxy-estudio-main.md. No concede despliegue.

El 2026-12-07 el usuario aprobó la maqueta de rediseño (design/foxmind-rediseno/) y autorizó commit y push a main de la maqueta, su tablero y su registro, para que sirva de referencia a quien migre la aplicación. El registro es docs/work-log/2026-12-05-root-foxmind-rediseno-maqueta.md y el tablero, odd/tasks/foxmind-rediseno-maqueta.md. No concede despliegue ni implementar la migración en apps/: cada corte de esa migración necesita su propia autorización.

Ese mismo día, el 2026-12-07, el usuario aprobó el mapa de migración (docs/verification/rediseno-migracion-mapa.md) y decidió:

- en las contradicciones entre la maqueta y la especificación se conservan las reglas vigentes y se ajusta el diseño;
- la migración va pantalla por pantalla, con un pull request por corte contra main, sin merge ni despliegue por parte del agente;
- la corrección con IA pasa a ser a pedido en un corte propio, que puede reescribir odd/tasks/grading-ai-issue-2.md sin retirarlo ni renombrarlo;
- se quita el tope diario de IA por persona en un corte propio; el tope global sigue sin decidir;
- los títulos usan Bricolage Grotesque y las variables de marca son las de la maqueta.

Autorizó commit, push de rama y pull request del mapa, y el primer corte de código, Cimientos (variables del rediseño, componentes compartidos en apps/shared-ui/ e imágenes de Foxy), sin cambiar pantallas existentes. El registro es docs/work-log/2026-12-07-root-rediseno-migracion-mapa.md. Los demás cortes siguen necesitando su autorización. No concede push a main, merge ni despliegue.

El 2026-12-07, con el corte 1 (Cimientos) publicado en pull requests, el usuario autorizó el corte 2, Acceso: iniciar sesión, registro, verificación del correo, recuperación y cancelación del borrado con el diseño nuevo, más el botón, el campo y el diálogo del rediseño. Rigen sus decisiones del mapa: se conservan las reglas vigentes (contraseña de 16 a 128, verificación por enlace, nombre y apellido separados) y no se tocan contratos. Por eso este corte no agrega «Recordarme», la casilla de 13 años ni enlaces a términos que todavía no existen (AC-3, AC-5 y AC-6 siguen abiertas). El tablero es odd/tasks/rediseno-acceso.md y el registro, docs/work-log/2026-12-07-root-rediseno-acceso.md. Autoriza commit, push de rama y pull request; no concede push a main, merge ni despliegue.

## Pruebas locales con Gemini (preferencia vigente del usuario)

El 2026-11-08 el usuario pidió conservar y reutilizar la API key que cargó en `.env` de raíz para nuevas funcionalidades y cuando solicite levantar la app para probar. Usar `npm run local:up` (o `local:restart`): lee ese archivo, prepara sólo el entorno propio registrado en `.test-artifacts/local-app/owner.json` y ejecuta API/web con Gemini real. No reemplazar la clave ni cambiar a mocks sin avisar; si falta, detener la configuración del proveedor y solicitar restaurarla, sin buscar secretos históricos. No escribir la clave en memoria, documentación, código o Git. Las pruebas automatizadas aisladas conservan sus proveedores sintéticos por defecto y no deben gastar API por esta preferencia.

La configuración local completa, credenciales y cuentas de prueba quedan sólo en `.env` y `.test-artifacts/local-app/`, ignorados. `local:stop` detiene API/web y los contenedores Docker propios, validando su propietario y conservando contenedores, volúmenes, datos y configuración. No operar sobre los antiguos recursos P3/P4 ni volúmenes ajenos. Ver [arranque local](docs/engineering/local-development/README.md).

El 2026-12-07, con el corte 2 (Acceso) publicado en pull requests, el usuario autorizó el corte 3, Armazón. Decidió AR-1 a AR-4: se quita Ayuda del menú nuevo; «Tus aulas» muestra todas, con desplazamiento; Notificaciones pasa a ser un ítem con contador; el menú se estrena en Notificaciones. Por sus reglas del mapa, el quiebre sigue en 1000 px, los accesos a aulas sólo se ven con el menú expandido, el buscador usa la consulta actual (sumar estudiantes y carpetas, AR-5, cambia el contrato y va aparte) y el tope de IA no se toca. El aviso del 80 % se recuerda en el navegador (AR-6). El tablero es odd/tasks/rediseno-armazon.md y el registro, docs/work-log/2026-12-07-root-rediseno-armazon.md. Autoriza commit, push de rama y pull request por parte; no concede push a main, merge ni despliegue.

El 2026-12-07, con el corte 3 (Armazón) publicado en pull requests, el usuario autorizó el corte 4, Inicio. Decidió:
- IN-2: Inicio del estudiante muestra «Devoluciones nuevas» con el dato que ya calcula la API; se actualiza la especificación, que decía «sin bloques adicionales en Inicio»;
- IN-3: «Seguí donde dejaste» entra en este corte, con un módulo nuevo `study` en `/home`, sólo para estudiantes, leído de Mi estudio y sin IA;
- la tarjeta de un pendiente no muestra la cantidad de archivos del borrador: no se agrega ese campo al contrato.
- en «Seguí donde dejaste» se dice cuántas preguntas practicó, sin aciertos, por D2 («nunca como nota»); el tema propuesto es la sugerencia de Foxy de D2, la misma que se ve dentro de la carpeta.

Por las reglas del mapa se conservan el semáforo de tres niveles, el selector que confirma el aula al crear una actividad, el orden ascendente o descendente de Entregas y Consultas, la muestra de aulas con enlace al catálogo y la mini agenda compartida por ambos roles. El cambio de contrato va en su propia parte. El tablero es odd/tasks/rediseno-inicio.md y el registro, docs/work-log/2026-12-07-root-rediseno-inicio.md. Autoriza commit, push de rama y pull request por parte; no concede push a main, merge ni despliegue.

El 2026-12-08, con el corte 4 (Inicio) publicado en pull requests, el usuario autorizó el corte 5, Aulas («Sí, corte 5»). Decidió:
- AU-3: se conservan las reglas del asistente (archivo, división y año obligatorios) y se ajusta el diseño;
- entran como producto nuevo:
  - AU-7, fijar en el muro: sólo el docente, una publicación por aula, y fijar otra desfija la anterior;
  - AU-5, relacionar materiales y actividades con otros temas del plan;
  - AU-10, «Pedir lectura» de Foxy a pedido del docente, con cupo y saldo; se apaga la generación automática y las lecturas ya generadas se siguen mostrando;
  - AU-14, «Para reforzar» y «Lo que mejor te sale» en «Mi progreso» del estudiante, sólo de correcciones publicadas;
- AU-2, AU-4, AU-6, AU-8, AU-9, AU-12, AU-13 y AU-16: las recomendaciones del mapa (color derivado de la portada, autoguardado del borrador, Progreso e Historial del docente se conservan, «Salir del aula» en un menú del estudiante, el muro conserva título, tipo, editar y borrar, se conservan portada, reactivar y búsqueda, y una URL por pestaña con redirección desde `/mis-aulas?aula=`);
- AU-15: se retira la página `/files`; el endpoint y los datos de archivos se conservan.

AU-1 (corrección con IA) no entra: va en su propio corte. Cada cambio de contrato va en su propia parte, con su migración aditiva; las migraciones llegan al entorno local del usuario sólo cuando él corre `local:up`. El tablero es odd/tasks/rediseno-aulas.md y el registro, docs/work-log/2026-12-08-root-rediseno-aulas.md. Autoriza commit, push de rama y pull request por parte; no concede push a main, merge ni despliegue.

El 2026-12-09, con el corte 5 (Aulas) publicado en pull requests, el usuario autorizó el corte 7, Actividades («Sí, autorizo el corte 7»). Decidió:
- alcance: el diseño nuevo más «Cómo se corrige» (AT-12), con su migración aditiva;
- AT-12: con rúbrica, con nota o sin nota. Se elige al crear y se puede cambiar hasta la primera entrega; después queda fijo. Una actividad sin nota publica la devolución y cuenta para el cumplimiento, pero no para promedios, «Para reforzar» ni la distribución de notas; nunca cuenta como cero. La rúbrica es obligatoria sólo con rúbrica;
- AT-2: se conservan desarrollo, selección simple y selección múltiple con puntos, y verdadero o falso entra como atajo que crea una selección simple;
- AT-22: guardado explícito con «Guardar borrador», aviso de cambios sin guardar y el conflicto actual, sin cambiar el contrato;
- AT-13: la rúbrica por niveles Logrado, En proceso e Inicial se guarda como 10, 6,5 y 3 en `rubricMarks`, sin cambiar el contrato; un puntaje anterior que no coincide se muestra como número.

Por las reglas del mapa se conservan el resultado del quiz sólo al publicar (AT-18), la entrega bloqueada al confirmar (AT-17), publicar con confirmación y corregir con motivo (AT-15), notas de 0 a 10 (AT-14), retirar sólo sin participación (AT-7), temas y objetivo obligatorios (AT-5), revisar la evidencia antes de aplicar la propuesta (AT-9) y entregar con preguntas sin responder tras confirmar (D-P4). No entran duplicar (AT-20), el modo de entrega, las consignas estructuradas, el archivo extra del pedido, PowerPoint ni el aviso de Foxy terminada. La corrección con IA a pedido (AT-11, AT-16, D-C1) es el corte 14. Cada actividad tiene su dirección dentro del aula (AT-1), con redirección desde `/mis-aulas?aula=…&actividad=`. El tablero es odd/tasks/rediseno-actividades.md y el registro, docs/work-log/2026-12-09-root-rediseno-actividades.md. Autoriza commit, push de rama y pull request por parte; no concede push a main, merge ni despliegue.

El 2026-12-10, con el corte 7 (Actividades) publicado en pull requests y el corte 8 (Chat común) en curso con otro agente, el usuario autorizó el corte 12, Agenda: primero la presentación con el contrato actual y después, en partes propias con migraciones aditivas, tipos, colores y repetición. Decidió:
- AG-1: los eventos pasan de 3 categorías a 7 tipos (clase, reunión, tarea, evaluación, estudio, recordatorio y otro). Los existentes se convierten así: Clase sigue Clase, Evaluación sigue Evaluación y Actividad pasa a Tarea. Los repasos de Mi estudio pasan a crearse como Estudio; Mi estudio e Inicio se ajustan en la misma parte;
- AG-2 y AG-5: se agrega el rojo a la paleta, y el color de cada tipo se elige con «Cambiar colores» y se guarda en el navegador, sin API;
- AG-3: entran «de lunes a viernes», «el n-ésimo día de la semana de cada mes» y «días a elección», con final obligatorio y máximo 53 ocurrencias.

Por las reglas del mapa se conservan el final obligatorio de las series (AG-4), los avisos de la especificación, el horario de fin obligatorio y el título de hasta 160 caracteres (AG-6), los eventos de varios días, la zona horaria, el conflicto de revisión y el alcance «Solo este evento / Toda la serie» (AG-8). No entran las clases del aula ni el recordatorio automático (AG-7), ni «Deshacer» al eliminar, porque el borrado no tiene restauración. El tablero es odd/tasks/rediseno-agenda.md y el registro, docs/work-log/2026-12-10-root-rediseno-agenda.md. Autoriza commit, push de rama y pull request por parte; no concede push a main, merge ni despliegue.

El 2026-12-10, con el corte 12 (Agenda) publicado en pull requests y el corte 10 en curso con otro agente, el usuario autorizó el corte 13, Notificaciones y perfil, «con las recomendaciones del mapa»:
- NO-1: la bandeja nueva conserva el filtro por tipo, «marcar no leída», la agrupación por fecha y «Cargar más»;
- PE-1: el correo sigue siendo sólo de lectura;
- PE-2: la foto sale sólo del catálogo de avatares, sin subir imágenes;
- PE-3: Perfil y Configuración pasan a ser una sola pantalla, `/profile`, y `/settings` redirige a ella;
- PE-6: el borrado de cuenta conserva sus reglas y su bandera; sólo cambia la presentación;
- AC-4 y PE-5: el nombre sigue en dos campos, nombre y apellido;
- PE-4: los avisos por correo y el resumen semanal quedan fuera de alcance;
- D-P7: el saldo de IA del perfil usa la consulta vigente de cuota, sin tocar el tope (AR-7 es el corte 15).

NO-2 y NO-3 decían «Decidir»; rige la regla general del 2026-12-07 (se conservan las reglas vigentes y se ajusta el diseño). Por eso no entra «Deshacer» al marcar todas como leídas, porque no hay operación inversa, ni tipos nuevos de aviso o la agrupación «N entregas nuevas»: cada entrega sigue siendo un aviso. El tablero es odd/tasks/rediseno-notificaciones-perfil.md y el registro, docs/work-log/2026-12-10-root-rediseno-notificaciones-perfil.md. Autoriza commit, push de rama y pull request por parte; no concede push a main, merge ni despliegue.

El 2026-12-10, con el corte 13 (Notificaciones y perfil) publicado en pull requests, el usuario autorizó el corte 14, Corrección con IA a pedido («Sí, autorizo el corte 14»). Decidió:
- AU-1: la corrección con IA es sólo a pedido. Se apaga el encolado automático al entregar para todas las aulas y se quita de la web el interruptor del aula. El campo de la API y las columnas no se tocan;
- AU-1: las propuestas automáticas que ya existen se siguen mostrando, y el docente las puede usar o descartar como hasta ahora;
- AT-16: «Corregir con Foxy» descuenta del saldo de IA del docente, como ya lo hacía la automática. Hay una propuesta vigente por entrega a la vez; se puede volver a pedir después de usarla, descartarla o si falló, y cada pedido descuenta del saldo.

Por las reglas del mapa (D-C1) se reescribe `odd/tasks/grading-ai-issue-2.md` sin retirarlo ni renombrarlo, la propuesta pasa a proponer un nivel por criterio de la rúbrica y no entra «Deshacer» al descartar, porque no hay operación inversa. El tablero es odd/tasks/rediseno-correccion-ia.md y el registro, docs/work-log/2026-12-10-root-rediseno-correccion-ia.md. Cada cambio de contrato va en su propia parte, con su migración aditiva; las migraciones llegan al entorno local del usuario sólo cuando él corre `local:up`. Autoriza commit, push de rama y pull request por parte; no concede push a main, merge ni despliegue.

El 2026-12-10, con el corte 14 (Corrección con IA a pedido) publicado en pull requests, el usuario autorizó el corte 15, Tope de IA («Sí, autorizo el corte 15»). Decidió:
- AR-7: se quita el tope diario de IA por persona, en solicitudes y en dólares; cada cuenta queda con un único límite, el saldo mensual;
- se conserva el tope diario global como control operativo, con su mensaje «FoxMind alcanzó su límite diario general de IA», y `ai_usage_daily` sigue en uso.

El tablero es odd/tasks/rediseno-tope-ia.md y el registro, docs/work-log/2026-12-10-root-rediseno-tope-ia.md. Autoriza commit, push de rama y pull request por parte; no concede push a main, merge ni despliegue.

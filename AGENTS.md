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

El 2026-12-11 el usuario autorizó integrar en main la terminación del rediseño con un solo merge commit y el CI completo en verde, hacer push a main y cerrar los PR de la pila sin borrar ramas. El merge entró el 2026-12-12; el registro es docs/work-log/2026-12-11-root-rediseno-terminacion.md y el tablero, odd/tasks/rediseno-terminacion.md. No concede despliegue, ni correr local:up, ni tocar datos retenidos.

El 2026-12-14 el usuario autorizó un commit en main con todo el árbol de trabajo («Haz un commit de los cambios del árbol de trabajo con un mensaje adecuado»): la auditoría de backend y base del 13 de diciembre (docs/work-log/2026-12-13-root-backend-database-audit.md), el bloque 1 de seguridad (docs/work-log/2026-12-14-root-audit-security-hardening.md, tablero odd/tasks/audit-security-hardening.md) y la limpieza de frontend (docs/work-log/2026-12-14-root-frontend-cleanup.md). Después autorizó el push a main («Sí, push»). No concede pull request ni despliegue.

El 2026-12-14 el usuario pidió resolver los hallazgos de la auditoría del frontend: primero una issue y después PRs asociadas de unas 400 líneas, encadenadas si pasan ese tope, y autorizó al agente a aplicar sus recomendaciones en las decisiones ambiguas. La issue es #169, el tablero es odd/tasks/audit-frontend-remediation.md y el registro, docs/work-log/2026-12-14-root-frontend-audit-remediation.md. Autoriza crear la issue, ramas, push de rama y pull requests; no concede merge, push a main ni despliegue.

Después autorizó integrar en main esos pull requests en orden («Sí, integrá los PR en main en orden»). Se integraron con un merge commit por PR, en el orden de cada cadena, sobre la rama claude/front-audit-integracion, con el CI completo en verde antes de mover main. La pila de backend de la otra sesión (#167, #168, #176, #186, #194 y #195) no entra. No concede despliegue.

El 2026-12-14 el usuario pidió completar los cinco bloques de la auditoría de backend y base del 13 de diciembre, y aceptó las recomendaciones en las decisiones abiertas:

- NS2: conservar la regla vigente (la reserva vencida no se le cobra al usuario) y registrar su exposición en el control diario; lo confirmó al ver que cobrar contradecía la guía de IA;
- NC2: cifrado de volumen y backups, sin cifrado por columna;
- NC5: la API habla SMTP sólo con un relay local, que sale con TLS verificado, sin elegir proveedor;
- P1: actualizar la caracterización de errores;
- P7: sin librería de esquemas;
- ND9: queda fuera.

Autorizó abrir la issue #166, ramas y PRs encadenadas de unas 400 líneas de autoría, e integrarlas en main con merge commit cuando su CI completo esté en verde. El tablero es odd/tasks/audit-backend-remediation.md y el registro, docs/work-log/2026-12-14-root-audit-backend-remediation.md. No concede despliegue, correr local:up, operar sobre datos retenidos ni prender la bandera del borrado de cuenta.

El 2026-12-28 el usuario aprobó la maqueta de las herramientas docentes de Foxy (design/foxy-herramientas/) y pidió pasarla a la aplicación: «que Foxy AI se vea igual que la maqueta», sin símbolos sueltos en los textos, y «validá y probá cada una de las herramientas haciendo uso de la inteligencia artificial» en la app local, con un aula y un perfil de prueba. Reemplaza a FX-2 (la actividad vuelve a armarse en Foxy) y a los accesos «Convertir en actividad» y «Guardar en la biblioteca», que pasan a «Llevar al aula», desde donde ahora también se asigna. No cambia contratos ni datos. El tablero es odd/tasks/foxy-herramientas-app.md y el registro, docs/work-log/2026-12-28-root-foxy-herramientas-app.md. No concede commit, push ni despliegue, ni activar Claude. El 2026-12-29 autorizó el commit de este trabajo («Sí, sólo Foxy»); no concede push ni despliegue.

El 2026-12-29 el usuario pidió un plan de accesibilidad (contraste, tamaño, fuente para dislexia, opciones a la vista y lectores de pantalla). La propuesta es docs/product/accesibilidad-propuesta.md y el registro, docs/work-log/2026-12-29-root-accesibilidad-plan.md. Decidió A2: las preferencias de accesibilidad se guardan en la cuenta y persisten entre sesiones. Decidió también que leer en voz alta entra en el plan, como etapa 3. Las demás decisiones de la propuesta siguen abiertas. La propuesta y su registro se subieron a la rama `claude/funny-meitner-0p3wvc`. Pidió además la issue #235, con el alcance y los criterios de aceptación. No concede implementar, cambiar contratos, pull request, push a main ni despliegue.

Ese mismo día, el 2026-12-29, autorizó la etapa 0 y la maqueta («Sí, arrancá con la etapa 0 y la maqueta»), con las recomendaciones de la issue #235: el mecanismo de preferencias, los tamaños de letra relativos, los colores a variables, axe en la suite, el contraste por tema y la maqueta en design/accesibilidad/. La etapa 0 no cambia lo que se ve. El tablero es odd/tasks/accesibilidad.md y el registro, docs/work-log/2026-12-29-root-accesibilidad-etapa-0.md. Autoriza commit y push a la rama `claude/funny-meitner-0p3wvc`. No concede la etapa 1 (necesita la maqueta aprobada), contratos, migraciones, pull request, push a main ni despliegue.

El 2026-12-30 el usuario aprobó la maqueta con las siete recomendaciones de su README y autorizó la etapa 1 de la issue #235 («Si comencemos con la etapa 1»): el panel «Accesibilidad», el contraste alto, las dos fuentes, el espaciado, las preferencias guardadas en la cuenta con su contrato y su migración aditiva, y los arreglos H5, H6, H7 y H9. El tablero es odd/tasks/accesibilidad.md (TASK-007 a TASK-012) y el registro, docs/work-log/2026-12-30-root-accesibilidad-etapa-1.md. Autoriza commit y push a la rama `claude/funny-meitner-0p3wvc`; la migración llega al entorno local del usuario sólo cuando él corre `local:up`. No concede las etapas 2 y 3 (el botón «Escuchar» es de la etapa 3), pull request, push a main ni despliegue.

El 2026-12-31 el usuario autorizó abrir el pull request de esa rama contra main («Sí, abrí el pull request contra main»). No concede merge, push a main ni despliegue.

Ese mismo día, el 2026-12-31, autorizó seguir el pull request #237 y corregir lo que fallara («Sí, seguí el pull request y corregí lo que falle»), lanzar la corrida completa de GitHub e integrarlo en main si quedaba todo en verde («Si queda todo en verde, integralo en main»). Se integró con un merge commit (`d28799e`).

Después pidió la etapa 2 de la issue #235, lector de pantalla y teclado («Cuando esté integrado, arrancá con la etapa 2»). El tablero es odd/tasks/accesibilidad.md (TASK-013 en adelante) y el registro, docs/work-log/2026-12-31-root-accesibilidad-etapa-2.md. Autoriza commit y push a la rama `claude/funny-meitner-0p3wvc`. No concede la etapa 3, contratos, migraciones, pull request, merge, push a main ni despliegue.

Ese mismo día, el 2026-12-31, con la etapa 2 terminada en su rama, autorizó abrir su pull request contra main e integrarlo si los controles quedan en verde («Sí, abrí el pull request e integralo si queda en verde»). Se integró como #240 con un merge commit (`a0d1750`). No concede la etapa 3 ni despliegue.

Ese mismo día, el 2026-12-31, pidió la etapa 3 de la issue #235, leer en voz alta, para después de integrar el #240 («Cuando esté integrado, arrancá con la etapa 3»), y su pull request contra main («Cuando termines la etapa 3, abrí el pull request»). El tablero es odd/tasks/accesibilidad.md (TASK-019 en adelante) y el registro, docs/work-log/2026-12-31-root-accesibilidad-etapa-3.md. Autoriza commit, push a la rama `claude/funny-meitner-0p3wvc` y abrir ese pull request. Después autorizó integrarlo en main si queda todo en verde («Si queda todo en verde, integrá también la etapa 3»). Se integró como #243 con un merge commit (`bc52afc`). Ese mismo día pidió actualizar el estado en los documentos y abrir su pull request («Sí, actualizá los tres documentos y abrí el pull request»). Se integró como #244 con un merge commit (`40b4936`). No concede contratos, migraciones, un proveedor de voz pago ni despliegue.

El 2027-01-02 el usuario decidió subir de 3 a 10 s el plazo para dibujar en el servidor los PNG de Foxy, el esquema y la comparación de aperturas, y autorizó commit y push a la rama `claude/dreamy-hopper-m48jvq` («10 s, commit y push»). El registro es docs/work-log/2026-12-31-root-plazo-dibujo-esquemas.md. Después autorizó abrir su pull request contra main («Abrir pull request»), seguirlo y corregir lo que falle («Seguir el pull request»), e integrarlo si queda todo en verde («Si queda todo en verde, integralo en main»), con la corrida completa antes («Lanzá también full-suite antes de integrar»). Entre ese pull request, el #245, y el #246 de otra sesión, que resolvía lo mismo, eligió el primero («Integrar 245, cerrar 246»). No concede despliegue.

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

El 2026-12-10, con el corte 7 (Actividades) publicado en pull requests, el usuario autorizó el corte 8, Chat común («Dale, autorizo el corte 8»). Decidió:
- FX-7: la barra del chat queda como en la maqueta, con Herramientas, Historial y Nueva conversación. Las creaciones pasan a una sección del Historial, con sus filtros, y las fuentes (biblioteca y adjuntos) se eligen desde el redactor. La especificación se actualiza en el corte que cambia cada pantalla (9 para Foxy, 11 para Mi estudio);
- el redactor muestra el saldo de IA usado y, con el saldo agotado, avisa antes de enviar con la fecha en que se renueva y conserva lo escrito. Usa el contrato de cuota actual; el rechazo del servidor queda como respaldo.

Por las reglas del mapa, la espera muestra sólo las etapas que el servidor prueba (FX-5) y no se inventan pasos. El corte 8 construye en apps/shared-ui/ la cáscara del chat, la ventana de herramienta y la tarjeta de resultado, sin cambiar pantallas existentes: Foxy las adopta en el corte 9 y Mi estudio en el 11. El tablero es odd/tasks/rediseno-chat.md y el registro, docs/work-log/2026-12-10-root-rediseno-chat.md. Autoriza commit, push de rama y pull request por parte; no concede push a main, merge ni despliegue.

El 2026-12-10, con el corte 8 (Chat común) publicado en pull requests, el usuario autorizó el corte 9, Foxy docente («Seguí con el 9»). Decidió:
- FX-2: «Crear una actividad» lleva a Actividades. Foxy ofrece la herramienta, pide el aula y abre «Crear con Foxy» en Actividades de esa aula con el contexto cargado. Se actualiza la especificación, que la describía dentro de Foxy;
- entran como producto nuevo:
  - FX-1: campos propios del plan (duración, modo de trabajo, qué incluir) y de la rúbrica (niveles y criterios), en una línea legible por código dentro del pedido, sin tocar el contrato ni los perfiles guardados;
  - FX-3: quiz mixto con cuatro formatos y el texto libre opcional;
  - FX-8: sumar el plan a la agenda, creando el evento desde el cliente con el alta actual de Agenda y pidiendo la fecha;
  - FX-9: «Copiar» y «Otra versión», que consume saldo;
- las recomendaciones del mapa:
  - FX-10: renombrar y borrar desde el Historial;
  - FX-11: la dirección `/foxy-ai/<id>`, con redirección desde `?chat=`;
  - FX-12: el recurso editable se crea en la primera acción sobre la tarjeta;
  - el extracto en las fuentes citadas, en su propia parte.

Por las reglas del mapa se conservan:
- FX-4: en contexto general, sólo adjuntos;
- FX-5: sólo las etapas reales;
- FX-6: guardar en el aula con destino, preparación, revisión y confirmación.

Cada cambio de contrato va en su propia parte. El tablero es odd/tasks/rediseno-foxy.md y el registro, docs/work-log/2026-12-10-root-rediseno-foxy.md. Autoriza commit, push de rama y pull request por parte; no concede push a main, merge ni despliegue.

El 2026-12-10, con el corte 9 (Foxy docente) publicado en pull requests, el usuario autorizó el corte 10, Documentos («Seguí con el corte 10»). Decidió:
- DO-1: el PDF se sigue armando con pdf-lib en el navegador, ampliando la hoja FoxMind; la vista previa «Así queda el PDF» muestra ese mismo PDF, con «Imprimir» y «Descargar PDF». No hay servidor nuevo;
- DO-2: la franja y el acento de la hoja llevan el color de la materia, como D7 (pino si no hay); el dibujo de la franja y la cabecera sigue la maqueta;
- DO-8: pasan a la hoja nueva el plan de clase y la rúbrica, y se suman como descargas nuevas el plan de repaso y la práctica y los ejercicios de Mi estudio. El quiz docente no se descarga;
- las recomendaciones del mapa:
  - DO-4: ningún bloque se parte entre hojas (uno más largo que una hoja sigue en la siguiente con «sigue»), «Hoja n de N», notas al margen junto al bloque y se conserva el justificado;
  - DO-7: el dibujo de los esquemas se adapta a la maqueta sin restringir el modelo, con «Ponete a prueba» por toque y un banco de opciones;
  - DO-3: el PDF publicado en Biblioteca queda como está, para un corte aparte;
  - DO-9: la plantilla anterior se conserva para lo guardado;
  - DO-10: no se migran `#/documentos` ni `#/hoja/<id>`.

Por las reglas del mapa se conservan DO-5 (se imprime y descarga la revisión guardada) y DO-6 (Presentar paso a paso a pantalla completa). Cada cambio de contrato va en su propia parte. El tablero es odd/tasks/rediseno-documentos.md y el registro, docs/work-log/2026-12-10-root-rediseno-documentos.md. Autoriza commit, push de rama y pull request por parte; no concede push a main, merge ni despliegue.

Ese mismo día, el 2026-12-10, pidió conectar el color de la materia en una parte aparte del corte 10 («Sí, conectá el color de la materia en una parte aparte»): es la parte 10g, en el mismo tablero y registro.

El 2026-12-10, con el corte 10 (Documentos) publicado en pull requests, el usuario autorizó el corte 11, Mi estudio («Seguí con el corte 11»). Decidió:
- ES-11: «Estudiar esta aula» muestra una vista previa con una consulta nueva de sólo lectura del plan del aula; la carpeta se crea recién cuando el estudiante confirma;
- ES-9: «Cómo te lo explico» y el tema en Imagen entran como un campo nuevo del comando `GENERATE`, en su propia parte;
- ES-10: entran «Guardar como apunte» desde una explicación (comando nuevo `SAVE_TURN_AS_NOTE`), «Deshacer» al descartar una creación y el análisis del programa en segundo plano;
- entran los contratos que pide la maqueta, cada uno en su propia parte y sólo sumando campos:
  - `progressShared` en el resumen de la carpeta, para «Compartida / Sólo vos»;
  - `subject`, `bannerKey` y `topicCount` en las aulas del listado, para «Aulas que todavía no estudiás acá»;
  - `createdAt` en turnos y creaciones, guardado en el estado de la carpeta sin migrar tablas, para el historial por día;
  - `locator` y `quote` en las fuentes citadas, para «Se apoyó en».

Por las reglas del mapa se conservan:
- ES-1 a ES-4: compartir apagado por defecto, las conversaciones no se comparten, un solo consentimiento con versión y la confirmación de edad;
- ES-5: sólo las etapas reales;
- ES-6: las herramientas que se apoyan en materiales no se envían sin fuentes;
- ES-8: Foxy sólo sugiere temas débiles y practicar exige temas;
- ES-7: las capacidades que la maqueta no muestra (archivar, búsqueda, varias conversaciones, adjuntos, detener, cambiar el aula vinculada, biblioteca, «Qué me está costando», los cinco estados del mapa, estrategia compartida y edición del plan de repaso) se conservan y tienen su lugar.

Se conservan las rutas `/carpetas-de-estudio[/<id>]`. El tablero es odd/tasks/rediseno-estudio.md y el registro, docs/work-log/2026-12-10-root-rediseno-estudio.md. Autoriza commit, push de rama y pull request por parte; no concede push a main, merge ni despliegue.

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

El 2026-12-10, con los cortes 1 a 15 publicados en pull requests, el usuario autorizó el corte 16, Cierre («Sí, autorizo el corte 16»): retirar las capas Brújula, Paridad, Expedición y 3D, sus variables, tipografía e imágenes, `AppNavbar` y las pruebas que las leían, y sumar la galería nueva. Como los cortes 8 a 11 y 12 a 15 salieron en dos cadenas desde el 7e, la primera parte une las dos sin cambios propios, salvo los conflictos. Por la regla de lectura del mapa, se retira sólo lo que ninguna pantalla usa y se conserva `public/brujula/`, que da el sprite, la mascota y los avatares. Los datos persistidos no se tocan. El tablero es odd/tasks/rediseno-cierre.md y el registro, docs/work-log/2026-12-10-root-rediseno-cierre.md. Autoriza commit, push de rama y pull request por parte; no concede push a main, merge ni despliegue.

El 2026-12-11, después de una revisión del rediseño contra la maqueta, el usuario autorizó arreglar en un pull request aparte que, en escritorio, el diálogo «Temas» de la carpeta de Mi estudio no mostrara los temas («Sí, arreglalo»). El tablero es odd/tasks/rediseno-estudio.md (TASK-015) y el registro, docs/work-log/2026-12-11-root-rediseno-estudio-temas-escritorio.md. Autoriza commit, push de rama y pull request; no concede push a main, merge, despliegue ni migrar la isla del tema anterior.

El 2026-12-11 el usuario autorizó, en un pull request aparte, que el pie de la corrección deje de flotar («Seguí con la barra flotante de Corregir»). El tablero es odd/tasks/rediseno-actividades.md (TASK-011) y el registro, docs/work-log/2026-12-11-root-rediseno-corregir-pie.md. Autoriza commit, push de rama y pull request; no concede push a main, merge ni despliegue.

El 2026-12-11 el usuario autorizó, en un pull request aparte, que la confirmación de Agenda use el aviso común arriba a la derecha («Seguí con los avisos de Agenda»). El tablero es odd/tasks/rediseno-agenda.md (TASK-006) y el registro, docs/work-log/2026-12-11-root-rediseno-agenda-avisos.md. Autoriza commit, push de rama y pull request; no concede push a main, merge ni despliegue.

El 2026-12-11 el usuario pidió terminar el rediseño («Terminá todo lo que haya quedado inconcluso…») y decidió:

- migrar ahora las islas del tema anterior (Foxy, carpeta de Mi estudio y avisos de Inicio) y retirar lo que quede sin uso, Fredoka incluida;
- los ajustes de fidelidad: repetición y selectores de Agenda, cupo sin dólares, riel del asistente y «Organizar mi repaso» de Mi estudio, tablas sin líneas y «Volver a Foxy»;
- en producto: Corregir como la maqueta («Guardar borrador», «Publicar devolución», devolución debajo de la entrega), los estados de AT-23, PDF, Word y «Convertir en actividad» en las tarjetas de Foxy con retirar material en Biblioteca, y DO-3;
- AU-11, AT-4, AT-19 y AT-21 quedan fuera.

Autorizó commit, push de rama y pull request por parte y, al final, integrar la pila en main, resolver el conflicto de docs/engineering/study/README.md, correr las suites, hacer push a main y cerrar los pull requests de la pila. El tablero es odd/tasks/rediseno-terminacion.md y el registro, docs/work-log/2026-12-11-root-rediseno-terminacion.md. No concede despliegue.

Ese mismo día, el 2026-12-11, completó la terminación del rediseño:

- «Retirar» en Biblioteca con «Deshacer», que manda el borrado al cerrarse el aviso, sin tocar la API;
- «Volver a Foxy» va en la URL;
- AT-23 usa «Sin entrega» y no crea un dato de ausencia;
- las tarjetas de Foxy usan los generadores existentes y `activity-draft`;
- DO-3 lleva la hoja FoxMind a src/core con una versión de render nueva, sin regenerar los PDF ya publicados; esta decisión reemplaza la del 2026-12-10.

El 2026-12-11, para DO-3, el usuario decidió:

- el PDF v3 con la hoja FoxMind lleva las mismas etiquetas de accesibilidad que v2 antes de integrarse;
- aprobó la capa src/core/render, con su regla de límites;
- aprobó la migración aditiva que habilita `foxy-pdf-v3` en `foxy_publications`, que llega a su entorno local cuando corre `local:up`;
- aprobó que la API lea las fuentes e imágenes desde apps/web/public/foxmind;
- aprobó subir de 3 a 10 s el plazo del generador de PDF;
- aprobó que la hoja dibuje los signos ≤, ≥ y ≠.

El 2026-12-11, con el corte 16 publicado en pull requests, el usuario pidió: «Corregí la carrera de las pestañas del aula en un corte aparte». El corte corrige una falla de la parte 5a: después de Atrás, la pestaña del aula no seguía a la dirección si Next cancelaba la navegación. Esa falla dejó en rojo la integración de #144, #145 y #150. El tablero es odd/tasks/aulas-pestanas-historial.md y el registro, docs/work-log/2026-12-11-root-aulas-pestanas-historial.md. Se interpreta, como en los demás cortes, que autoriza commit, push de rama y pull request; no concede push a main, merge ni despliegue. El código llegó a main con la integración del rediseño; el 2026-12-12 el usuario autorizó llevar a main el tablero y el registro, y cerrar los pull requests del rediseño ya contenidos en main.

El 2026-12-19 el usuario pidió completar los 10 cortes del orden propuesto en la revisión de fidelidad (docs/verification/2026-12-18-rediseno-fidelidad.md), hasta el décimo («Detalles» y retiro del CSS sin uso). Pidió además un pull request por corte y mergearlos en main uno por uno («hace su PR y anda a mergearlos uno por uno»). Los cortes 1 (capa común) y 2 (cargador «Foxy trabajando») ya estaban hechos en la rama.

- Autoriza commit, push de la rama `claude/gifted-ritchie-kcszsn`, un pull request por corte y su merge en main con merge commit, con el CI en verde. Después de cada merge, la rama se reinicia desde main.
- Rige la regla del 2026-12-07: se conservan las reglas vigentes y se ajusta el diseño. Ningún corte cambia contratos ni migra datos.
- Las decisiones abiertas de la sección 8 de la revisión no las tomó el usuario, así que quedan como están:
  - el orden de Entregas y Consultas;
  - las diferencias elegidas por un agente;
  - los íconos Lucide;
  - el texto que se escribe de a poco;
  - «Copiar» y «Otra versión» en Mi estudio;
  - «Convertir en actividad» desde una respuesta libre.

El tablero es odd/tasks/rediseno-fidelidad.md y cada corte tiene su registro en docs/work-log. No concede despliegue, correr local:up ni tocar datos retenidos.

El 2026-12-21, después de la revisión visual de las pantallas del corte 10, el usuario autorizó corregir todo lo encontrado en un corte aparte, con su pull request y su merge en main con el CI en verde («Sí, corregí todo en un corte aparte y mergealo»). Incluye que en la bienvenida el botón principal sea el primer paso, como en la maqueta. Siguen sin decidir las decisiones abiertas de la sección 8. El tablero es odd/tasks/rediseno-fidelidad.md (TASK-011) y el registro, docs/work-log/2026-12-21-root-rediseno-revision-visual.md. No concede despliegue, correr local:up ni tocar datos retenidos.

El 2026-12-22 el usuario aceptó las recomendaciones para las decisiones abiertas de la sección 8 de la revisión de fidelidad («Sí, aplicá las recomendaciones y arrancá con los cuatro cortes»):

- Inicio docente repone el control de orden de Entregas y Consultas, como dice la especificación;
- las diferencias que eligió un agente se quedan: «Retomá» con tres creaciones, «Algo que quieras que tenga» en todas las herramientas de Mi estudio, la tira de cinco días, sin mosaico «Crear aula» y los textos de Acceso;
- los íconos siguen siendo Lucide, con trazo 1,8;
- las respuestas de Foxy muestran el texto real a medida que llega, y la vista deja arriba el inicio del intercambio en vez de seguir el final;
- «Copiar» y «Otra versión» entran en Mi estudio y en la respuesta libre de Foxy docente. «Otra versión» avisa que usa saldo de IA;
- «Convertir en actividad» y «Guardar en la biblioteca» desde una respuesta libre quedan para un corte aparte, sin autorizar, porque pueden cambiar el contrato.

Autoriza cuatro cortes (orden, íconos, vista del chat y acciones de la respuesta), cada uno con commit, push de la rama `claude/gifted-ritchie-kcszsn`, pull request y merge en main con el CI en verde. Ninguno cambia contratos ni datos. El tablero es odd/tasks/rediseno-fidelidad.md (TASK-012 a TASK-015) y cada corte tiene su registro. No concede despliegue, correr local:up ni tocar datos retenidos.

Ese mismo día, el 2026-12-22, el usuario autorizó corregir también el diálogo «Agregar material» de Mi estudio, que se veía sin estilos («Sí, corregí también el diálogo «Agregar material»»). Va como quinto corte, con las mismas condiciones: su pull request y su merge en main con el CI en verde, sin cambiar contratos ni datos. El tablero es odd/tasks/rediseno-fidelidad.md (TASK-016) y el registro, docs/work-log/2026-12-22-root-rediseno-agregar-material.md.

Ese mismo día, el 2026-12-22, el usuario autorizó corregir también la alineación del selector del Semáforo de Inicio docente («Sí, corregí también la alineación del selector del Semáforo»). Va como sexto corte, con las mismas condiciones: su pull request y su merge en main con el CI en verde, sin cambiar contratos ni datos. El tablero es odd/tasks/rediseno-fidelidad.md (TASK-017) y el registro, docs/work-log/2026-12-22-root-rediseno-selector-semaforo.md.

Ese mismo día, el 2026-12-22, el usuario pidió seguir con «Convertir en actividad» desde una respuesta libre («Seguí con «Convertir en actividad» desde una respuesta libre»). Va como séptimo corte y se interpreta, como en los anteriores, que incluye su pull request y su merge en main con el CI en verde, sin cambiar contratos ni datos. «Guardar en la biblioteca» desde una respuesta libre sigue sin autorizar. El tablero es odd/tasks/rediseno-fidelidad.md (TASK-018) y el registro, docs/work-log/2026-12-22-root-rediseno-respuesta-actividad.md.

Ese mismo día, el 2026-12-22, el usuario autorizó «Guardar en la biblioteca» desde una respuesta libre de Foxy docente («Sí, sumá «Guardar en la biblioteca» desde una respuesta libre»). Va como octavo corte, con su pull request y su merge en main con el CI en verde, sin cambiar contratos ni datos. Rige FX-6: destino, preparación, revisión y confirmación. El tablero es odd/tasks/rediseno-fidelidad.md (TASK-019) y el registro, docs/work-log/2026-12-22-root-rediseno-respuesta-biblioteca.md.

Ese mismo día, el 2026-12-22, el usuario pidió terminar todo lo visual: «quiero que termines toda la implementación de lo visual, o sea, que la aplicación real, digamos, tenga el diseño visual parecido a la maqueta. Así que apuntemos a eso. Realizar cada una de las tareas, de los pasos, de las implementaciones y avísame cuando ya esté todo implementado y dentro del proyecto mergeado». Autoriza implementar las diferencias de docs/verification/2026-12-22-rediseno-pendientes.md por cortes, cada uno con commit, push de la rama `claude/gifted-ritchie-kcszsn`, pull request y merge en main con el CI en verde, y avisar al final. Se conservan las reglas vigentes y las decisiones ya tomadas, y ningún corte cambia contratos ni datos. El tablero es odd/tasks/rediseno-fidelidad.md (TASK-020 en adelante) y cada corte tiene su registro. No concede despliegue, correr local:up ni tocar datos retenidos.

Ese mismo día, el 2026-12-22, el usuario pidió, para docente y estudiante: que un nombre largo de unidad no tape el campo Tema; que los campos de texto crezcan solos, sin manija; íconos SVG en las herramientas; esquemas para el docente con un estilo propio de FoxMind, «no plano»; y temas ordenados al elegirlos en una herramienta. El tablero es odd/tasks/herramientas-esquemas.md y el registro, docs/work-log/2026-12-22-root-herramientas-esquemas.md. No cambia contratos ni datos. Después autorizó correr la suite completa y, si pasa, hacer el commit y subirlo a main («Sí, corré y subilo»). La suite dejó un recorrido con navegador en rojo, que también falla sin estos cambios; el 2026-12-23, informado de eso, pidió el commit («Haz un commit de los cambios del árbol de trabajo con un mensaje adecuado»). Después autorizó el push a main con esa falla pendiente («Subilo a main»). No concede despliegue ni habilitar las visuales docentes, que siguen apagadas en su configuración.

El 2026-12-24 el usuario autorizó corregir el 503 al leer archivos en simultáneo («Sí, corregilo»). El registro es docs/work-log/2026-12-24-root-lecturas-simultaneas-archivos.md. Ese mismo día autorizó el commit y el push a main cuando terminen las pruebas («cuando terminen las pruebas, hacé el commit y subilo a main»). No concede despliegue.

Ese mismo día, el 2026-12-24, el usuario autorizó medir las subidas simultáneas de archivos y ampliar su límite («sí, medí las subidas simultáneas y ampliá el límite»). El registro es docs/work-log/2026-12-24-root-subidas-simultaneas-archivos.md. No concede despliegue.

El 2026-12-26 el usuario autorizó corregir el rechazo de archivos limpios por el tiempo del antivirus («Sí, corregilo») y desactivar para eso 297 firmas de phishing por correo, informado del riesgo («Sí, desactivalas»). El registro es docs/work-log/2026-12-26-root-tiempo-antivirus.md. Ese mismo día autorizó el commit y el push a main de este cambio y del de subidas simultáneas, al terminar las pruebas («cuando terminen las pruebas, hacé el commit y subilo a main»). No concede despliegue.

El 2026-12-28 el usuario pidió combinar Gemini y Claude según cuál sea mejor en cada caso y autorizó sólo el primer paso: preparar Claude apagado (formatos, texto progresivo y razonamiento) y armar la comparación de modelos («Adapto formatos, texto progresivo y comparación; sin commit ni clave»). El tablero es odd/tasks/ai-provider-comparison.md y el registro, docs/work-log/2026-12-28-root-comparacion-modelos-ia.md. No concede commit, push, despliegue, cargar una clave de Anthropic, gastar API, activar Claude ni elegir modelo por herramienta. Ese mismo día autorizó el segundo paso, medir Gemini y Claude con los casos sintéticos, con sus claves en `.env` y un tope de USD 2, y detenerse ahí. Después pidió corregir la falla de los apuntes con Gemini, con uno o dos pedidos y sin commit. Por último aprobó la tabla de modelo por herramienta del registro: Claude Sonnet en Foxy docente, actividades, corrección y creaciones de Mi estudio; Claude Haiku en el chat de Mi estudio, la lectura del programa y el análisis del estudiante; Gemini en imágenes y visuales. Claude sigue apagado: no concede commit, activarlo, cambiar código o configuración, ni gastar más API.

Ese mismo día, el 2026-12-28, el usuario pidió terminarlo: «hagas las pruebas necesarias», «dejes configurados esos modelos para las distintas tareas en las que son mejores», «toma una decisión vos mismo, basado en datos y en rendimiento, y avísame solamente cuando ya esté todo integrado en main, con sus commits». Autoriza medir, los cambios de código y la migración aditiva que separa el modelo del chat de Mi estudio, commit y push a main. Reemplaza los límites anteriores de commit, código y configuración. Claude se enciende con `AI_ANTHROPIC_ENABLED=true` en el `.env` del usuario, que lo pone él. No concede despliegue ni tocar datos retenidos.

# Política de privacidad: estudio compartido con el docente

**Estado:** creada el 3 de diciembre de 2026 junto con F2 de la [propuesta de herramientas de Foxy y Mi Estudio](foxy-estudio-herramientas-propuesta.md#11-datos-de-estudio-compartidos-con-el-docente-d5). Hoy cubre sólo el estudio compartido (D5). FoxMind no tenía antes una política de privacidad escrita.

**No es un texto legal revisado.** El usuario decidió activar D5 sin esperar una revisión legal y asumió ese riesgo (D5.2). Antes de llegar a producción con estudiantes reales conviene revisarla con un abogado. El marco a considerar incluye la Ley 25.326 de Protección de Datos Personales y la autonomía progresiva del Código Civil y Comercial.

## Qué es privado en Mi Estudio

Las carpetas de Mi Estudio son privadas: chats con Foxy, respuestas, archivos, materiales, imágenes, creaciones y prácticas. Nadie más las ve. La estrategia compartida y el estudio compartido son las dos únicas excepciones, y en ambos casos decide el estudiante.

## Qué se comparte y con quién

Si el estudiante lo activa en una carpeta vinculada a un aula, el docente de esa aula puede ver:
- el estado de cada tema del plan: sin practicar, en camino, lo tiene, para repasar o le está costando;
- los tipos de error más frecuentes por tema;
- cuántas prácticas hizo y cuándo fue la última;
- el nombre de la carpeta y la fecha desde la que comparte.

**Nunca se comparten** chats, respuestas escritas, archivos, materiales, imágenes ni creaciones.

Lo ve sólo el docente del aula vinculada, mientras el estudiante siga inscripto. Otros estudiantes no lo ven.

## Para qué se usa

- **En la ficha del estudiante**, para que el docente refuerce en clase un tema que cuesta, ajuste los tiempos o acerque material.
- **En el semáforo de acompañamiento:**
  - un tema que sigue costando en prácticas separadas por una semana o más sube la prioridad un nivel como máximo;
  - por sí solo nunca la lleva a alta, y practicar mucho nunca suma;
  - la ficha explica el color con los temas y la fecha.
- **En Progreso del aula**, para mostrar los temas que le cuestan al grupo, sin nombres. Sólo aparece con tres estudiantes o más que comparten, para que nadie quede identificado por descarte.

No se usa para notas, para el acceso al aula ni para nada fuera de FoxMind. No compartir no tiene consecuencias.

## Consentimiento

- Por defecto no se comparte. El estudiante lo activa al crear una carpeta vinculada a un aula, o después desde las opciones de la carpeta.
- Antes de activarlo, la pantalla explica qué se comparte, qué queda privado, con quién, para qué y cómo afecta el semáforo.
- **Edad mínima: 13 años.** El estudiante declara «Tengo 13 años o más». FoxMind no verifica la edad.
- Se guardan la declaración, la versión del texto (hoy `study-sharing-v1`) y la fecha. Si el texto cambia, cambia la versión.
- FoxMind se lo recuerda cuando un tema empieza a costarle, hasta que el estudiante abre el aviso o lo descarta. Después no vuelve a aparecer en ese dispositivo.

## Retiro y borrado

- El estudiante puede dejar de compartir cuando quiera, y el docente deja de verlo al instante. Lo que el docente ya leyó no se puede borrar de su memoria, y la pantalla lo dice.
- El permiso se borra solo cuando:
  - el estudiante sale del aula;
  - el aula se archiva;
  - la carpeta se archiva, se elimina o cambia de aula vinculada.
- FoxMind no guarda una copia de lo compartido: lo calcula desde la carpeta cada vez que el docente lo consulta. Al retirar el permiso no queda nada que borrar del lado del docente.
- Al eliminar la cuenta se borra también el permiso.

## Dónde está en el código

- **Consentimiento:** `src/core/domain/study/progress-sharing.ts`.
- **Tabla de permisos:** `study_progress_shares`, en la migración `202612030001_study_progress_sharing`.
- **Lo que ve el docente:** `sharedStudyProgress` en `apps/api/src/modules/study/sharing/application/service.ts`.
- **El semáforo y el grupo:** `apps/api/src/modules/grading/domain/shared-study-signal.ts` y `teacher-support-policy.ts`.

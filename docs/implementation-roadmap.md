# Estado de FoxMind

Corte documental del **12 de diciembre de 2026** sobre el código de `main`, revisión `15f1e0fd`. Reemplaza al corte del 18 de noviembre (`2ed07b67`). La plataforma reúne enseñanza en aulas y estudio privado en carpetas. Las decisiones funcionales se consultan en la [especificación](foxmind-v1-functional-spec.md) y la [matriz de roles](product/features-by-role.md).

| Área integrada | Resultado disponible | Dónde comprobar su alcance |
|---|---|---|
| Aulas y enseñanza | El docente crea y retoma borradores, invita, organiza unidades y temas, publica materiales y conversa con el grupo. El estudiante revisa el destino y confirma su ingreso. | [Aulas](engineering/classrooms/README.md) · [Enseñanza](engineering/teaching/README.md) |
| Actividades y progreso | Autoría manual o asistida, entrega confirmada, corrección privada y publicación de la devolución. Cumplimiento, rendimiento y avance del plan tienen reglas propias. | [Actividades](engineering/activities/README.md) · [Calificación](engineering/grading/README.md) |
| Foxy y Mi Estudio | Chat con contexto y adjuntos autorizados, creación de recursos y herramientas privadas. El docente prepara planes, actividades, quiz, rúbricas, material teórico y esquemas, y publica en Biblioteca de una o varias aulas. El estudiante practica con tipos de pregunta y corrección por niveles, sigue su Mapa de temas, puede compartir su estado con el docente y agenda repasos. Los documentos usan el formato FoxMind con PDF y Word. | [Foxy docente](engineering/ai/foxy.md) · [Estudio privado](engineering/study/README.md) |
| Arnés pedagógico | Tutoría sobre intentos, prácticas con reintento, actividades, apuntes, rúbricas, recursos visuales y seguimiento según destinatario. Se verificaron recorridos locales, incluidas muestras con Gemini real. | [Aceptación por herramienta](../odd/tasks/pedagogical-harness.md) · [Recorridos y límites](work-log/2026-11-17-root-cierre-arnes.md) |
| Cuenta y organización | Cuenta con rol exclusivo, perfil y avatar, búsqueda con permisos, avisos y agenda personal con recurrencia y recordatorios. | [Identidad](engineering/identity/README.md) · [Inicio y avisos](engineering/home/README.md) · [Agenda](engineering/agenda/README.md) |
| IA y consumo | Perfiles de ejecución persistidos por trabajo, Gemini como configuración inicial y adaptador opcional de Claude. Cuota mensual compartida entre herramientas de USD 5 por docente y USD 3 por estudiante, con reservas y desglose por herramienta. Es el único límite por cuenta: el tope diario por usuario se quitó y queda un tope diario global. La corrección con IA es sólo a pedido del docente. | [Operación de IA](engineering/ai/README.md) · [Verificación de cuota](../odd/tasks/monthly-ai-quota.md) |
| Métricas de uso | Una consulta SQL agrega las dos últimas semanas completas de operaciones. Permite revisar solicitudes finalizadas, edición de recursos y adopción de repasos. | [Consulta semanal](../scripts/metricas-uso-pedagogico.sql) · [Lectura de las métricas](work-log/2026-11-18-root-metricas-de-uso.md) |
| Arquitectura e interfaz | Backend modular de trece dominios, frontend por funciones y recorridos y contratos compartidos. Toda la interfaz usa el rediseño aprobado el 7 de diciembre; los temas anteriores se retiraron. | [Arquitectura](engineering/architecture.md) · [Diseño](design/README.md) · [Galería](design/current/README.md) |

## Qué cambió desde el 18 de noviembre

- **Auditoría cerrada.** Transporte HTTP y colas propias, rol de base con permisos mínimos, cookie `__Host-`, retención de datos, tipos SQL generados y borrado de cuenta con 14 días de gracia, detrás de una bandera apagada hasta la revisión legal. [Tablero](../odd/tasks/audit-closure.md) · [Borrado de cuenta](engineering/identity/README.md)
- **Herramientas de Foxy y Mi Estudio (F0 a F4).** Formato FoxMind para documentos, práctica con corrección por niveles, Mapa de temas, estudio compartido con el docente, publicación en varias aulas, quiz docente y esquemas interactivos. [Integración](work-log/2026-12-03-root-foxy-estudio-main.md)
- **Rediseño completo.** Los 16 cortes de la maqueta y su terminación entraron a `main` el 12 de diciembre, con cambios de producto propios: corrección con IA a pedido, sin tope diario por usuario, Agenda con 7 tipos de evento, Perfil y Configuración en una sola pantalla, y el PDF de Biblioteca con la hoja FoxMind. [Guía de diseño](design/README.md) · [Terminación](../odd/tasks/rediseno-terminacion.md)

## Qué falta para lanzar

No hay una instalación productiva. Antes de usar FoxMind con docentes y estudiantes reales falta:

- **Despliegue.** Elegir hosting, fijar el presupuesto diario global de IA y el cupo de almacenamiento, y programar copias de seguridad (hoy se hacen a mano). [Copias de seguridad](engineering/database-backup.md)
- **Planes y cobro.** El producto no tiene planes, pagos ni licencias: toda cuenta recibe la cuota completa de su rol.
- **Legal.** No hay términos y condiciones, la [política de privacidad](product/politica-de-privacidad.md) no tuvo revisión legal y el borrado de cuenta espera esa revisión para encenderse. La edad mínima es autodeclarada.
- **Piloto y capacitación.** El piloto con participantes no se ejecutó y no hay manuales por rol.

## Qué falta validar o decidir

- **Resultado pedagógico.** El piloto con participantes todavía debe medir transferencia, retención y tiempo docente. Las métricas semanales describen uso. [Guion del piloto](verification/piloto-con-participantes.md)
- **Accesibilidad de la aplicación.** El panel «Accesibilidad» (tamaño, contraste, fuente, espaciado y movimiento, guardados en la cuenta) está en `main` desde el 31 de diciembre. Los arreglos para lector de pantalla y teclado (etapa 2) también (#240). «Escuchar», que lee en voz alta (etapa 3), también (#243). No está desplegado. Falta que una persona pruebe con los [guiones](verification/accesibilidad-guiones-lector.md), incluida la voz real, que nadie oyó todavía. [Plan por etapas](product/accesibilidad-propuesta.md)
- **Accesibilidad de exportaciones.** Hay comprobaciones técnicas de estructura y orden de lectura de PDF. Queda por evaluar la experiencia de usuarios de lectores de pantalla. [Registro de lectura y precisión](work-log/2026-11-17-root-precision-y-lectura.md)
- **Costo real de IA.** La aceptación de cuotas se comprobó con datos controlados. Quedan la conciliación con una factura real y la calibración con `scripts/consumo-cuota-por-capacidad.sql`. [Registro de la cuota mensual](work-log/2026-11-18-root-monthly-ai-quota.md)

Los resultados de compilación, navegador y proveedores corresponden a los candidatos y entornos indicados en cada recibo. El repositorio documenta integraciones en `main` y verificaciones locales. El estado de una instalación productiva requiere evidencia de despliegue. [Índice de verificación](verification/README.md)

## Acompañamiento docente

El semáforo y la ficha individual del docente están disponibles desde Inicio y Estudiantes. La ficha incluye análisis de escritura solicitado por el docente y estrategias que el estudiante elige compartir. [Semáforo y ficha](work-log/2026-11-18-root-implementacion-acompanamiento.md) · [Ampliación e integración](work-log/2026-11-19-root-acompanamiento.md).

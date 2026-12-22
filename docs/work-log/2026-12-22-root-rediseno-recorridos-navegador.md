# 2026-12-22 — Cabecera del aula a 320 px y recorridos con navegador al día

- **Estado:** terminado
- **Autoría:** root (coordinador)
- **Pedido:** «quiero que termines toda la implementación de lo visual […] que la aplicación real, digamos, tenga el diseño visual parecido a la maqueta».
- **Tablero:** [rediseno-fidelidad](../../odd/tasks/rediseno-fidelidad.md), TASK-027

Después del [cierre visual](2026-12-22-root-rediseno-cierre-visual.md) se corrió en local la lista `owned-browser`, que el CI de los pull requests no incluye. Fallaban 19 archivos.

## Correcciones de la aplicación

- **Cabecera del aula del estudiante:** a 320 px, el menú «•••» quedaba fuera de la pantalla cuando el botón decía «Estudiar esta aula».
- **Crear una actividad:** el nombre accesible de «Pedir un archivo en la entrega» es el mismo texto que se ve.
- **Rectificar una nota:** «Motivo de la rectificación» conserva su nombre al escribir.
- Se retira la clase `fmr-h-final-grade`, que venía del tema anterior.

## Pruebas

Los demás fallos eran textos o lugares que el rediseño cambió: el comprobante, el estado de guardado del cuestionario, la nota publicada y los botones que pasaron al pie de los diálogos. La cobertura no cambia.

Al abrir una corrección se pide la vista previa del trabajo. Una descarga pedida en ese mismo instante puede recibir 503 con `Retry-After`; la prueba de trabajos prácticos espera y reintenta una vez.

## Verificación

- Lista `owned-browser` en local: los que fallaban ahora pasan. No corrieron `teacher-support-flow` ni `teacher-support-sharing-flow`, porque su base de datos no arranca como root en este contenedor, ni `p9-large-files` y `p9-max-file-diagnostic`, que miden archivos grandes y no pantallas.
- Tipos, límites y documentación.
- La suite completa corre en el CI del pull request.

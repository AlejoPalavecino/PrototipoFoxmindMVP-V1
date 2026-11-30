# Cierre de la auditoría full-stack

Coordinador /root, sesión en la nube del 2026-11-30, sin identificador expuesto. Rama de trabajo `ccr-9af7730d-b67ekz`, igual a `main` `12c71c5`. Mismo contenedor que en las sesiones anteriores: Node 24.22.3 en el scratchpad, Docker propio y envoltorios sin privilegios de `initdb` y `pg_ctl`. No se leyó `.env` ni `.test-artifacts/`.

## Decisiones del usuario (2026-11-30)

El usuario pidió las preguntas que faltaban para terminar la auditoría. Contestó cuatro tandas:

- **Borrado de cuenta:**
  - 14 días de gracia;
  - el docente tiene que archivar antes sus aulas activas con alumnos;
  - la historia académica se conserva anonimizada;
  - el muro conserva el texto con el autor «Cuenta eliminada»;
  - se implementa sin publicar, detrás de una bandera apagada hasta una revisión legal.
- **Base de datos:**
  - SQL con tipos generados desde una base migrada, e identidad al mismo estilo (B5 y D5);
  - aula vinculada como columna con clave foránea (B4);
  - reglas B7, B8 y B9 con B10.
- **Arquitectura:**
  - fragmentos SQL de acceso de aula en classrooms (D1);
  - contexto tipado en toda la API (D7);
  - imports de pruebas al código fuente y límites para pruebas (D10);
  - los focos de complejidad más un tope (D8);
  - D9, D6, D14 y los lectores de cuerpo de D3.
- **S7:** no tiene datos que conservar en su entorno local, así que se quita la lectura por SHA-256 sin el recálculo.
- **Orden:** primero el riesgo.
- **Publicación:** commit y push a `main` corte por corte, con las tres suites en verde.

El plan está en el tablero [audit-closure](../../odd/tasks/audit-closure.md).

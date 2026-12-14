# 2026-12-13 · Documentación al día

- **Pedido:** comparar la documentación del repositorio y de Google Drive con el código y actualizarla. La usuaria aprobó la lista de cambios el 2026-12-13 («Sí, todo (repo y Drive)»).
- **Rol:** sesión de Claude Code (id no expuesto). Sólo documentación; no cambia código, contratos ni datos.
- **Rama:** `claude/project-thread-3bbhnk`, desde `main@15f1e0fd`.

## Diferencias encontradas y cambios

| Documento | Diferencia con el código | Cambio |
|---|---|---|
| `docs/implementation-roadmap.md` | Corte del 18 de noviembre: no incluía F0 a F4, el rediseño ni el cierre de la auditoría. | Corte al 12 de diciembre, con «Qué cambió» y «Qué falta para lanzar». |
| `docs/design/README.md` | Describía el rediseño «en migración» y Expedición como lenguaje vigente; menú con Ayuda y tres aulas; interruptor de corrección asistida; Agenda con categorías; saldo con montos. | Reescrita la cabecera como guía de la capa del rediseño y corregidas esas secciones. |
| `README.md`, `docs/README.md`, `docs/engineering/README.md`, `docs/engineering/architecture.md` | Nombraban Brújula como sistema de diseño vigente. | Ahora remiten al rediseño. |
| `docs/foxmind-v1-functional-spec.md` | Decía que los códigos nuevos tienen seis dígitos; `src/core/domain/classrooms/access-code.ts` usa 8 caracteres. | Corregido. |

## Comprobaciones

- `npm run docs:check`: 0 problemas.
- Verificado en el código: no quedan `fm3d-theme` ni Fredoka en `apps/`; `menu.tsx` sin Ayuda y con todas las aulas; `saldo.tsx` muestra porcentaje y avisa al 80 % y al 100 %; `CLASSROOM_CODE_LENGTH = 8`.

## Pendiente

Producto 01, Negocio 01 e Índice 00 de Drive se actualizan aparte con la misma base (`main@15f1e0fd`).

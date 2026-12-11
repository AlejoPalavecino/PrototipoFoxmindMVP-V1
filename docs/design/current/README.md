# Galería vigente de FoxMind

Capturas del 11 de diciembre de 2026 con el diseño nuevo, después del cierre del rediseño (corte 16).

- **Aplicación:** API y Next.js compilados de la parte 16e (`1b60b5c4`).
- **Arranque:** `scripts/study-preview.mjs`, con PostgreSQL, almacenamiento, escáner y correo descartables.
- **Datos:** la docente Lucía y la estudiante Marina, con cuentas sintéticas, comparten el aula «Fotografía y luz». La IA es sintética.
- **Navegador:** Chromium de Playwright.
- **Tamaños:** escritorio de 1440×1000 y móvil de 390×844.

[Catálogo de rutas, tamaños y hashes](catalog.json) · [Registro del corte 16](../../work-log/2026-12-10-root-rediseno-cierre.md) · [Guía de UX/UI](../README.md) · [Maqueta del rediseño](../../../design/foxmind-rediseno/)

Las cuentas son nuevas, así que la mayoría de las pantallas muestran su estado vacío: el aula no tiene actividades ni materiales, y la estudiante todavía no tiene carpetas. Las capturas no prueban permisos, persistencia ni accesibilidad. Eso lo cubren las pruebas de cada corte.

## Cuenta y acceso

| Vista | Escritorio | Móvil |
|---|---|---|
| Iniciar sesión | [Escritorio](vigente-acceso-publico-1440.png) | [Móvil](vigente-acceso-publico-390.png) |
| Crear cuenta | [Escritorio](vigente-registro-publico-1440.png) | [Móvil](vigente-registro-publico-390.png) |

## Inicio, avisos y perfil

| Vista | Docente | Estudiante |
|---|---|---|
| Inicio | [Escritorio](vigente-inicio-docente-1440.png) · [Móvil](vigente-inicio-docente-390.png) | [Escritorio](vigente-inicio-estudiante-1440.png) · [Móvil](vigente-inicio-estudiante-390.png) |
| Notificaciones | [Escritorio](vigente-notificaciones-docente-1440.png) · [Móvil](vigente-notificaciones-docente-390.png) | [Escritorio](vigente-notificaciones-estudiante-1440.png) · [Móvil](vigente-notificaciones-estudiante-390.png) |
| Mi perfil | [Escritorio](vigente-perfil-docente-1440.png) · [Móvil](vigente-perfil-docente-390.png) | [Escritorio](vigente-perfil-estudiante-1440.png) · [Móvil](vigente-perfil-estudiante-390.png) |

## Mis aulas

| Vista | Docente | Estudiante |
|---|---|---|
| Catálogo | [Escritorio](vigente-aulas-docente-1440.png) · [Móvil](vigente-aulas-docente-390.png) | [Escritorio](vigente-aulas-estudiante-1440.png) · [Móvil](vigente-aulas-estudiante-390.png) |
| Plan | [Escritorio](vigente-plan-aula-docente-1440.png) · [Móvil](vigente-plan-aula-docente-390.png) | [Escritorio](vigente-plan-aula-estudiante-1440.png) · [Móvil](vigente-plan-aula-estudiante-390.png) |
| Actividades | [Escritorio](vigente-actividades-aula-docente-1440.png) · [Móvil](vigente-actividades-aula-docente-390.png) | [Escritorio](vigente-actividades-aula-estudiante-1440.png) |
| Progreso | [Escritorio](vigente-progreso-aula-docente-1440.png) | [Mi progreso](vigente-progreso-aula-estudiante-1440.png) |
| Muro | [Escritorio](vigente-muro-aula-docente-1440.png) | — |
| Biblioteca | [Escritorio](vigente-biblioteca-aula-docente-1440.png) | — |
| Estudiantes | [Escritorio](vigente-estudiantes-aula-docente-1440.png) | — |
| Ajustes | [Escritorio](vigente-ajustes-aula-docente-1440.png) | — |

## Foxy, Mi estudio y Agenda

| Vista | Docente | Estudiante |
|---|---|---|
| Foxy AI | [Escritorio](vigente-foxy-docente-1440.png) · [Móvil](vigente-foxy-docente-390.png) | — |
| Mi estudio | — | [Escritorio](vigente-mi-estudio-estudiante-1440.png) · [Móvil](vigente-mi-estudio-estudiante-390.png) |
| Agenda | [Escritorio](vigente-agenda-docente-1440.png) · [Móvil](vigente-agenda-docente-390.png) | [Escritorio](vigente-agenda-estudiante-1440.png) · [Móvil](vigente-agenda-estudiante-390.png) |

## Galerías anteriores

La galería del 18 de noviembre de 2026, con las capas Brújula y Expedición, conserva sus rutas y hashes en Git: [catálogo anterior](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/blob/1b60b5c4cdbf99d5ef7c5a7d13140045af583eed/docs/design/current/catalog.json). Los recibos de pruebas conservan sus propios candidatos, alcances y resultados. [Evidencia de flujos](../../verification/README.md)

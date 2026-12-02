# Propuesta de herramientas de Foxy y Mi Estudio

**Sesión:** coordinador en la raíz, 2 de diciembre de 2026. Rama `main` sobre `a3bc1e7d`, sin worktree. No hay identificador de sesión expuesto.

## Alcance autorizado

El usuario pidió una propuesta de herramientas para docentes y estudiantes, el formato visual propio de los documentos y el seguimiento del progreso en las carpetas. Fue resolviendo cada decisión en la conversación.

Al cerrar autorizó el commit y el push a `main` de la propuesta y el prototipo. Esta autorización no concede implementar fases, desplegar ni cambiar el producto.

## Qué cambió

- **Propuesta nueva** en [docs/product/foxy-estudio-herramientas-propuesta.md](../product/foxy-estudio-herramientas-propuesta.md), con el catálogo de herramientas por rol, los recorridos, los esquemas, el formato FoxMind, el progreso de la carpeta, compartir en varias aulas y el orden de las fases. Registra las decisiones D1 a D8, D5.1, D5.2 y D5.2a.
- **Enlace** a la propuesta desde [docs/product/README.md](../product/README.md).
- **Prototipo** en [design/documentos-foxmind/index.html](../../design/documentos-foxmind/index.html), con un material de estudio y un informe de práctica. Incluye:
  - Nunito y Literata;
  - el encabezado nuevo;
  - la marca de agua;
  - el esquema dibujado desde una estructura, con el modo «Ponete a prueba».
- **Trazo del logo** en [design/documentos-foxmind/assets/foxmind-trazo.webp](../../design/documentos-foxmind/assets/foxmind-trazo.webp). Se extrajo del contorno de `apps/web/public/foxmind/logo.webp` y se pasó a una sola tinta.

## Decisiones del usuario

| # | Decisión |
|---|---|
| D1 | La IA devuelve la estructura de los esquemas y FoxMind los dibuja. |
| D2 | Foxy sugiere temas débiles sin que se lo pidan, como sugerencia y nunca como nota. |
| D3 | Se publica en varias aulas en un paso, con revisión final. |
| D4 | La corrección de desarrollo en la carpeta usa niveles. |
| D5 | El docente ve las dificultades que el estudiante comparta. |
| D5.1 | Lo compartido cambia el color del semáforo. |
| D5.2 | El estudiante consiente sin bandera ni revisión legal previa. El usuario asumió el riesgo legal. |
| D5.2a | Edad mínima autodeclarada: 13 años. |
| D6 | La cuota no cambia y se simula el consumo de un buen uso. |
| D7 | Nunito y Literata, con un máximo de dos familias por documento. |
| D8 | Orden de trabajo: F0 a F4, con S0 en paralelo. |

## Comprobaciones

- `npm run docs:check`: 264 archivos y 1371 enlaces revisados, 0 problemas, en la última ejecución antes del commit.
- Prototipo revisado en el navegador integrado, servido por HTTP local, a 1280 px y 375 px:
  - sin desborde horizontal;
  - cargan sólo Nunito y Literata;
  - funcionan las ramas y etapas del esquema, el modo de prueba y el contador;
  - la vista A4 del informe se ve bien;
  - la marca de agua queda visible y no tapa el texto.

## Límites y omisiones

- No se generó un PDF real. La marca de agua fija en cada hoja impresa está escrita en CSS pero no se probó.
- Las marcas de agua del lector no se recolocan al expandir el esquema después de cargar la página.
- El prototipo carga Literata desde Google Fonts. En producción se alojará en FoxMind.
- El trazo del logo es una conversión automática. Para producción conviene un vector de línea hecho por diseño.
- No se probó el recorrido con un lector de pantalla real.
- No hubo cambios de código de producto ni pruebas de la aplicación.

## Primer paso pendiente

Pedir autorización para S0 (simulación de consumo de cuota) y F0 (formato FoxMind en lector, PDF y Word). Al implementar F2 hay que reemplazar la regla de [acompanamiento-docente-propuesta.md](../product/acompanamiento-docente-propuesta.md) según la cual la práctica privada no influye en el semáforo.

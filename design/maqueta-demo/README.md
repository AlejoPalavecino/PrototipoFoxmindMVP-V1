# Maqueta navegable de FoxMind

Una copia visual de FoxMind para mostrar lo construido sin levantar la aplicación. Todo es **ficticio**: las personas, las aulas, las notas y las respuestas de Foxy. No llama a ninguna API ni guarda nada en un servidor; al recargar, los cambios se pierden.

## Cómo abrirla

Es HTML, CSS y JS sin dependencias ni compilación. Necesita servirse por HTTP (algunos navegadores bloquean los scripts si se abre el archivo directo):

```powershell
python -m http.server 4780 --directory design/maqueta-demo
```

Después abrí `http://localhost:4780`. Para compartirla, subí la carpeta entera a cualquier hosting estático (GitHub Pages, Netlify, un bucket) o mandala comprimida en un zip.

## Qué se puede recorrer

La barra oscura de arriba es de la maqueta, no de FoxMind: cambia entre **Docente** y **Estudiante** y abre un **Recorrido** sugerido de seis paradas por rol.

| Sección | Docente | Estudiante |
|---|---|---|
| Acceso | Inicio de sesión, registro y recuperación simulados | Igual |
| Inicio | Semáforo con ficha por estudiante, entregas y consultas, Crear actividad, día y aulas | Próximo paso, «Seguí donde quedaste», día y aulas |
| Mis aulas | Asistente de 4 pasos (portada, programa, extracción con Foxy, revisión), borradores y archivadas | Ingreso con código y confirmación, invitaciones |
| Aula | Plan con avance, muro con moderación, biblioteca, actividades, progreso con análisis de escritura, estudiantes y código, ajustes | Plan, muro, biblioteca (guardar esquema en la carpeta), actividades y mi progreso |
| Corrección | Criterios, sugerencia privada de Foxy y publicación | — |
| Actividad | — | Cuestionario con entrega, trabajo práctico y devolución publicada |
| Foxy AI | Planificar, actividad, quiz con 4 tipos de pregunta, rúbrica, material teórico en formato FoxMind, esquemas e imagen; historial, creaciones, contexto por aula y **Compartir en aulas** | — |
| Mi estudio | — | Carpetas, crear carpeta desde el plan de un aula, Foxy con temas, «Explicámelo de otra forma», práctica con corrección por niveles e informe, simulacro, Mapa de temas, «Qué me está costando», material de estudio, repaso que llega a la Agenda |
| Esquemas | Mapa conceptual, árbol, proceso, línea de tiempo, cuadro comparativo, causa y consecuencia; «Ponete a prueba», Presentar y exportar | Igual |
| Agenda, notificaciones, perfil, cuota de IA | Sí | Sí |

## Archivos

- `index.html`: punto de entrada.
- `styles.css`: estilos y diseño adaptable (escritorio y 390 px).
- `data.js`: datos ficticios.
- `core.js`: shell, router por hash, modales, avisos y barra de la maqueta.
- `views.js`: acceso, inicio, aulas, aula, corrección, actividad, agenda, notificaciones y perfil.
- `foxy.js`: Foxy AI, Mi estudio, carpetas y práctica.
- `schema.js`: documentos en formato FoxMind y esquemas interactivos.
- `assets/`: imágenes y tipografía Nunito (licencia OFL incluida) copiadas de `apps/web/public/`.

## Límites

- Refleja la aplicación al 4 de diciembre de 2026 (F0 a F4 integradas en `main`). Si la app cambia, la maqueta no se actualiza sola.
- Las imágenes generadas, la exportación a PDF o Word, las subidas y los envíos son simulados.
- La Agenda sólo tiene armada la vista de mes.
- No sirve como evidencia de permisos, persistencia ni comportamiento real: para eso está la app y sus pruebas.

# Las herramientas docentes de Foxy, de la maqueta a la aplicación

- **Fecha:** 2026-12-28 y 29. **Rol:** coordinador, único escritor. **Rama:** `main`, base `884df495`.
- **Pedido:** terminar los arreglos chicos y pasar la [maqueta aprobada](../../design/foxy-herramientas/README.md) a la aplicación «para que Foxy AI se vea igual que la maqueta», sin símbolos sueltos en los textos, y probar cada herramienta con IA real en un aula y un perfil de prueba.
- **Alcance:** `apps/web`, `apps/shared-ui`, `src/core`, sus pruebas y la documentación. No cambia contratos, datos ni las instrucciones de la IA. El commit se autorizó el 2026-12-29; no incluye push ni despliegue.
- **Tablero:** [foxy-herramientas-app](../../odd/tasks/foxy-herramientas-app.md).
- **Trabajo ajeno en el árbol:** la comparación de modelos de IA. No se tocó; otra sesión le hizo su propio commit (`f03b4114`).

## Qué cambió

- **Textos.** El chat, la respuesta mientras se escribe, las consignas, lo copiado y el PDF ya no muestran asteriscos, numerales, barras, etiquetas ni fórmulas en código. Un precio como «$300» queda igual. Las consignas numeradas se leen como lista también en Actividades y en la corrección.
- **Bienvenida, menú, mensajes y espera.** Dibujos propios, entrada escalonada y movimiento reducido respetado.
- **Ventanas.** Las siete herramientas de texto tienen tres partes que se tocan en cualquier orden, las opciones a la vista, las fuentes y la hoja que muestra cómo va a quedar.
- **Resultados.** Plan, apunte, actividad, quiz y rúbrica se leen por bloques, con sus fuentes y ajustes rápidos.
- **Llevar al aula.** Una ventana para asignar una actividad o publicar material en una o varias aulas. Reemplaza a «Convertir en actividad» y a «Guardar en la biblioteca».
- **Historial.** Sin listas desplegables. Las creaciones van por día. Una conversación sin nombre muestra lo que se creó en ella, y las herramientas le ponen nombre al empezar. El filtro por estado se quitó del panel, como en la maqueta; el estado se sigue viendo en cada fila.
- **Crear una actividad** vuelve a armarse en Foxy. Reemplaza la decisión FX-2 del 2026-12-10.

## Comprobación

Con Gemini real, en la app local, con una docente, una estudiante y dos aulas de Biología sintéticas:

- Las siete herramientas prepararon su resultado, se revisaron en captura y no mostraron símbolos sueltos. También una actividad de ecuaciones sin aula y el chat libre a 375 px.
- «Llevar al aula»: actividad, quiz, materiales y material adaptado asignados; apunte publicado en PDF en dos bibliotecas; plan guardado como borrador; la rúbrica espera la consigna.
- La estudiante vio la actividad con sus consignas numeradas. Mi estudio respondió con el apunte publicado desde Foxy.
- Plan sumado a la agenda. Ajuste «En 40 minutos». Con un tema sin material, Foxy avisó que las fuentes no alcanzan.
- Foxy a 375 px, con movimiento reducido: sin desborde.

Pruebas automáticas, el 2026-12-29:

- 199 archivos, 1526 pruebas: pasaron todas, con las de base de datos incluidas, sobre los archivos preparados para el commit. Al incluir los archivos nuevos, dos reglas marcaron botones armados a mano; ahora usan `claseBoton` y `Segmentado`.
- Las tandas anteriores de «162 archivos» no incluían las 37 pruebas de `apps/web`.
- Tipos, `eslint`, límites, propiedad del frontend, complejidad y `docs:check`: sin fallas.
- No se corrieron los recorridos con navegador del repositorio ni las suites `owned-db` y `wrappers`.

## Fallos encontrados y corregidos

- «Llevar al aula» perdía las consignas siguientes si Foxy escribía una respuesta debajo de una consigna.
- En una actividad de ecuaciones quedaban 27 restos de notación matemática.
- El objetivo del plan aparecía después de los momentos de la clase.
- Un corte suelto de conexión mostraba un error aunque la respuesta llegara bien; ahora se reintenta una vez en silencio.
- «Llevar al aula» no reconocía una ficha con «Consigna 1» como título, ni traía marcada el aula de una creación abierta desde el Historial.
- El PDF fallaba con signos que las tipografías no tienen, como «√» o «≈»; ahora se reemplazan.

## Límites

- **Lectura de documentos.** Una vez, un apunte falló con «El contexto supera el límite» sin superarlo. La API corta la lectura de un documento a los 3 s y lo informa como si fuera por tamaño (`activity-document.ts` y `docx-text.ts`). No se tocó.
- Diferencias con la maqueta, porque el servidor no lo hace: publicar sólo la ficha en PDF, que Foxy escriba la consigna dentro de «Llevar al aula» y ajustar por cantidad de alumnos.
- «Crear con Foxy», en Actividades, conserva su diseño anterior.
- Las consignas se reconocen por su numeración y sus rótulos. El docente las revisa antes de asignar.
- La vista previa del PDF del material a 375 px salió en blanco a los 4 s y no se volvió a comprobar.
- Un cuadro para completar llega a la actividad como renglones, porque la consigna guarda sólo texto.
- No se probó con lector de pantalla, en un teléfono real, en Firefox o Safari ni con docentes.
- Levantar la app local aplicó en la base de prueba la migración `202612280001_ai_study_chat_profile`, que pertenece a la comparación de modelos.

## Primer paso pendiente

Revisión del usuario y decisión sobre el push.

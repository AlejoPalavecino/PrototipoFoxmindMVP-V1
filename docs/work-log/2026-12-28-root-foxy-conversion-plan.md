# Convertir un plan en actividad sin las notas del docente

- **Fecha:** 2026-12-28. **Rol:** coordinador, único escritor. **Rama:** `main`, base `884df495`.
- **Pedido:** «Dale, arrancá. Hago los arreglos chicos en la aplicación, sin IA y sin commit». Es la etapa 0 de la [propuesta de calidad](../product/foxy-docente-calidad-propuesta.md).
- **Alcance:** `apps/web`, sus pruebas y la documentación. No incluye contratos, datos, IA, commit, push ni despliegue. Las decisiones abiertas de la propuesta, como precargar la rúbrica, siguen sin tomar.
- **Trabajo ajeno en el árbol:** la comparación de modelos de IA sigue sin commit. No se tocó.

## Qué cambió

- Al convertir un plan, la consigna del alumno trae sólo lo que hace el grupo. Antes copiaba el plan entero, con notas y respuestas.
- Si el plan no dice qué hace el grupo, la consigna queda vacía y el panel lo avisa.
- El objetivo se completa con el del recurso, si lo trae y entra en el campo.
- El contador de caracteres se pone rojo sólo al pasar 5000, y dice qué hacer.
- El «%» del peso ya no se superpone con el número.
- La acción se llama «Convertir en actividad» en la tarjeta, el pie y el panel. «Usar rúbrica en una actividad» se conserva, porque es otra acción.
- El contexto general habla de los archivos adjuntos. Decía «tu biblioteca», pero la API sólo acepta adjuntos en ese contexto.

La regla para separar lo del alumno está en `apps/web/src/features/foxy/resources/plan-para-alumnos.ts`.

## Comprobación

- Las pruebas nuevas fallaron primero por la causa esperada (5 casos) y después pasaron: `tests/brujula-foxy-handoff-ui.test.mjs` 5 de 5, `teacher-planning-model.test.mjs` 7 de 7, `tests/foxy-workbench.test.mjs` 11 de 11, `tests/rediseno-foxy-resultado.test.mjs` 9 de 9 y `foxy-resource-workspace.test.mjs` 20 de 20.
- Con los dos planes reales guardados en la cuenta sintética, la consigna quedó sin notas del docente ni respuestas, y el objetivo completo.
- Tanda de 162 archivos sin base ni navegador: 152 pasaron corridos uno por uno. Los otros 10 necesitan las opciones del ejecutor del proyecto (`--experimental-transform-types --experimental-test-module-mocks`); con ellas dieron 71 de 71.
- Tipos, `eslint`, límites, propiedad del frontend, complejidad y `docs:check`: sin fallas.
- Dibujado aislado a 620 y 375 px: sin desborde.
- No se corrieron las pruebas con base ni con navegador.

## Límites

- La separación reconoce rótulos, no entiende el texto. Una respuesta escrita dentro de una oración del grupo puede pasar; por eso el panel pide revisar.
- Las aclaraciones entre paréntesis de tres palabras o más se quitan siempre, también cuando no son respuestas.
- El texto queda como lo escribió Foxy para el docente («Cada estudiante observa…»). Pasarlo a segunda persona necesita IA o un cambio en el pedido.
- En esta etapa no se probó en la aplicación en marcha. Se probó después, con el rediseño.

## Primer paso pendiente

El panel que describe este registro fue reemplazado por «Llevar al aula». Sigue en [las herramientas en la aplicación](2026-12-28-root-foxy-herramientas-app.md).

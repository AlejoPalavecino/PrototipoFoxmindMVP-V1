# Un solo plazo para dibujar los PNG de Foxy

- **Estado:** corregido y verificado localmente, con el plazo de producción en 10 s. Commit y push a la rama autorizados el 2027-01-02.
- **Fecha:** 2026-12-31. **Rol:** coordinador, único escritor. **Rama:** `claude/dreamy-hopper-m48jvq`, base `bc52afc`.
- **Pedido:** que haya un solo plazo efectivo, pasado al hilo en el mensaje, y decidir con el usuario si el valor de producción sube. Conservar el corte, los límites de memoria y el código de error público, sin debilitar la prueba. El pedido no autorizaba commit, push, merge ni despliegue.

## Causa

- El hilo del esquema cortaba sharp a los 3 s fijos. `timeoutMs` sólo llegaba al temporizador externo, así que la prueba que pide 15 s seguía limitada a 3 s.
- Falla de origen: `verify` de `main` en `a0d1750` (corrida 53028521350), `tests/foxy-diagram-catalog.test.mjs`, `SERVICE_UNAVAILABLE` a los 3,3 s.
- El mecanismo se reprodujo con sharp real: un dibujo que pasa su plazo falla con `timeout: 2% complete`, y el hilo lo informa como `SERVICE_UNAVAILABLE`. El texto original de aquella corrida no se conservó, así que la causa de ese caso sigue siendo una deducción.

## Qué cambió

- `render-deadline.ts` tiene el único valor, `renderTimeoutMs` (10 000 ms, antes 3000), y la conversión a los segundos enteros que acepta sharp. Redondea hacia arriba y nunca da 0, que quitaría el corte.
- `diagram-renderer.ts` manda `timeoutMs` en el mensaje y `diagram-renderer-entry.ts` lo usa. El temporizador externo empieza antes y vence primero: es el que decide. El corte de sharp libera el hilo.
- `exact-opening-image-renderer.ts` usa el mismo valor. No tiene hilo propio: ahí el plazo es sólo el de sharp.
- Sin cambios en límites de memoria, códigos de error, contratos, datos ni en la prueba que falló.

## Mediciones

En este contenedor de 4 núcleos, con los esquemas de `diagram-samples.mjs` en 16:9:

| Caso | Mediana | Máximo |
|---|---|---|
| Sólo sharp | 21 ms | 48 ms |
| Hilo completo | 105 ms | 131 ms |
| Sólo sharp, con 16 procesos ocupando la CPU | 82 ms | 128 ms |
| Hilo completo, con 16 procesos ocupando la CPU | 532 ms | 751 ms |

Con sharp real y un dibujo que tarda 5 s: el plazo de 30 s lo entrega y el de 3 s devuelve `SERVICE_UNAVAILABLE`. sharp revisa el plazo sólo cuando avanza el dibujo, por lo que el rechazo llegó a los 4,9 s: el renderizador espera a que el hilo termine. Esa espera ya existía.

## Decisión

El 2027-01-02 el usuario eligió subir `renderTimeoutMs` de 3 a 10 s, como el generador de PDF (2026-12-11), y autorizó commit y push a la rama («10 s, commit y push»). El dibujo ocurre después de que el proveedor respondió y se descontó el saldo, así que un corte por una demora del servidor perdía una generación ya cobrada. Entra en los 180 s del trabajo. A cambio, un dibujo trabado puede retener el trabajo hasta 7 s más.

## Verificación

- Prueba nueva en `foxy-diagram-renderer.test.mjs`: hilo real con un sharp que simula un dibujo de 4 s. En rojo con el código anterior (`SERVICE_UNAVAILABLE` con plazo de 15 s); en verde con el arreglo. También comprueba que un plazo menor sigue cortando.
- `tests/foxy-diagram-catalog.test.mjs`, la que falló en `main`: 8 de 8, sin tocarla.
- Suite `fast` completa: 645 archivos, 4089 pruebas, sin fallas. Corrió con el valor todavía en 3 s. Después del cambio a 10 s se repitieron las pruebas de visuales, con y sin base.
- Visuales con base propia: 9 archivos, 56 pruebas, sin fallas.
- `lint:boundaries`, inventario de la suite y `docs:check`: en verde.
- No se corrieron el resto de `owned-db`, `owned-services`, `owned-browser` ni `wrappers`.

## Primer paso pendiente

Revisar el CI del pull request contra `main`, que el usuario autorizó abrir («Abrir pull request»), y que decida si se integra. La autorización no concede merge, push a `main` ni despliegue.

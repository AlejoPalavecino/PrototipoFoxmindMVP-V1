# Lecturas simultáneas de archivos

- **Estado:** corregido y verificado localmente; commit y push a `main` autorizados el 2026-12-24
- **Agente:** coordinador (root), único escritor
- **Pedido:** el 2026-12-24 el usuario autorizó corregir el 503 de los archivos («Sí, corregilo»). Después autorizó el commit y el push a `main` cuando terminen las pruebas. No autoriza despliegue.
- **Punto de partida:** `main`, commit `073866d3`, checkout principal

## Causa

`FileService` tenía un único interruptor para todo el proceso, usado por lecturas y subidas. Una segunda lectura, o una lectura durante una subida, recibía 503 `SERVICE_UNAVAILABLE`. El cupo compartido de transferencias (8 en total, 2 por cuenta) llegó después en el transporte y el interruptor interno quedó, así que el cupo documentado no se cumplía.

Se comprobó con una prueba nueva, en rojo por esa causa: lectura con lectura, y lectura con subida.

## Cambio

- Las lecturas tienen su propio tope, `MAX_CONCURRENT_READS` = 8, igual al del transporte. También acota a los lectores internos, que no pasan por el transporte.
- Las subidas siguen procesándose de a una y ya no bloquean las lecturas.
- No cambian permisos, contratos, códigos de error ni datos.

## Verificación

- `file-service-concurrency.test.mjs`: 3 de 4 en rojo con el interruptor anterior; 4 de 4 con el arreglo.
- `tests/brujula-material-agenda-browser.test.mjs`, el recorrido que daba 503: en verde.
- Otros 23 recorridos con navegador que usan archivos: en verde, 94 pruebas. En la primera corrida 22 fallaron porque se cerró Docker; se repitieron completos.
- `owned-db` y `owned-services`: 198 archivos, 1062 pruebas, en verde.
- `fast`: 3947 en verde, 0 fallas. `wrappers`: en verde.
- `docs:check`, `lint:boundaries` e inventario de la suite: en verde.
- No se repitieron los 30 recorridos con navegador que no usan archivos.

## Límites

- Dos subidas que se procesan en el mismo instante siguen chocando: la segunda recibe 503. No se cambió, porque cada una copia, escanea y analiza hasta 50 MB y ampliar ese tope requiere medir memoria.
- Con más de 8 lecturas a la vez, o más de 2 por cuenta, la respuesta sigue siendo 503, como dice el contrato.

## Primer paso pendiente

Ninguno. El tope de subidas se midió y se amplió después: [subidas simultáneas](2026-12-24-root-subidas-simultaneas-archivos.md).

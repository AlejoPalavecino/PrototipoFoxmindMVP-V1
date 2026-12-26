# Subidas simultáneas de archivos

- **Estado:** implementado y verificado localmente; commit y push a `main` autorizados el 2026-12-26
- **Agente:** coordinador (root), único escritor
- **Pedido:** el 2026-12-24 el usuario pidió: «sí, medí las subidas simultáneas y ampliá el límite». El 2026-12-26 autorizó el commit y el push a `main` al terminar las pruebas. No autoriza despliegue.
- **Punto de partida:** `main`, commit `e0b7f284`, checkout principal

## Medición

Se midió el `FileService` real, con un proceso limpio por caso, archivos sintéticos y varias subidas a la vez. En la medición de memoria, el almacenamiento fue un servidor local mínimo usado con el cliente S3 real, y el antivirus, una espera de 1,5 s. El antivirus se midió aparte, con la imagen, la configuración y la memoria de la aplicación local.

Memoria pico del proceso de la API, en MB (en reposo usa unos 93):

| Archivo | 1 | 2 | 3 | 4 | 6 |
| --- | --- | --- | --- | --- | --- |
| ZIP de 50 MB que expande a 197 MB | 612 | 1057 | 1508 | 1942 | 2822 |
| ZIP de 50 MB sin comprimir | 472 | 829 | 989 | 1148 | 1512 |
| XLSX de 45 MB | 481 | 778 | 1137 | 1353 | 1928 |
| JPG de 19 MB y 25 megapíxeles | 293 | 488 | 676 | 873 | 1094 |
| PDF de 18 MB | 229 | 351 | 464 | 545 | 731 |

Antivirus: atiende 2 archivos a la vez (`MaxThreads 2`). El caso más lento se corta a los 12 s (`MaxScanTime`). Con 4 archivos lentos, el último respondió a los 25,2 s; el plazo de la API es de 30 s. Con 6 serían tres tandas, unos 37 s, fuera del plazo.

## Cambio

- `MAX_CONCURRENT_UPLOADS` = 4 en `FileService`. La quinta subida recibe 503, como antes la segunda.
- Se conservan el cupo del transporte (8 en total, 2 por cuenta), los permisos, los contratos, los códigos de error y los datos.
- El mismo archivo enviado dos veces a la vez lo sigue frenando la base: el segundo envío recibe `UPLOAD_CONFLICT`.

## Verificación

- `file-service-concurrency.test.mjs`: la prueba del tope falla si se procesa de a una (1 en vez de 4) y pasa con el cambio.
- `tests/p4-services.test.mjs` suma un caso con PostgreSQL, S3 y antivirus reales y descartables.
- `fast`: 3947 en verde, 0 fallas; repetida el 2026-12-26 a pedido del usuario, con el mismo resultado.
- `owned-db` y `owned-services`: 198 archivos, 1063 pruebas, en verde.
- Recorridos con navegador que usan archivos: 22 de 23 archivos en verde, 93 pruebas. En la primera corrida 7 quedaron sin resultado válido (Docker no creó una red y la corrida se interrumpió); repetidos el 2026-12-26, 6 pasaron.
- En rojo: `tests/p9-large-files-integration.test.mjs`, dos veces, la segunda sin nada en paralelo. El primer ZIP de 50 MB, subido solo, recibe 422 `FILE_REJECTED`. El mismo archivo enviado directo al antivirus, sin la API, se rechaza a los 25,5 s con `Heuristics.Limits.Exceeded.MaxScanTime` (la prueba usa un límite de 25 s; la aplicación, 12 s). Este recorrido había pasado el 2026-12-24 con `e0b7f284`; no se determinó por qué ahora tarda más.
- `docs:check`, `lint:boundaries` e inventario de la suite: en verde.
- No se repitieron los 30 recorridos con navegador que no usan archivos, ni `wrappers`.

## Límites

- El servidor necesita unos 2 GB libres para el peor caso de 4 subidas. Los adjuntos de chat y las carpetas de Mi estudio no pasan por este tope: sólo los acota el cupo del transporte, igual que antes, y comparten el mismo antivirus.
- Los tiempos son de esta computadora; un servidor más lento puede necesitar un tope menor.

## Hallazgo aparte, corregido el 2026-12-26

El antivirus rechaza archivos limpios de Biblioteca y de entregas cuando tarda más de 12 s. Con la configuración local fueron rechazados (`Heuristics.Limits.Exceeded.MaxScanTime`) un ZIP de unos 20 MB y otro de unos 45 MB con imágenes JPG sintéticas, y un XLSX de unos 45 MB con esas mismas imágenes; un ZIP de 5 MB pasó en 5,8 s. Ya ocurría con una sola subida. El rechazo es definitivo para esa carga. No se probó con fotos reales. Es también la causa del recorrido en rojo. La corrección, que también cambia los hilos y tiempos del antivirus descritos arriba, está en [su registro](2026-12-26-root-tiempo-antivirus.md).

## Primer paso pendiente

Ninguno propio; sigue en el registro del antivirus.

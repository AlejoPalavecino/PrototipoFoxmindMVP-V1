# Archivos limpios rechazados por el tiempo del antivirus

- **Estado:** implementado y verificado localmente; commit y push a `main` autorizados
- **Agente:** coordinador (root), único escritor
- **Pedido:** el 2026-12-26 el usuario pidió corregir el rechazo por tiempo («Sí, corregilo») y, con la causa y el riesgo a la vista, desactivar 297 reglas de phishing por correo («Sí, desactivalas»). Ese mismo día autorizó el commit y el push a `main` al terminar las pruebas («cuando terminen las pruebas, hacé el commit y subilo a main»). No autoriza despliegue.
- **Punto de partida:** `main`, commit `e0b7f284`, sobre los cambios sin commit de [subidas simultáneas](2026-12-24-root-subidas-simultaneas-archivos.md)

## Causa

ClamAV tiene 297 firmas `Email.Phishing.VOF1-*` pensadas para adjuntos de un correo. Cada una es una expresión regular que se busca en todo archivo que empieza con `PK` (ZIP, DOCX, PPTX, XLSX), y recién después se comprueba si venía en un correo. En un archivo de 50 MB son cientos de recorridas completas: el análisis superaba el límite de 12 s, ClamAV respondía `Heuristics.Limits.Exceeded.MaxScanTime` y FoxMind lo trataba como un archivo peligroso.

La causa se aisló por descarte. Quitar la firma que encabeza las estadísticas de ClamAV (`Img.Exploit.CVE_2017_2902-…`) no cambiaba el tiempo; quitar estas 297, sí. Tiempos con `clamscan`, sin límite de procesador, descontada la carga de las firmas:

| Archivo | Con las 297 | Sin las 297 |
| --- | --- | --- |
| ZIP de 50 MB del recorrido `p9-large-files` | 26 s | 4 s |
| ZIP de 45 MB con JPG sintéticos | 46 s | 9 s |
| XLSX de 45 MB | 44 s | 7 s |

## Cambio

- `config/clamav-ignored-signatures.ign2` lista las 297 firmas por nombre exacto. Se monta en `/var/lib/clamav/foxmind.ign2` en la aplicación local y en los entornos de prueba P4 y P5.
- `MaxScanTime` queda en 25 s, `MaxThreads` en 4 y `MaxQueue` en 8 en los tres. Con un hilo por subida, las 4 simultáneas terminan dentro del plazo de 30 s de la API, que no cambia.
- `ClamdScanner` trata sólo `Heuristics.Limits.Exceeded.MaxScanTime` como `SERVICE_UNAVAILABLE`: el archivo sigue cerrado y se puede reintentar. Virus, cifrados, macros y los demás límites siguen siendo `FILE_REJECTED`.
- La web dice «No pudimos terminar de revisar el archivo. Volvé a intentar en unos minutos.» cuando la carga del contenido responde 503, en Biblioteca, entregas, consignas, plan del aula, Mi estudio y adjuntos del chat. No hay códigos nuevos en la API. Como la API no informa el motivo del 503, el mismo aviso aparece si falla otra parte de la revisión o no hay lugar.

## Riesgo aceptado

Un ZIP que contenga un correo guardado, con otro ZIP adentro que lleve uno de esos nombres de phishing, ya no lo marcan estas 297 firmas. Las demás, unos 3,6 millones, siguen activas y revisan también el contenido.

## Mediciones con el antivirus configurado

`clamd` real, con la lista montada, 4 GB de memoria y 4 hilos; segundos hasta la respuesta. En la columna de a 4, los archivos tienen contenido distinto para que no responda la memoria de archivos ya vistos.

| Archivo | Solo, 1,5 CPU | De a 4, 1,5 CPU | De a 4, sin límite de CPU |
| --- | --- | --- | --- |
| ZIP de 50 MB | 3,2 | 9,7 | 4,1 |
| ZIP de 45 MB con JPG | 5,8 | 14,8 | 5,7 |
| XLSX de 45 MB | 4,6 | 13,3 | 5,6 |

El antivirus usó 1 GB de memoria al terminar cada tanda.

## Verificación

- `tests/p9-scanner-budgets.test.mjs`: se vio en rojo antes del cambio y en verde después. Cambia a propósito la expectativa anterior, que fijaba `MaxScanTime` como `FILE_REJECTED`; controla la lista exacta, su montaje y que los tiempos entren en el plazo.
- `tests/p4-services.test.mjs`, con ClamAV real: un ZIP limpio de unos 47 MB pasa y el mismo ZIP con el virus de prueba EICAR en uno de sus archivos se rechaza.
- `tests/parity-file-client.test.mjs`: los avisos de cada carga; un archivo rechazado sigue pidiendo otro.
- `tests/p9-large-files-integration.test.mjs`, el recorrido que estaba en rojo: 3 de 3 corridas en verde, solo. En una corrida anterior, junto con otra suite pesada, el antivirus aprobó los cinco archivos de 50 MB, pero después falló la lectura de uno desde el almacenamiento recién reiniciado (`SERVICE_UNAVAILABLE`); no se repitió.
- `fast`: 3951 en verde, 0 fallas.
- `owned-db` y `owned-services`: 198 archivos, 1064 pruebas, en verde.
- Recorridos con navegador que usan archivos: 23 archivos, 94 pruebas, en verde.
- En una primera tanda, que se cortó a pedido del usuario, 4 archivos fallaron: Docker no levantó contenedores o redes y venció un plazo de lectura de documentos (`AI_INPUT_LIMIT`). Repetidos de a uno, los 4 pasaron; se atribuye a la carga del equipo. El resto se corrió con menos pruebas a la vez.
- Compilación de API y web, `docs:check`, `lint:boundaries` e inventario de la suite: en verde.
- No se corrieron `wrappers` ni los 30 recorridos con navegador que no usan archivos.

## Límites

- La aplicación local toma la configuración nueva la próxima vez que el usuario corra `local:up`; no se ejecutó. Un despliegue debe montar la misma lista.
- La lista es por nombre: si ClamAV publica firmas nuevas de ese tipo, no quedan excluidas y podría volver la demora.
- Tres diagnósticos opcionales (`p9-*-scanner-*diagnostic*`), fuera de las suites, fijan la configuración vieja y ya estaban desactualizados. No se tocaron.
- No se probó con fotos reales.

## Primer paso pendiente

Que el usuario corra `local:up` para que su aplicación local tome la configuración nueva del antivirus.

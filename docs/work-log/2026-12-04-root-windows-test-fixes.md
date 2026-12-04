# 2026-12-04 · Pruebas que fallan sólo en Windows

## Alcance

- Pedido del usuario: arreglar las fallas de pruebas que aparecen sólo en Windows, encontradas al correr `fast` y `owned-db` completos sobre F0–F4 el 2026-12-03.
- Rol: coordinador único escritor. Rama `main`, commit inicial `854d114f`. Sesión no expuesta.
- No autoriza cambios de producto, commits, push ni despliegue. Sólo pruebas y la configuración de saltos de línea del repositorio.

## Fallas de partida

En Windows 11, Node 24.20.0 y `core.autocrlf=true`; en CI (Linux) las mismas pruebas pasan.

| Prueba | Síntoma |
|---|---|
| `tests/json-body-reader.test.mjs` | «no transport layer reads request bytes by itself»: la lista de lectores binarios sale vacía. |
| `tests/shared-primitives-guard.test.mjs` | Dos pruebas comparan rutas con `/` y reciben rutas con `\`. |
| `tests/row-types-database.test.mjs` | El archivo generado se lee con `\r\n` y el generador produce `\n`; ignorando `\r`, coinciden. |
| `tests/study-upload-deadline.test.mjs` | El adjunto que gotea bytes termina en `ECONNRESET` en vez de leer el `408`. |

## Causas y cambios

- **Guardas de rutas** (`json-body-reader`, `shared-primitives-guard`): recorrían el árbol con `path.join`, que en Windows usa `\`, y comparaban contra listas escritas con `/`. Ahora arman la ruta con `/` en todas las plataformas.
- **Tipos de fila generados**: con `core.autocrlf=true` el archivo se extraía con `\r\n` y la prueba lo compara byte a byte con la salida del generador. `.gitattributes` fija `eol=lf` para `apps/api/src/platform/database/rows.generated.ts`, como ya hacía con otros archivos comparados por bytes.
- **Subida que gotea** (`study-upload-deadline`, prueba 3): una traza temporal mostró que el proxy envía el `408` al vencer el tick de 20 s, la prueba escribe enseguida un byte más sobre la conexión ya cerrada y el sistema responde con un reset. Windows descarta el `408` recibido y sin leer al llegar el reset; Linux lo entrega primero. La prueba ahora da turnos al event loop después de cada tick para leer la respuesta, y deja de escribir si ya llegó. Si el proxy no cortara, el bucle termina a los 24 s y la prueba falla igual que antes.
  - La primera hipótesis (el `destroy` final de la prueba llegaba antes que el `408`) resultó falsa: con una espera antes del `destroy` la falla seguía igual.
  - El producto no cambia. Un navegador en Windows que siga enviando bytes después del corte podría ver un reset en vez del `408`; no se evaluó ni se corrigió.

## Comprobaciones (Windows 11, Node 24.20.0)

| Comando | Resultado |
|---|---|
| `node --test` sobre `json-body-reader` y `shared-primitives-guard` | 3/3 y 3/3 |
| `row-types-database` contra una base migrada propia | 1/1 |
| `study-upload-deadline`, ocho corridas seguidas | 3/3 en las ocho |
| `file-proxy-upload-deadline` | 2/2 |
| `docs:check` | 264 archivos, 1377 enlaces, 0 problemas |
| `run-complete-suite.mjs --check` | 804 pruebas inventariadas y ruteadas |

No se corrieron otra vez `fast`, `owned-db` ni `wrappers` completos: sólo los archivos tocados. No se verificó en Linux; en CI estas pruebas ya pasaban.

## Estado

El usuario autorizó el commit el 2026-12-04; no autorizó push. Primer paso pendiente: push si el usuario lo autoriza.

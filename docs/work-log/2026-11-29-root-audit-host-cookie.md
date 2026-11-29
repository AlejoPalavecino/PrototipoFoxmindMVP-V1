# Prefijo `__Host-` en la cookie de sesión (S14)

Coordinador /root, sesión en la nube del 2026-11-29, sin identificador expuesto. Rama de trabajo `ccr-9af7730d-b67ekz`, igual a `main` `5a000a7`. Mismo contenedor que en [D3/D4](2026-11-28-root-audit-transport-queues.md): Node 24.22.3 en el scratchpad, Docker propio y envoltorios sin privilegios de `initdb` y `pg_ctl`. No se leyó `.env` ni `.test-artifacts/`.

Encargo: S14 de la [auditoría](2026-11-26-root-full-stack-audit.md) («Vamos el S14», 2026-11-29). Al empezar no había autorización de commit ni push para este bloque; se pide al cerrar la implementación local.

## Estado al empezar

- La primera mitad del hallazgo ya estaba resuelta por F1 ([transporte compartido](2026-11-26-root-audit-shared-transport.md)): `relayHeaders` reenvía cualquier `Set-Cookie` sólo desde el proxy de identidad, y los demás proxies sólo el borrado exacto de la sesión.
- Queda la segunda mitad: la cookie se llama `foxmind_session`, sin prefijo. Una cookie sin prefijo puede plantarse desde un subdominio o por HTTP (*cookie tossing*). `__Host-` obliga al navegador a aceptarla sólo con `Secure` y `Path=/`, sin `Domain`, desde un origen seguro.
- `Secure` ya depende de la configuración: `secureCookies` es falso sólo con `AUTH_LOCAL_HTTP=true`, que exige origen `http://` de *loopback* y prohíbe `NODE_ENV=production`.

## Diseño

- Con `secureCookies`, el nombre es `__Host-foxmind_session`. En HTTP local sigue siendo `foxmind_session`, porque el navegador rechaza un `__Host-` sin `Secure`.
- El lector `readSessionCookie` recibe la configuración y acepta sólo el nombre que le corresponde. Con `Secure`, una `foxmind_session` sin prefijo se ignora, así que una cookie plantada no autentica.
- Sin transición: el cambio sólo afecta a un despliegue con HTTPS, y no hay despliegue autorizado. En un despliegue, las sesiones abiertas se cerrarían una vez y la cookie vieja quedaría ignorada hasta vencer (12 h como máximo). En local no cambia nada.
- El proxy web reconoce el borrado de los dos nombres; el de `__Host-` sólo con `Secure`.

## Qué cambió

- [session-cookies](../../apps/api/src/modules/identity/accounts/presentation/session-cookies.ts): `sessionCookieName(config)` da `__Host-foxmind_session` con `secureCookies` y `foxmind_session` sin él. La cookie y su borrado usan ese nombre; los atributos no cambian (`Path=/; HttpOnly; SameSite=Lax`, `Secure` según la configuración, sin `Domain`).
- [transporte de identidad](../../apps/api/src/modules/identity/accounts/presentation/transport.ts): `readSessionCookie(header, config)` exige la configuración y lee sólo el nombre que le corresponde. Se actualizaron sus llamadores: la admisión compartida (`identifyRequest` y `authenticateInTransaction`), el acceso a archivos y la lectura del cupo de IA.
- [transporte web](../../apps/web/src/application/server/transport/api-transport.ts): `SESSION_CLEAR` acepta el borrado de `__Host-foxmind_session` sólo con `Secure`, y el de `foxmind_session` igual que antes.
- La prueba `agenda-client-http` llamaba al lector sin configuración; ahora le pasa la de la prueba.

## Comprobaciones

| Prueba | RED (código anterior) | GREEN |
| --- | --- | --- |
| `p33-identity-security` S2: con `Secure`, la cookie y su borrado empiezan con `__Host-foxmind_session=`; en HTTP local, con `foxmind_session=` | falla | 16/16 |
| `http-admission` S14: con `Secure`, una `foxmind_session` sin prefijo no autentica ni llega a la base. La prefijada sí autentica, aunque llegue junto a la vieja. Dos prefijadas no se aceptan y se borran con el nombre prefijado | falla | 4/4 |
| `web-proxy-transport` S14: el borrado `__Host-` con `Secure` cruza un proxy que no es de identidad; sin `Secure`, con `Domain` o con valor, no cruza | falla | 5/5 |
| `agenda-client-http`, `study-runtime` | — | en verde |

Para correr las pruebas por archivo hubo que recompilar `.build/api` y `.build/p33-security` (`tsc -p`). Las suites lo hacen solas.
- Contrato [accounts-sessions](../api/accounts-sessions.openapi.json) actualizado, no retirado. El esquema `SessionCookie` pasa a llamarse `__Host-foxmind_session` y su descripción menciona la excepción local. Las seis descripciones de `Set-Cookie` se ajustaron igual. `p31-contracts` da 9/9 y `docs:check`, 0 problemas.
- Guía de [identidad](../engineering/identity/README.md): una línea con el nombre, la excepción local y el rechazo de la cookie sin prefijo.

## Suites

`run-complete-suite` con Node 24.22.3 sobre `main` `5a000a7` más el candidato `sha256:fd7db33099bba56f60b047acab004efb40956e22da9ada795dd355de21d5eed2` (`git diff --binary HEAD -- apps tests scripts src`):

| Suite | Resultado |
| --- | --- |
| `fast` | 3309/3309 |
| `owned-db` | 973/973 |
| `wrappers` | 19/19 |

Antes de lanzarlas hubo que reiniciar Docker y volver a bajar las imágenes de `compose*.yaml`, como en sesiones anteriores. Después de lanzarlas cambiaron el contrato OpenAPI y la guía de identidad, pero ninguno de los dos entra en el candidato. `p31-contracts` se repitió aparte con el contrato nuevo: 9/9.

## Estado

- El 2026-11-29 el usuario autorizó commit y push a `main`; quedó anotado en AGENTS.md. El hash del commit y el resultado del push se comprueban en Git, no se anotan acá. Sin despliegue.
- Primer paso al retomar: no queda nada abierto en S14. Lo que sigue de la auditoría depende de que el usuario elija bloque: los restos de S7 y S8, D9, la unificación de los lectores de cuerpo de D3 y la deuda sin tablero.

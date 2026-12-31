# Tarifas de Gemini 3.8 Flash para 2027

- **Fecha:** 2026-12-31. **Rol:** coordinador, único escritor. **Rama:** `claude/lucid-ramanujan-aok5qe`, base `01f153fd`.
- **Pedido:** «actualizá las tarifas de Gemini en el código». No concede leer ni editar el `.env`, gastar API ni desplegar.
- **Alcance:** `scripts/ai-model-comparison.mjs`, el riesgo 5 del [tablero](../../odd/tasks/ai-provider-comparison.md) y este registro. No cambia la aplicación, contratos ni datos.

## Precio confirmado

Leído el 2026-12-31 en la [lista de precios de Google](https://aistudio.google.com/docs/pricing), nivel Standard, en USD por millón de tokens. La página no aclara la zona horaria.

| `gemini-3.8-flash` | Hasta el 2026-12-31 | Desde el 2027-01-01 |
|---|---|---|
| Entrada | 0,75 | 1,50 |
| Salida, con razonamiento | 3,75 | 7,50 |

No tiene escalones por largo del pedido. `gemini-3.1-flash-lite-image` sigue en 0,25 de entrada, 1,50 de texto y 30 de imagen, sin cambios anunciados.

## Qué cambió

- `defaultCandidates` usa 1,50/7,50. Era la única tarifa de este modelo en el código. Con ella `npm run ai:compare` calcula el costo máximo y corta en el tope de gasto.
- Las mediciones y los pilotos anteriores conservan la tarifa con la que se calcularon.

## Qué falta, del lado del usuario

La aplicación no tiene un precio propio: reserva y descuenta el saldo con las variables de `.env`. Desde el 1 de enero:

```
AI_INPUT_USD_PER_MILLION=1.50
AI_OUTPUT_USD_PER_MILLION=7.50
```

- Valen si `AI_MODEL` es `gemini-3.8-flash`. Las variables `AI_IMAGE_*` no cambian.
- Se aplican al reiniciar con `npm run local:restart`. Los trabajos ya encolados conservan la tarifa que guardaron.
- Si `AI_TEXT_PROFILES_JSON` declara tarifas para ese modelo, también hay que cambiarlas ahí.
- Si siguen en 0,75/3,75, FoxMind descontaría la mitad del costo real de Gemini.

## Comprobación

- `npm run ai:compare` sin opciones, que no llama a proveedores: el costo máximo de los 99 pedidos pasa de USD 7,87 a 9,94.
- `tests/ai-model-comparison.test.mjs`: 9 pruebas; `tests/ai-execution-snapshot.test.mjs`: 6. Sin fallas.
- `docs:check`: sin problemas.
- No se corrieron las demás suites, porque el cambio no llega a la aplicación. No se leyó ningún `.env`.

## Primer paso pendiente

Que el usuario cambie las dos variables de su `.env` y reinicie la app local.

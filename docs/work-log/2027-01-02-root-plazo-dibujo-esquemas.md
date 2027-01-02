# Plazo del dibujo de esquemas en el servidor

- **Fecha:** 2027-01-02
- **Agente:** root
- **Rama:** `claude/funny-meitner-0p3wvc`, desde `main` en `40b4936`
- **Autorización:** «Corregí el plazo del dibujo de esquemas en el servidor». No concede pull request, merge, push a `main` ni despliegue.

## El problema

El 31 de diciembre el control de `main` falló en «F4: el PNG del servidor dibuja cada tipo de forma determinista», con `SERVICE_UNAVAILABLE` a los 3,3 s ([registro](2026-12-31-root-accesibilidad-etapa-3.md)).

El dibujo tenía dos plazos. El de afuera se podía configurar y valía 3 s por defecto. El de adentro del hilo estaba fijo en 3 s, así que pedir más tiempo no servía de nada. La prueba pedía 15 s y se cortaba igual a los 3.

En la aplicación, la IA se cobra antes de dibujar. Con el servidor cargado, ese corte descartaba un esquema ya pagado y el docente recibía un error.

**Reproducido.** Con el generador y el hilo reales, y el proceso frenado a propósito, un pedido con plazo de 30 s fallaba a los 3,8 y a los 4,8 s. El error original, que el hilo no informa, era `timeout: 2% complete`. Eso confirma la causa que antes se había deducido de los tiempos.

## El arreglo

- El plazo viaja al hilo con el pedido. Adentro se redondea hacia arriba a segundos enteros, lo único que acepta `sharp`, para que mande el de quien pidió el dibujo.
- En producción pasa de 3 a 10 s, el mismo valor que el generador de PDF desde el 11 de diciembre. El trabajo visual completo sigue con 180 s.

No cambian la cancelación, el límite de memoria del hilo, el código de error, la imagen ni su versión. Tampoco contratos, datos ni dependencias.

## Pruebas

- Una prueba nueva en `foxy-diagram-renderer.test.mjs`: el hilo real con un dibujo que necesita cinco segundos. Falla antes del arreglo y pasa después. Comprueba también los 10 s por defecto y que un plazo corto siga cortando.
- Con el mismo freno que antes lo hacía fallar, el dibujo real termina bien en 3,9, 4,1 y 7,1 s.
- Límites, `docs:check` y registro de la suite, sin errores.
- Grupo rápido entero: 4.089 en verde, 0 fallas.
- Las nueve pruebas de visuales con base de datos, en verde. Tres fallaron al principio porque se corrieron sin la precarga de la suite (`scripts/register-api-test-build.mjs`); con ella pasan.
- No se corrió la suite completa: faltan los demás grupos con base de datos, navegador y servicios.

## Límites

- La imagen exacta de las aperturas (`exact-opening-image-renderer.ts`) tiene su propio plazo fijo de 3 s y quedó igual: no es un esquema. Es un dibujo de formas, sin texto, y no se vio fallar.
- Un dibujo que tarde más de 10 s se sigue cortando, con el esquema ya cobrado.

## Primer paso pendiente

Publicar el cambio en la rama y, con permiso del usuario, abrir su pull request.

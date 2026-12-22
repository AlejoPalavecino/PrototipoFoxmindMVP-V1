# 2026-12-22 — Logo de Foxy en los chats

- **Estado:** terminado
- **Autoría:** root (coordinador), sesión no expuesta
- **Pedido:** «Podes acomodar esos logos de los chats para que sea el nuevo logo de Foxy».
- **Punto de partida:** `main`, commit `690c7e56`, checkout principal

## Cambios

- La cabecera del chat y la firma de los mensajes de Foxy usan `/brand/foxy-mark-128.webp`, la marca vigente y la de la maqueta. Antes usaban `/brujula/foxy-logotipo-redondo.webp`. El cambio está en `marcaFoxy` (`apps/shared-ui/rediseno/chat.tsx`), que comparten Foxy AI y Mi estudio.
- Una prueba en `tests/brand-foundation.test.mjs` fija esa imagen.
- El archivo anterior se conserva: lo usa la maqueta `design/acompanamiento/`.

No cambia contratos ni datos.

## Verificación

- 58 pruebas relacionadas (marca, chat, Foxy AI, carpeta de Mi estudio y cierre), `lint:boundaries` y `docs:check` en verde.
- `local:restart` compiló API y web. La cabecera de Foxy AI y la firma de los mensajes se revisaron en el navegador con la cuenta docente sintética, sin pedir generaciones.
- Sin comprobar: Mi estudio en el navegador y la suite completa.

## Publicación

El 2026-12-22 el usuario autorizó el commit y el push a `main` («Si hace el commit y subilo a main»). No concede despliegue. La suite completa corre en el CI del push.

# Identidad y cuenta

La identidad tiene un rol global exclusivo: teacher o student. El registro recibe accountRole y el perfil permite cambiar nombres y elegir un avatar predefinido de Foxy. No hay cambio de rol/correo ni subida de fotos.

## Recorridos actuales

Registro → respuesta genérica → iniciar sesión → verificar correo capturado → confirmar verificación → enlace Ir a Inicio. En la interfaz, el registro es una sola pantalla ([RegisterForm](../../../apps/web/src/features/identity/authentication/register-form.tsx)) con el rol, nombre, apellido, correo y contraseña; ningún rol viene elegido. El envío sigue siendo un único `POST /auth/register` con `accountRole`, `firstName`, `lastName`, `email` y `password`. Enviar sin rol avisa «Elegí si tu cuenta es docente o estudiante.» y lleva el foco a la primera opción. Si el registro es aceptado, el formulario se reemplaza por «Revisá tu correo» y no se muestra el contador de reenvío. La verificación no debe aceptarse por visitar una URL: requiere confirmación. Confirmada y con sesión, la pantalla da la bienvenida con el nombre y un primer paso según el rol. La recuperación se pide desde un diálogo de iniciar sesión, con el mismo `POST /auth/password-recovery/request` y la misma respuesta genérica; `/forgot-password` redirige a `/sign-in?recuperar=1` (más `next` si es un destino permitido) con `no-store` y `no-referrer`. Login verificado ordinario lleva a Inicio; las continuaciones permitidas de invitaciones conservan su validación.

Mi perfil muestra nombre y apellido editables, y correo y rol de solo lectura. La franja de identidad muestra el nombre y avatar en edición. Docentes y estudiantes pueden elegir Mis iniciales, Foxy clásico, lector, explorador o creativo. Cambiar avatar abre un selector con vista previa. Cancelar conserva el avatar anterior y Usar este avatar lo incorpora al formulario. Descartar cambios recupera los nombres y el avatar guardados. Guardar cambios confirma nombres y avatar juntos. Ante error conserva la selección para reintentar. La elección persiste en la cuenta y aparece en perfil, navegación y Mi cuenta. Cuentas existentes conservan iniciales; Mis iniciales permite restaurarlas. El panel Configuración de cuenta lleva a los controles para cambiar contraseña y cerrar sesión. El cambio de contraseña renueva la sesión actual sin extender su límite absoluto y revoca las otras. Recuperación usa correo, enlace de un uso y nueva contraseña; cierra las sesiones anteriores y exige iniciar sesión.

## Avatar predefinido

`PATCH /account` admite `avatarKey` opcional: `initials`, `foxy-classic`, `foxy-reader`, `foxy-explorer`, `foxy-creative`. Omitirlo conserva el valor. No admite null, URL, ruta libre ni upload. Perfil e identidad de sesión devuelven la elección. La migración aditiva `202611080001_account_foxy_avatar` agrega `User.avatar_key` con default `initials` y CHECK del catálogo. Mantiene autorización de cuenta propia/verificada bajo lock, sesión vigente, Origin, CSRF y límites de frecuencia. Los recursos transparentes son locales; usar el selector no llama al proveedor IA.

## Políticas que se conservan

- Contraseña: 16–128 puntos de código Unicode; nombres: 1–80 cada uno, sin caracteres de control (`p{Cc}`) ni de control bidireccional (U+061C, U+200E, U+200F, U+202A–U+202E, U+2066–U+2069); preservar espacios y escritura admitida, sin truncar ni normalizar silenciosamente.
- Sesión: 30 minutos de inactividad y 12 horas absolutas.
- Verificación: 1 hora; recuperación: 15 minutos; enlace de un uso; mínimo 60 segundos para reenvío y políticas de abuso.
- Límites de frecuencia: el inicio de sesión admite, en ventanas de 900 s, 10 intentos por correo canónico desde una misma IP (`identifierPerIp`), 100 por correo desde cualquier IP (`identifier`) y 300 por IP (pensado para una escuela entera detrás de una sola dirección). El pedido de recuperación admite 3 por correo+IP, 10 por correo y 20 por IP. Los intentos rechazados también consumen. Así, quien conozca un correo sólo agota el cupo de su propia IP; el techo por correo frena intentos distribuidos. Los cupos por correo de `login` (el de esa IP y el techo) se liberan en la misma transacción cuando un inicio de sesión con contraseña tiene éxito; un restablecimiento completado libera además los de `recovery-request`. Los cupos por correo+IP de otras direcciones vencen con su ventana. Los cupos por IP y sesión, y el marcador de enfriamiento de recuperación, no se tocan. La liberación sólo ocurre tras probar titularidad, por lo que no distingue correos desconocidos.
- El reenvío de verificación sigue el mismo reparto, en ventanas de 3600 s: 3 por cuenta+IP, 5 por cuenta desde cualquier IP y 300 por IP, más la espera de 60 s entre envíos. Así, una escuela detrás de una sola dirección no agota el reenvío de todas sus cuentas pendientes.
- Retención de controles: `account_action_controls` recibe una fila por identificador distinto, existente o no. El host de identidad ejecuta cada 10 minutos una purga acotada (hasta 1000 filas por lote y 5 lotes por ejecución) que elimina las filas cuya ventana o enfriamiento terminó hace más de 24 horas (más la mayor ventana configurada). El temporizador no retiene el proceso (`unref`) y se detiene en `onModuleDestroy()`.
- Registro/recovery no revelan existencia de cuenta. Aceptar una solicitud de correo no acredita entrega ni inicia sesión o inscripción.
- Dominio de correo debe venir en minúsculas; no reescribir el local part. Conservar soporte de direcciones entrecomilladas/internacionales y búsqueda canónica del backend.
- La cookie de sesión se llama `__Host-foxmind_session` (`Secure`, `Path=/`, sin `Domain`): ni un subdominio ni una respuesta HTTP pueden plantarla. Sólo en HTTP local de *loopback* (`AUTH_LOCAL_HTTP=true`) se llama `foxmind_session`, sin `Secure`. Con `Secure`, el lector ignora una cookie sin prefijo (S14).
- Sesión, Origin y CSRF se comprueban en el servidor. Cookies y tokens no son datos de documentación/capturas; los fragmentos de enlaces de correo no se registran.

Contrato exacto: [HTTP](../../api/accounts-sessions.md) y [OpenAPI](../../api/accounts-sessions.openapi.json). Fuentes: [runtime](../../../apps/api/src/bootstrap/identity-runtime.ts), [transportes y configuración](../../../apps/api/src/modules/identity/). La evidencia actual de UI está en [flujos](../../verification/flows.md); no revalida todos los formatos de correo o límites temporales.

## Responsabilidades del frontend

`apps/web/src/features/identity` reúne cliente/errores/validación, tipos de vista/formulario y UI de acceso/perfil/configuración. `index.ts` es la entrada de UI/model; `api.ts` expone el transporte puro sin cargar componentes. `screens/identity-screen.tsx` coordina los flujos y las continuaciones existentes. Navbar global y shell pertenecen a `application`; proxy, SSR no-store/no-referrer y script estático de captura de enlace quedan en `application/server`. Las rutas y el orden de captura se conservan; los archivos frontend anteriores están retirados. El backend conserva `modules/identity` y organiza su interior por capacidades:

- `accounts`: runtime de cuenta y perfil, seguridad, store, autenticación transaccional y transporte. Registro, recuperación, perfil y sesión conservan locks y transacciones compartidos; no se fragmenta el runtime por su longitud.
- `sessions`: proyecciones y contratos públicos independientes del driver. La implementación transaccional sigue junto al store de cuentas que gobierna sus locks.
- `mail-delivery`: contrato de entrega, adapter SMTP y outbox. Aceptación SMTP no acredita entrega al destinatario.
Las capacidades exponen contratos nombrados desde `public.ts`; las reglas puras compartidas permanecen en `identity/domain`. Ninguna capacidad importa implementaciones privadas de sus hermanas.

La configuración agregada, composición, hooks Nest y temporizador de correo pertenecen a `bootstrap/identity-configuration.ts`, `identity-runtime.ts`, `identity-mail.module.ts` e `identity-mail-lifecycle.ts`. El runtime application no arranca ni cierra correo. El adapter SMTP ofrece `close()`; el host conserva `onModuleDestroy()`, `stopMail()` y `shutdownMail()`. El cierre espera la invocación activa y los envíos antes de cerrar SMTP, sin solapamiento ni reprogramación tras detenerse.
La migración conserva comportamiento, campos, mensajes, avatar, estilos y garantías de seguridad. La evidencia del corte y límites de QA sintético están en el [registro](../../work-log/2026-11-10-root-identity-frontend.md); no representan pruebas con datos reales, correo enviado o nueva validación DB.

La reorganización backend y su evidencia sintética se registran en [TASK-013](https://github.com/AlejoPalavecino/PrototipoFoxmindMVP-V1/blob/2ed07b6794cbe5b296ad3b65b7f8a91a4ce91d81/docs/work-log/2026-11-16-worker-backend-identity-capabilities.md). No acredita entrega real de correo ni verificación sobre datos retenidos.

## Admisión de pedidos en los hosts

Todos los hosts HTTP de la API admiten con [http-admission](../../../apps/api/src/bootstrap/http-admission.ts): `admitRequest` lee la cookie, autentica, borra una cookie inválida, resuelve la dirección del cliente (sin ella, 503), cobra el cupo general, exige sesión verificada y el rol del host, y pide origen y CSRF en toda escritura. Una escritura es lo que el handler marca como tal o cualquier método que no sea GET ni HEAD. Todo 429 lleva `Retry-After`. `identifyRequest` es la primera parte, sin cupo, para hosts con cupos propios (aulas: lotes de invitaciones y códigos). `authenticateInTransaction` repite las mismas comprobaciones dentro de la transacción del dominio, sin cobrar cupo. Los hosts conservan su propio mapeo de errores y el cierre de cuerpos grandes rechazados (archivos y aulas). `IdentityRuntime` no expone su `store`: ofrece `authenticateVerifier` y `admitBuckets`. La admisión anónima (`session: 'anonymous'`) de subidas, adjuntos y recordatorios sólo cobra el cupo, porque el servicio autoriza dentro de su transacción.

## Dirección del cliente en los límites por IP

Los navegadores llegan a la API sólo a través de los proxies de Next. Sin más información, la API vería siempre la dirección del servidor web y todos los usuarios compartirían un único cupo por IP (`general-identity`, inicio de sesión y demás acciones). Para evitarlo, el proxy firma la dirección que observa en su conexión TCP y la API la acepta sólo si la firma es válida.

- La variable `FOXMIND_PROXY_CLIENT_KEY` es un secreto de servidor (base64url, al menos 32 bytes) que comparten web y API. No se expone al navegador ni se registra. Fuera de desarrollo local (`AUTH_LOCAL_HTTP=true`), la API no arranca sin ella: sin la clave todos los pedidos llegarían desde la dirección del servidor web y compartirían un único cupo por IP. En desarrollo local, sin la clave, la API usa la dirección del socket.
- El proxy envía `x-foxmind-client-address` y `x-foxmind-client-proof` (`<segundos>.<HMAC-SHA256>` sobre `foxmind-client-address-v1`, segundos y dirección). La dirección sale de `socket.remoteAddress` de la petición entrante; los encabezados `x-foxmind-client-*` que envíe un cliente nunca se reenvían.
- La API (`platform/http/client-address.ts`) usa la dirección firmada sólo si el par TCP es loopback, la firma coincide (comparación en tiempo constante), la marca de tiempo difiere como máximo 60 s y la dirección es una IP válida. En cualquier otro caso usa la dirección del socket. Una clave inválida impide el arranque.
- Proxy de borde local (Caddy o nginx en el mismo VPS, decisión del 22/11/2026): `WEB_TRUSTED_PROXY_CIDRS` (variable sólo del servidor web, CIDRs separados por comas, por ejemplo `127.0.0.1/32,::1/128`) indica qué pares TCP pueden informar `X-Forwarded-For`. Si el par está en esa lista, el encabezado se lee de derecha a izquierda, se saltean los saltos confiables y el primer salto no confiable es el cliente. Si el par es de confianza pero el encabezado falta, está mal formado o sólo contiene saltos confiables, o si la variable está mal escrita, el proxy firma `unresolved` y la API responde 503 en lugar de usar la dirección del proxy. Sin la variable, el encabezado nunca se lee. El borde debe reemplazar (no concatenar) el `X-Forwarded-For` del cliente; Caddy lo hace por defecto y en nginx corresponde `proxy_set_header X-Forwarded-For $remote_addr;`.
- Las direcciones IPv6 se reducen a su red /64 antes de firmarlas, porque un mismo equipo suele controlar todo el prefijo.
- La API sigue rechazando `AUTH_TRUSTED_PROXY_CIDRS`: sólo la web habla con ella y lo hace mediante la dirección firmada desde loopback.
- Los tamaños de cupo no cambian.

El borrado de cuenta sigue la [especificación aprobada](account-deletion.md) y está detrás de `ACCOUNT_DELETION_ENABLED`, apagada por defecto hasta la revisión legal. Con la bandera apagada, sus rutas no existen (404).

- **Pedido:** `POST /account/deletion` prueba la contraseña y exige `confirmation: "ELIMINAR"`. Usa el cupo del cambio de contraseña.
- **Gracia:** al aceptar el pedido empiezan 14 días. Se cierran todas las sesiones, se invalidan los enlaces abiertos y se manda por correo un enlace de cancelación (`/cancel-account-deletion#token=…`).
- **Cuenta pendiente:**
  - con la contraseña correcta, el inicio de sesión responde `ACCOUNT_DELETION_PENDING`; sólo lo averigua quien la sabe;
  - la recuperación de contraseña responde como para un correo desconocido;
  - sus sesiones no autentican.
- **Docente:** con aulas activas que tienen alumnos, el pedido responde `ACCOUNT_DELETION_BLOCKED`. Sus aulas activas vacías se archivan al pedir.
- **Cancelación:** `POST /auth/account-deletion/cancel` canjea el enlace una sola vez.
- **Prueba:** [p33-account-deletion](../../../tests/p33-account-deletion.test.mjs), con el correo real a un Mailpit propio.

Identidad no usa la API de modelos de Prisma (D5). El puerto de transacción tiene operaciones con nombre de dominio (`userById`, `revokeSession`, `openTokens`, etc.), implementadas en SQL en [identity-sql](../../../apps/api/src/modules/identity/accounts/infrastructure/identity-sql.ts) sobre los tipos de fila generados. Prisma queda sólo como controlador y para `$transaction`. El correo saliente inserta su trabajo también en SQL.

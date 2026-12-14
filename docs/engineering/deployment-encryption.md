# Cifrado en un despliegue

Qué cifra el código y qué tiene que poner el entorno antes de exponer FoxMind a usuarios reales. Resuelve NC1 a NC6 de la [auditoría del 13 de diciembre](../work-log/2026-12-13-root-backend-database-audit.md). Todavía no hay un entorno de despliegue definido: esta guía fija los requisitos, no un proveedor.

## En tránsito

| Tramo | Qué hace el código | Qué pone el despliegue |
| --- | --- | --- |
| Navegador → web | La web manda HSTS en producción en todas las rutas (NC6). | Un borde HTTPS con certificado válido. |
| API → PostgreSQL | En producción, la API no arranca si `DATABASE_URL` apunta a un host que no es loopback sin `sslmode=verify-full` (NC1, ver el [modelo de datos](data-model.md#roles-de-base)). | El certificado del servidor y, si la CA es propia, `sslrootcert`. |
| API → almacenamiento | El endpoint S3 es `https://` fuera de loopback. | Un endpoint con certificado válido. |
| API → correo | La API sólo habla SMTP con `127.0.0.1`, en claro, y una prueba impide que lea un host del entorno (NC5). | Un relay local (por ejemplo Postfix) que entregue con TLS **verificado** hacia el proveedor o los destinatarios: en Postfix, `smtp_tls_security_level = verify` o `secure` hacia un relay fijo. Las credenciales del proveedor viven en el relay, nunca en la API. |

## En reposo

La base guarda en texto plano el correo y el nombre de las cuentas, las respuestas de desarrollo, los turnos de Foxy y las carpetas de Estudio, que incluyen contenido de menores. No se cifra por columna: la protección en reposo es el cifrado del volumen y de las copias (NC2).

- **Base:** el volumen de PostgreSQL tiene que estar cifrado (disco cifrado del proveedor, LUKS o equivalente), con la clave fuera del mismo servidor.
- **Almacenamiento de objetos:** el bucket cifra por defecto, o definí `FILES_S3_SERVER_SIDE_ENCRYPTION` (NC3, ver [archivos](files/README.md)).
- **Backups:** el [script de backup](database-backup.md) crea el archivo sólo para su dueño y no lo cifra. Cifralo antes de sacarlo del servidor (NC4).
- **Claves de la aplicación:** las claves de sobres de invitación y de códigos de aula van por variables de entorno, desde un gestor de secretos, nunca en el repositorio ni en la imagen.

## Antes de abrir a usuarios reales

1. Volumen de la base y backups cifrados, con la clave guardada aparte.
2. `DATABASE_URL` con `sslmode=verify-full`.
3. Relay de correo con TLS verificado.
4. Borde HTTPS delante de la web.
5. Cifrado del bucket, por defecto o con `FILES_S3_SERVER_SIDE_ENCRYPTION`.

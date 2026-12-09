# ADR-0002: API pública de solo lectura, con los permisos en el código

**Estado:** Aceptado · **Fecha:** 2026-12-08

## Contexto

La página lee el CV de Strapi sin token, con el rol Public del plugin users-permissions. Ese rol se configuraba a mano en el admin, y una revisión con peticiones anónimas a la API de desarrollo (restaurada del respaldo de marzo de 2025) encontró:

- `PUT /api/freelances/:id` permitido: cualquiera podía modificar los proyectos freelance.
- `?status=draft` devolvía los borradores de cualquier tipo que se pudiera listar.
- Registro abierto (`auth.register` y `allow_register`) y el resto de las rutas de `auth`, sin cuentas de usuario que las necesiten.
- CORS que aceptaba cualquier origen con credenciales, y `X-Powered-By: Strapi`.

## Decisión

- Los permisos de los roles Public y Authenticated viven en `backend/src/permissions/role-grants.ts`. Cada arranque deja a cada rol con exactamente esas acciones y cierra el registro. Public solo lista (`find`) los seis tipos que pide la página; Authenticated no tiene ninguna.
- El middleware `global::published-only` responde 400 a cualquier `status` distinto de `published` bajo `/api`. El admin lee los borradores por sus propias rutas.
- CORS sin credenciales, solo `GET`/`HEAD`/`OPTIONS` y sin orígenes permitidos salvo los de `CORS_ORIGINS`: en producción la página y la API comparten origen y en desarrollo la página usa el proxy de su servidor.
- Los secretos y las credenciales de la base no tienen valores por defecto. El servidor no arranca si falta alguno (`REQUIRED_SETTINGS`); el build del admin no los necesita.
- Sin proveedor de correo: ya nada anónimo envía correos, y la contraseña del admin se restablece por SSH con `strapi admin:reset-user-password`.
- El límite de peticiones va en nginx (Fase 7), antes de llegar a Node. Strapi confía en `X-Forwarded-For` solo con `BEHIND_PROXY=true`, y toma una sola entrada.

## Consecuencias

- Un permiso concedido desde el admin se revoca en el siguiente arranque, y el log lo dice. Para cambiar lo que es público se edita `PUBLIC_ACTIONS`, con su prueba.
- Si la página empieza a usar una ruta nueva (un `findOne`, otro tipo), también hay que añadirla ahí.

# ADR-0003: Despliegue en el VPS, como DepAdmin

**Estado:** Aceptado · **Fecha:** 2026-12-09

## Contexto

La página estaba en GitHub Pages y la API en App Engine, que ya se apagó. El dominio `cv.osspro.site` apunta al VPS donde corre DepAdmin, que ya tiene nginx con certificados de Let's Encrypt, Docker, el usuario `deploy` y respaldos con restic en Backblaze B2.

## Decisión

- **Dos imágenes desde el mismo `Dockerfile`**, publicadas en GHCR con el commit como etiqueta:
  - `cv-api`: Strapi ya compilado, sin `tsconfig.json`, para que sus comandos (`admin:reset-user-password`) corran sin compilar. Migra la base al arrancar.
  - `cv-web`: nginx sin privilegios con la página. Solo pasa `/api/` a Strapi.
- **Compose en `/opt/cv`**: Postgres 18, `api` y `web`. Los dos puertos publicados escuchan solo en `127.0.0.1`.
  - El de la página es para el nginx del VPS.
  - El de Strapi (`ADMIN_PORT`) es para el admin, por un túnel SSH (`ssh -L 1337:127.0.0.1:8066`). Desde internet no se llega ni a `/admin` ni a las rutas del admin en la raíz (`/content-manager`, `/upload`…): el nginx de `web` responde con la página.
- **nginx de `web`:**
  - Solo deja pasar `GET` a `/api/`, con un límite de 10 peticiones por segundo por cliente y ráfagas de 30. Una visita hace seis por idioma.
  - Toma la IP del cliente de la única entrada de `X-Forwarded-For` que pone el nginx del VPS, y la manda igual a Strapi (`BEHIND_PROXY=true`).
- **CSP estricta** (`infra/web/security-headers.conf`):
  - Sin `'unsafe-inline'` y sin otros sitios. Los scripts y estilos de Angular llevan un nonce nuevo en cada petición (`$request_id`, que nginx escribe donde el build dejó `CSP_NONCE`).
  - La fuente Open Sans se sirve desde el propio sitio.
  - El servidor de las pruebas e2e lee el mismo archivo, así que lo que la política rechace falla en CI.
- **Caché:**
  - Los archivos con hash en el nombre (`main-*.js`, `styles-*.css`, `/media/`) son inmutables por un año.
  - `index.html` nunca se guarda, porque cada copia lleva su nonce.
  - Los PDF, las traducciones y el ícono se revisan en cada visita: conservan su nombre entre versiones.
- **Despliegue**: cuando CI pasa en `main`, el workflow `Deploy`:
  1. construye y publica las imágenes;
  2. copia el compose y los scripts por SSH;
  3. corre `deploy.sh <commit>`, que respalda la base antes de que Strapi migre y, si la versión nueva no queda sana, regresa a la anterior;
  4. revisa desde fuera la CSP y la API.
- **Respaldos** (`backup.sh`, `restore-test.sh`), los de DepAdmin:
  - Un `pg_dump` cifrado con restic cada noche y antes de cada despliegue, más los archivos subidos en el admin.
  - Guardados en el VPS y en el bucket de B2 de DepAdmin, en una carpeta propia.
  - Avisos por healthchecks.io y un simulacro de restauración cada tres meses.
- **Datos iniciales**: una copia de la base de desarrollo. Es el respaldo de marzo de 2025 con la fecha de nacimiento corregida (se comparó tabla por tabla) y sin tokens de API. El admin cambia su contraseña con `admin:reset-user-password`.

## Riesgos aceptados

`pnpm audit --prod --audit-level high` corre en CI. Estos avisos se ignoran en `auditConfig.ignoreGhsas` de `pnpm-workspace.yaml` porque vienen de Strapi, que fija la versión vulnerable, y no llegan a lo que se expone:

- **`tar` 7** (22 avisos): solo lo cargan el importador de archivos de `strapi import` y la CLI de Strapi Cloud, que aquí no se usan. El servidor nunca descomprime un archivo de una petición; la transferencia remota manda registros, no archivos `.tar`.
- **`react-router` 6** (un ReDoS): está en el admin, en el navegador, y al admin solo se llega por el túnel.
- **`zod` 3** (en `koa-body`): solo valida las opciones de `koa-body`, que son la configuración del servidor, nunca lo que manda una petición. Además, nginx solo deja pasar `GET` a la API.

Cuando Strapi los actualice, se quitan de la lista.

## Consecuencias

- Una versión nueva llega a producción con solo fusionar a `main`, y vuelve sola a la anterior si no arranca.
- Editar el CV pide el túnel SSH. Es el precio de que el admin no esté en internet.
- El VPS comparte recursos con DepAdmin. Medido en local, con tráfico y una sesión en el admin: Strapi unos 135 MB de RAM, Postgres 65 MB y nginx 5 MB.

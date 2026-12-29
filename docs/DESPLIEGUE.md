# Despliegue en el VPS

Esta guía publica el CV en **https://cv.osspro.site**, en el mismo VPS de DepAdmin. Se sigue una sola vez, en orden. Las decisiones están en el [ADR-0003](adr/0003-despliegue-en-el-vps.md).

Al final queda así:

```
Navegador ──HTTPS──▶ nginx del VPS (certificado de Let's Encrypt)
                        │  127.0.0.1:8065
                        ▼
                     contenedor web (nginx: la página, su CSP y el límite de peticiones) ──/api──▶ contenedor api (Strapi)
                                                                                                         │
Tú ──ssh -L──▶ 127.0.0.1:8066 (el admin de Strapi, solo por el túnel) ──────────────────────────────────▶┤
                                                                                                         ▼
                                                                                                contenedor db (Postgres 18)
```

- **Cada cambio que llega a `main` se publica solo.** Cuando pasa CI, GitHub Actions construye las imágenes, las sube a GHCR, las despliega en el VPS por SSH y revisa el sitio desde fuera.
- **Respaldo cifrado cada noche,** en el VPS y en Backblaze B2, con los mismos scripts de DepAdmin.
- **El admin no está en internet.** Se entra por un túnel SSH (paso 9).

**DepAdmin ya dejó listo** nginx con su servidor por defecto que rechaza lo desconocido, el firewall, Docker, el usuario `deploy`, el registro CAA del dominio, la cuenta de B2 y la de healthchecks.io. Esta guía no los repite: si algo de eso falta, está en `docs/DESPLIEGUE.md` de DepAdmin.

**Convenciones de la guía:**

- `TU_IP` es la IPv4 pública del VPS (`69.62.71.86`).
- Los comandos con `sudo` se corren con tu usuario de siempre en el VPS.
- Los que dicen **(como deploy)** se corren como el usuario `deploy`: entra con `sudo -iu deploy`.
- Los que dicen **(en tu computadora)** se corren en tu máquina, no en el VPS.

---

## 0. Antes de empezar

En el VPS:

```bash
free -h                                              # el CV usa unos 200 MB además de DepAdmin
df -h /                                              # unos 5 GB libres: durante un despliegue conviven dos imágenes de Strapi, de 1.3 GB cada una
ss -ltn | grep -E ':(8065|8066)\b' || echo "8065 y 8066 están libres"
```

Si algún puerto está ocupado, elige otros y cámbialos en los pasos 4 y 5.

**(en tu computadora)** El subdominio ya apunta al VPS:

```bash
dig +short cv.osspro.site       # debe imprimir TU_IP
```

---

## 1. Las carpetas

```bash
sudo install -d -o deploy -g deploy -m 750 /opt/cv
sudo install -d -o deploy -g deploy -m 700 /var/backups/cv
```

---

## 2. La llave SSH de GitHub Actions

Una llave propia del CV, separada de la de DepAdmin: si un día hay que revocarla, la otra sigue funcionando.

1. **(en tu computadora)** Créala sin frase de paso, porque la usa un robot:

   ```bash
   ssh-keygen -t ed25519 -C "github-actions-cv" -f ~/.ssh/cv_deploy -N ""
   cat ~/.ssh/cv_deploy.pub         # copia esta línea
   ```

2. En el VPS, autorízala para `deploy`. Pega la línea en lugar de `PEGA_AQUI`:

   ```bash
   echo 'PEGA_AQUI' | sudo tee -a /home/deploy/.ssh/authorized_keys
   ```

3. **(en tu computadora)** Pruébala. Debe mostrar los contenedores de DepAdmin, sin pedir contraseña. `IdentitiesOnly=yes` hace que SSH use solo esta llave; sin él también prueba tus otras llaves (la de DepAdmin, por ejemplo) y la prueba puede pasar aunque esta no esté autorizada:

   ```bash
   ssh -i ~/.ssh/cv_deploy -o IdentitiesOnly=yes deploy@TU_IP docker ps
   ```

---

## 3. El virtual host y el HTTPS

1. Crea el virtual host. Es el mismo contenido que `infra/nginx/cv.osspro.site.conf` del repositorio:

   ```bash
   sudo tee /etc/nginx/sites-available/cv.osspro.site > /dev/null <<'EOF'
   server {
       listen 80;
       listen [::]:80;
       server_name cv.osspro.site;

       location / {
           proxy_pass http://127.0.0.1:8065;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Forwarded-For $remote_addr;
           proxy_set_header X-Forwarded-Proto $scheme;
           client_max_body_size 1m;
           proxy_read_timeout 30s;
       }
   }
   EOF
   sudo ln -s /etc/nginx/sites-available/cv.osspro.site /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```

2. Saca el certificado:

   ```bash
   sudo certbot --nginx -d cv.osspro.site
   ```

3. Abre https://cv.osspro.site: debe salir el candado y un **502 Bad Gateway**, porque el CV todavía no corre.

---

## 4. Los secretos del VPS

**(como deploy)** Crea el `.env` en `/opt/cv`, junto a `deploy.sh`, que lo busca ahí. Cada secreto es nuevo, sale al azar y nunca se escribe a mano. Ninguno viene de desarrollo ni de la API vieja:

```bash
b64() { openssl rand -base64 32; }
cat > /opt/cv/.env <<EOF
POSTGRES_PASSWORD=$(openssl rand -hex 32)
APP_KEYS=$(b64),$(b64),$(b64),$(b64)
API_TOKEN_SALT=$(b64)
ADMIN_JWT_SECRET=$(b64)
TRANSFER_TOKEN_SALT=$(b64)
JWT_SECRET=$(b64)
ENCRYPTION_KEY=$(b64)
CV_IMAGE=ghcr.io/osspro/cv
CV_TAG=latest
WEB_PORT=8065
ADMIN_PORT=8066
EOF
chmod 600 /opt/cv/.env
exit
```

- **Respalda este `.env` en tu gestor de contraseñas.** `ENCRYPTION_KEY` no debe cambiar nunca.
- **`POSTGRES_PASSWORD` se usa solo la primera vez**, cuando se crea la base. Cambiarla después en el `.env` no cambia la de la base.
- Lo que significa cada línea está en `infra/env.production.example`.

---

## 5. GitHub y el primer despliegue

1. **(en tu computadora, desde la carpeta del repositorio)** Crea los **secrets** del repositorio con `gh`. La llave se sube directo desde el archivo: copiarla y pegarla en la página suele romper sus saltos de línea, y el despliegue falla con `error in libcrypto`:

   ```bash
   gh secret set DEPLOY_SSH_KEY < ~/.ssh/cv_deploy
   gh secret set DEPLOY_HOST --body 'TU_IP'
   ssh-keyscan -t ed25519 TU_IP | gh secret set DEPLOY_KNOWN_HOSTS
   ```

   El workflow entra como `deploy`, por el puerto 22, a `/opt/cv`. Si alguno es distinto en tu VPS, crea la **variable** que corresponda en **Settings → Secrets and variables → Actions → Variables**: `DEPLOY_USER`, `DEPLOY_PORT` o `DEPLOY_PATH`. Son variables y no secrets porque no son secretos, y así los logs no las tapan con `***`.

2. Lleva esta fase a `main`: el PR a `develop` y luego uno de `develop` a `main`. Cuando CI pasa en `main`, el workflow **Deploy** corre solo. También puedes lanzarlo en **Actions → Deploy → Run workflow**, sobre `main`.
3. **Las imágenes nacen públicas en GHCR**, como el repositorio que las publica, así que el servidor las descarga sin iniciar sesión. Si alguna saliera privada, el despliegue falla en `docker compose pull` con `denied`: en tu perfil de GitHub, **Packages → cv-api → Package settings → Change visibility → Public**, y lo mismo con `cv-web`. Las imágenes no llevan datos ni secretos. Luego pulsa **Re-run failed jobs**.
4. Cuando el paso «Deploy this commit» termina en verde, el CV corre con la base vacía: la página dice que no pudo cargar el CV. El paso 6 carga los datos.

   El último paso del workflow, «Check the site», falla con un 404 mientras la base esté vacía. Vuelve a correrlo (**Re-run failed jobs**) después del paso 6.

---

## 6. Cargar los datos (una sola vez)

Se copia tu base de desarrollo: es el respaldo de marzo de 2025 con tu fecha de nacimiento corregida, y nada más (se comparó tabla por tabla el 9 de diciembre de 2026). Si editaste algo en el admin de desarrollo desde entonces, también viaja.

1. **(en tu computadora)** Desde la carpeta del repositorio, saca la copia y súbela:

   ```bash
   pnpm db:up
   docker exec cv-dev-db-1 pg_dump -U cv -d cv --format=custom > ~/cv-inicial.dump
   scp -i ~/.ssh/cv_deploy ~/cv-inicial.dump deploy@TU_IP:/opt/cv/
   shred -u ~/cv-inicial.dump
   ```

2. **(como deploy)** Reemplaza la base vacía por la copia:

   ```bash
   cd /opt/cv
   docker compose stop api web
   docker compose exec -T db dropdb -U cv cv
   docker compose exec -T db createdb -U cv cv
   docker compose exec -T db pg_restore -U cv -d cv --no-owner --exit-on-error < cv-inicial.dump
   docker compose exec -T db psql -U cv -d cv -q -c 'TRUNCATE strapi_sessions, strapi_api_tokens, strapi_api_token_permissions, strapi_transfer_tokens, strapi_transfer_token_permissions CASCADE'
   docker compose up --detach --wait
   shred -u cv-inicial.dump
   ```

   - **El `TRUNCATE`** cierra las sesiones del admin que traía la copia y borra los tokens de API, que la página ya no usa.
   - **`shred`** borra la copia, que trae el usuario del admin y su contraseña cifrada.

3. **(como deploy)** Ponle al admin una contraseña nueva y larga. Te pide el correo y la contraseña sin mostrarla, así que no queda en el historial:

   ```bash
   docker compose exec api node node_modules/@strapi/strapi/bin/strapi.js admin:list-users      # tu correo de admin
   docker compose exec api node node_modules/@strapi/strapi/bin/strapi.js admin:reset-user-password
   ```

---

## 7. Comprobar

**(en tu computadora)**:

```bash
curl -s https://cv.osspro.site/api/profile | head -c 80; echo                      # {"data":{…
curl -s -o /dev/null -w '%{http_code}\n' 'https://cv.osspro.site/api/jobs?status=draft'   # 400
curl -s -o /dev/null -w '%{http_code}\n' -X POST https://cv.osspro.site/api/jobs         # 403
curl -sI https://cv.osspro.site | grep -iE 'content-security|strict-transport'
```

- https://cv.osspro.site muestra el CV en español y en inglés.
- https://cv.osspro.site/admin muestra el CV, no el admin.
- En **Actions → Deploy**, vuelve a correr el último workflow: «Check the site» debe pasar.

---

## 8. Respaldos y avisos

Son los de DepAdmin: un `pg_dump` cifrado con `restic` cada noche, en el VPS y en B2, más los archivos subidos en el admin. `deploy.sh` saca otro antes de cada despliegue. Mientras `restic` no esté configurado, `backup.sh` saca un respaldo sin cifrar y avisa.

**Siempre como `deploy`, nunca con `sudo`:** un archivo de root en `/var/backups/cv` hace fallar el siguiente respaldo, y con él el siguiente despliegue. Los scripts se niegan a correr con otro usuario.

1. **(como deploy)** Agrega al `.env` las llaves de B2 y la URL de healthchecks.io: son las del `.env` de DepAdmin (`grep -E '^(B2_|HEALTHCHECKS|RESTIC_REMOTE)' /opt/depadmin/.env`). El repositorio de restic es otra carpeta del mismo bucket. La contraseña de `restic` es nueva:

   ```bash
   cd /opt/cv
   cat >> .env <<EOF
   RESTIC_PASSWORD=$(openssl rand -base64 32)
   RESTIC_REMOTE_REPOSITORY=s3:TU_ENDPOINT/TU_BUCKET/cv
   B2_KEY_ID=TU_KEY_ID
   B2_APPLICATION_KEY=TU_APPLICATION_KEY
   HEALTHCHECKS_PING_URL=https://hc-ping.com/TU_PING_KEY
   EOF
   nano .env       # reemplaza los TU_… con los de DepAdmin
   ```

   **Copia `RESTIC_PASSWORD` a tu gestor de contraseñas.** Sin ella nadie puede abrir los respaldos de B2, ni siquiera tú.

2. **(como deploy)** Crea los repositorios y prueba:

   ```bash
   ./backup.sh init            # el del VPS y el de B2; si falla a medias, se repite
   ./backup.sh                 # el respaldo de cada noche, ahora a mano
   ./backup.sh list
   ./restore-test.sh           # termina con «restore-test: OK (… trabajos 24, freelances 20 …)»
   ```

   Cuando todo salga bien, borra los respaldos sin cifrar que `deploy.sh` dejó antes de que hubiera `restic`. Traen el usuario del admin y su contraseña cifrada, y `backup.sh` ya no los limpia:

   ```bash
   shred -u /var/backups/cv/cv-*.dump
   ```

3. **(como deploy)** Programa el respaldo con `crontab -e`, a las 4:00, después de los de DepAdmin y Meditorio:

   ```
   0 4 * * * /opt/cv/backup.sh >> /var/backups/cv/backup.log 2>&1
   ```

4. En healthchecks.io aparecen solas `cv-backup` (al primer respaldo) y `cv-restore-test`. Cambia la de `cv-restore-test` a un periodo de **90 días** y 7 de gracia: te recordará probar la restauración cada tres meses.
5. En UptimeRobot, crea un monitor **HTTP(s)** a `https://cv.osspro.site/api/profile`, cada 5 minutos. Falla si Strapi o la base no responden.

---

## 9. Editar el CV (el admin)

**(en tu computadora)** Abre el túnel y deja la terminal abierta mientras editas:

```bash
ssh -N -L 1337:127.0.0.1:8066 tu_usuario@TU_IP
```

Entra a http://localhost:1337/admin. Lo que publiques sale en el CV al recargar la página. Los cambios de permisos que hagas en el admin se revierten al reiniciar ([ADR-0002](adr/0002-api-publica-de-solo-lectura.md)).

---

## 10. El día a día

Los comandos de esta sección se corren **como deploy** dentro de `/opt/cv`.

| Para                           | Haz                                                                                                                                                        |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Publicar una versión           | Llévala a `main`. `deploy.sh` respalda la base antes de que Strapi migre y, si la versión nueva no arranca sana, regresa sola a la anterior                |
| Ver si todo está bien          | `docker compose ps`                                                                                                                                        |
| Ver los logs                   | `docker compose logs -f api` (o `web`, `db`); `docker compose logs --since 1h api`                                                                         |
| Volver a una versión anterior  | `./deploy.sh <commit>`, con el SHA completo de un commit de `main` que ya se desplegó. Si Strapi migró la base, restaura además el respaldo previo         |
| Un PR de Dependabot            | Llegan a `develop` el día 1 de cada mes. Si CI pasa, fusiónalo; llega a producción con el siguiente `develop → main`                                       |
| CI: el job `audit` falla       | Salió un aviso nuevo en una dependencia de producción. Actualízala, o fuerza la versión corregida con `overrides` en `pnpm-workspace.yaml` (ADR-0003)      |
| Actualizar Postgres            | Solo dentro de 18.x, a propósito: `./backup.sh`, `docker compose pull db` y `docker compose up -d --wait db`. Una versión mayor pide respaldar y restaurar |
| Ver los respaldos              | `./backup.sh list`; el último resultado en `tail /var/backups/cv/backup.log`                                                                               |
| Probar que se pueden restaurar | `./restore-test.sh`, cada tres meses                                                                                                                       |
| Cerrar las sesiones del admin  | Cambia `ADMIN_JWT_SECRET` en `.env` y corre `docker compose up -d`                                                                                         |

---

## 11. Si algo falla

| Síntoma                                          | Causa probable y solución                                                                                                                  |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **502 Bad Gateway**                              | Los contenedores no están arriba (`docker compose ps`), o `WEB_PORT` no coincide con el `proxy_pass` del virtual host                      |
| La página dice que no pudo cargar el CV          | Strapi no responde o la base está vacía: `docker compose logs --since 1h api`                                                              |
| Strapi no arranca: «Missing settings: …»         | Falta una línea en `.env`; el mensaje dice cuál (paso 4)                                                                                   |
| Deploy: `Load key …: error in libcrypto`         | El secret `DEPLOY_SSH_KEY` no es una llave válida, casi siempre por copiarla y pegarla. Súbela desde el archivo (paso 5.1)                 |
| Deploy: `Permission denied (publickey)`          | `DEPLOY_SSH_KEY` o la variable `DEPLOY_USER` están mal, o la llave pública no quedó en `/home/deploy/.ssh/authorized_keys`                 |
| Deploy: `sed: can't read .env`                   | El `.env` no está en `/opt/cv` (paso 4). Busca dónde quedó: `find /opt /home/deploy -maxdepth 3 -name .env`                                |
| Deploy: `Host key verification failed`           | `DEPLOY_KNOWN_HOSTS` no corresponde al VPS: repite el `ssh-keyscan` del paso 5.1                                                           |
| Deploy: `denied` al bajar las imágenes           | Los paquetes de GHCR son privados (paso 5.3)                                                                                               |
| Deploy: `did not come up healthy`                | La salida del workflow trae los últimos logs de `api` y `web`. `deploy.sh` ya regresó a la versión anterior                                |
| Muchos visitantes reciben 429                    | El virtual host no envía `X-Forwarded-For` (paso 3), y el límite cuenta a todos como una sola IP                                           |
| El túnel no conecta con el admin                 | `ADMIN_PORT` del `.env` no es el del `ssh -L`, o `api` no está arriba                                                                      |
| Deploy o `backup`: `files in … are not deploy's` | Algo corrió como root en `/var/backups/cv`. Como root: `chown -R deploy:deploy /var/backups/cv`, y vuelve a correrlo como `deploy`         |
| Correo de healthchecks.io: `cv-backup` falló     | Dice en qué paso (`failed at: copying to B2`). La copia del VPS ya está; revisa las llaves de B2 en el `.env` y corre `./backup.sh` a mano |

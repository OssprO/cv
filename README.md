# CV de Osiel Hernández

Currículum en línea en [cv.osspro.site](https://cv.osspro.site), en español e inglés.

- `frontend/`: la página, en Angular (`@cv/frontend`).
- `backend/`: el contenido, en Strapi 5 con PostgreSQL (`@cv/backend`). Su admin no es público: se entra por un túnel SSH.
- `e2e/`: pruebas de navegador y de la API con Playwright, contra el build, Strapi en producción y una base de datos sembrada con un CV ficticio.
- `infra/`: la base de datos de desarrollo y la producción: las imágenes (`Dockerfile`), el compose, el nginx de la página y los scripts de despliegue y respaldo. Cómo se publica: [`docs/DESPLIEGUE.md`](docs/DESPLIEGUE.md).
- Decisiones técnicas: [`docs/adr/`](docs/adr/)

## Requisitos

- Node 24 o superior (`.nvmrc`)
- pnpm 11 (`corepack enable` toma la versión de `package.json`)
- Docker, para la base de datos local y las pruebas e2e

## Arranque rápido

```bash
pnpm install
cp backend/.env.example backend/.env   # genera los secretos como indica el archivo
pnpm db:up                             # Postgres 18 en localhost:5434
pnpm db:restore <ruta al dump>         # opcional: carga un respaldo (pg_dump, formato custom)
pnpm dev                               # API en :1337 (admin en /admin) y web en :5137, que pasa /api a la API
```

## Comandos

| Comando             | Qué hace                                              |
| ------------------- | ----------------------------------------------------- |
| `pnpm dev`          | Strapi y Angular en modo desarrollo                   |
| `pnpm build`        | Compila ambos                                         |
| `pnpm test`         | Pruebas unitarias (Vitest)                            |
| `pnpm test:browser` | Pruebas e2e (Playwright); pide `pnpm build` y Docker  |
| `pnpm lint`         | Tipos y ESLint de cada paquete, sin warnings          |
| `pnpm format`       | Formatea todo con Prettier (`format:check` lo revisa) |
| `pnpm db:up`/`down` | Levanta o detiene el Postgres de desarrollo           |
| `pnpm db:restore`   | Reemplaza la base de desarrollo con un dump           |

## API pública

La página lee la API sin token, como el rol Public de Strapi, que solo puede listar lo publicado. Esos permisos están en el código ([ADR-0002](docs/adr/0002-api-publica-de-solo-lectura.md)): lo que se cambie en el admin se revierte al reiniciar.

## Actualizar Angular

Una versión mayor a la vez, desde `frontend/` y con el árbol limpio:

```bash
cd frontend
pnpm_config_filter=@cv/frontend pnpm exec ng update @angular/core@N @angular/cli@N
```

`pnpm_config_filter` es necesario: en un workspace, `pnpm list` (pnpm 11) devuelve primero la raíz y la CLI de Angular solo lee ese primer proyecto, así que sin el filtro responde «Package '@angular/core' is not a dependency» y no actualiza nada. Revisa después que TypeScript quede en el rango que pide `@angular/compiler-cli`.

## Producción

Cada cambio que llega a `main` y pasa CI se despliega solo en el VPS ([ADR-0003](docs/adr/0003-despliegue-en-el-vps.md)). La página se sirve con una CSP estricta (`infra/web/security-headers.conf`), que también aplica el servidor de las pruebas e2e: un script o estilo en línea sin el nonce las hace fallar. El admin de Strapi se usa por un túnel SSH ([`docs/DESPLIEGUE.md`](docs/DESPLIEGUE.md), paso 9).

Para probar las imágenes en local:

```bash
docker build --target api -t cv-api:local .
docker build --target web -t cv-web:local .
```

## Convenciones

- Commits con [Conventional Commits](https://www.conventionalcommits.org/) (commitlint lo revisa en cada commit).
- Ramas de trabajo hacia `develop`; `main` es lo que se despliega.

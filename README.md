# CV de Osiel Hernández

Currículum en línea en [cv.osspro.site](https://cv.osspro.site), en español e inglés.

- `frontend/`: la página, en Angular (`@cv/frontend`).
- `backend/`: el contenido, en Strapi 5 con PostgreSQL (`@cv/backend`). Su admin no es público: se entra por un túnel SSH.
- `infra/`: la base de datos de desarrollo y, más adelante, el despliegue en el VPS.
- Decisiones técnicas: [`docs/adr/`](docs/adr/)

## Requisitos

- Node 24 o superior (`.nvmrc`)
- pnpm 11 (`corepack enable` toma la versión de `package.json`)
- Docker, para la base de datos local

## Arranque rápido

```bash
pnpm install
cp backend/.env.example backend/.env   # genera los secretos como indica el archivo
pnpm db:up                             # Postgres 18 en localhost:5434
pnpm db:restore <ruta al dump>         # opcional: carga un respaldo (pg_dump, formato custom)
pnpm dev                               # API en :1337 (admin en /admin) y web en :5137
```

## Comandos

| Comando             | Qué hace                                              |
| ------------------- | ----------------------------------------------------- |
| `pnpm dev`          | Strapi y Angular en modo desarrollo                   |
| `pnpm build`        | Compila ambos                                         |
| `pnpm test`         | Pruebas unitarias (Vitest)                            |
| `pnpm format`       | Formatea todo con Prettier (`format:check` lo revisa) |
| `pnpm db:up`/`down` | Levanta o detiene el Postgres de desarrollo           |
| `pnpm db:restore`   | Reemplaza la base de desarrollo con un dump           |

## Convenciones

- Commits con [Conventional Commits](https://www.conventionalcommits.org/) (commitlint lo revisa en cada commit).
- Ramas de trabajo hacia `develop`; `main` es lo que se despliega.

# ADR-0001: Monorepo con pnpm workspaces

**Estado:** Aceptado · **Fecha:** 2026-12-04

## Contexto

El frontend (Angular) y el contenido (Strapi) vivían en dos repositorios, `OssprO/cv` y `OssprO/cv-api`, con pipelines y herramientas distintas, y se desplegaban por separado (GitHub Pages y App Engine). Ambos pasan a un VPS en contenedores, como DepAdmin, y evolucionan juntos.

## Decisión

Un solo repositorio, `OssprO/cv`, con pnpm workspaces: `frontend/` y `backend/`, más `infra/` y `docs/`. Sin Nx ni Turborepo. Node 24 (`.nvmrc`) y pnpm fijado en `packageManager`.

- `cv-api` se importó en `backend/` con su historial (merge de subárbol, como `git subtree add`). Lo anterior a la importación se consulta por el segundo padre de ese merge, con las rutas de entonces: `git log 48f0e21 -- config/admin.ts`.
- Un solo `pnpm-lock.yaml`. Los scripts de instalación de dependencias se permiten uno por uno (`allowBuilds`).
- Prettier, commitlint y husky se configuran una vez, en la raíz.

## Consecuencias

- Un cambio en el contenido y en la página que lo muestra va en el mismo PR.
- Un pipeline, una versión y un rollback para todo.
- Strapi funciona con el enlazado aislado de pnpm (sin _hoisting_), comprobado con 5.65.
- `cv-api` se archiva cuando el VPS sirva el sitio.

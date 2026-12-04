#!/usr/bin/env bash
# Loads a pg_dump (custom format) into the development database:  pnpm db:restore <dump>
# Replaces everything in the public schema. Only that schema is restored: the March 2025
# dump comes from Supabase, whose own schemas and roles don't exist here. API tokens are
# deleted: the frontend reads through the Public role, and the old one leaked.
set -euo pipefail
cd "$(dirname "$0")"

dump="${1:?usage: pnpm db:restore <path to a pg_dump custom-format file>}"
[[ -f "$dump" ]] || { echo "restore: no such file: $dump" >&2; exit 1; }

compose=(docker compose -f docker-compose.dev.yml)
psql=("${compose[@]}" exec -T db psql -U cv -d cv -v ON_ERROR_STOP=1 -q)

"${psql[@]}" -c 'DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;'
"${compose[@]}" exec -T db pg_restore -U cv -d cv -n public --no-owner --no-acl < "$dump"
"${psql[@]}" -c 'SET client_min_messages TO warning; TRUNCATE strapi_api_tokens, strapi_api_token_permissions CASCADE;'
echo "restore: $dump loaded into the development database"

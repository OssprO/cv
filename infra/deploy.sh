#!/usr/bin/env bash
# Runs on the VPS, from the Deploy workflow or by hand:  ./deploy.sh <tag>
# Pulls that version, backs up the database and replaces the containers that changed; Strapi
# migrates the database as it starts. If the new version doesn't come up healthy, it brings
# back the one that was running and fails, so the workflow shows it.
set -euo pipefail
cd "$(dirname "$0")"

tag="${1:?usage: ./deploy.sh <tag: a commit sha>}"
previous="$(sed -n 's/^CV_TAG=//p' .env)"

set_tag() {
  if grep -q '^CV_TAG=' .env; then
    sed -i "s/^CV_TAG=.*/CV_TAG=$1/" .env
  else
    echo "CV_TAG=$1" >> .env
  fi
}

# Only the app's images: Postgres changes only on purpose (docs/DESPLIEGUE.md). The tag goes in
# the environment, which wins over .env, so .env keeps naming the running version until the
# new one is here.
if ! CV_TAG="$tag" timeout 600 docker compose pull --quiet api web; then
  echo "deploy: could not pull ${tag}; ${previous:-nothing} keeps running" >&2
  exit 1
fi

# A copy from just before Strapi migrates, the one to restore if this version must go back.
if docker compose ps --status running --services | grep -qx db; then
  ./backup.sh local
fi

set_tag "$tag"
# --wait returns once everything is healthy, and fails if not. Strapi's first start on a
# restored database migrates it, hence the room.
if ! docker compose up --detach --wait --wait-timeout 300 --remove-orphans; then
  echo "deploy: ${tag} did not come up healthy" >&2
  docker compose logs --tail 50 api web >&2 || true
  if [[ -n "$previous" && "$previous" != "$tag" ]]; then
    echo "deploy: going back to ${previous}" >&2
    set_tag "$previous"
    docker compose up --detach --wait --wait-timeout 300 --remove-orphans || true
  fi
  exit 1
fi

# Earlier versions of this app's images, now unused (the label is set in the Dockerfile).
docker image prune --all --force --filter "label=org.opencontainers.image.source=https://github.com/OssprO/cv"
docker compose ps

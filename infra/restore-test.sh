#!/usr/bin/env bash
# Proves the backups can be restored (docs/DESPLIEGUE.md §8): restores the latest one from
# Backblaze B2 into a database of its own, counts its rows, restores the uploaded files beside
# it and counts them, then drops both. The app's database and files are never touched. Run it
# every three months; healthchecks.io reminds you.
set -eEuo pipefail
cd "$(dirname "$0")"

dir="${BACKUP_DIR:-/var/backups/cv}"
scratch=prueba_restauracion
umask 077

env_value() { sed -n "s/^$1=//p" .env | tail -n 1; }
remote="$(env_value RESTIC_REMOTE_REPOSITORY)"
ping_url="$(env_value HEALTHCHECKS_PING_URL)"
: "${remote:?set RESTIC_REMOTE_REPOSITORY in .env (docs/DESPLIEGUE.md §8)}"

ping() {
  [[ -n "$ping_url" ]] || return 0
  curl -fsS -m 10 --retry 3 -o /dev/null --data-raw "${2:-}" "${ping_url}/cv-restore-test${1}?create=1" ||
    echo "restore-test: could not reach healthchecks.io" >&2
}
psql() { docker compose exec -T -e PGOPTIONS="-c client_min_messages=warning" db psql -U cv -v ON_ERROR_STOP=1 "$@"; }

# As in backup.sh: only the owner of the backups' folder, deploy, runs it. Run as root it would
# leave restic's cache as root's, and the next backup would fail on it.
owner="$(stat -c %U "$dir")"
if [[ "$(id -un)" != "$owner" ]]; then
  echo "restore-test: run it as ${owner}, not as $(id -un): sudo -iu ${owner} $(pwd)/restore-test.sh" >&2
  exit 1
fi
stray="$(find "$dir" ! -user "$owner" 2> /dev/null || true)"
if [[ -n "$stray" ]]; then
  echo "restore-test: files in ${dir} that are not ${owner}'s, such as $(head -n 1 <<< "$stray")." >&2
  echo "  Give them back, as root: chown -R ${owner}:$(stat -c %G "$dir") ${dir}" >&2
  exit 1
fi
started=$SECONDS

staging="${dir}/.restore-test.dump.part"
files="${dir}/.restore-test-files"
cleanup() {
  rm -f "$staging"
  rm -rf "$files"
  psql -d cv -qc "DROP DATABASE IF EXISTS ${scratch}" > /dev/null || true
}
trap cleanup EXIT
step=start
trap 'ping /fail "failed at: $step"' ERR

step="downloading the latest backup from B2"
# Each run saves two snapshots, the database and the files: --path picks the database's.
restic() { docker compose --progress quiet run --rm -T --user "$(id -u):$(id -g)" restic -r "$remote" "$@"; }
snapshot="$(restic snapshots --host cv --path /cv.dump --latest 1 --compact | grep -E '^[0-9a-f]{8} ' | tail -n 1 | awk '{ print $1 " del " $2 " " $3 }')"
restic dump "${snapshot%% *}" /cv.dump > "$staging"
step="restoring it"
psql -d cv -qc "DROP DATABASE IF EXISTS ${scratch}" -c "CREATE DATABASE ${scratch}"
docker compose exec -T db pg_restore -U cv -d "$scratch" --no-owner --exit-on-error < "$staging"
step="counting its rows"
# Each entry exists once per language and per state (draft and published).
counts="$(psql -d "$scratch" -tAc "SELECT 'trabajos ' || (SELECT count(*) FROM jobs) || ', freelances ' || (SELECT count(*) FROM freelances) || ', tecnologías ' || (SELECT count(*) FROM technologies) || ', archivos ' || (SELECT count(*) FROM files)")"
# A backup with no CV in it is no backup.
[[ "$(psql -d "$scratch" -tAc "SELECT count(*) FROM profiles WHERE published_at IS NOT NULL")" -gt 0 ]]

step="restoring the uploaded files"
rm -rf "$files"
restic restore --host cv --path /uploads latest --target /backups/.restore-test-files --quiet
step="checking the uploaded files"
# Strapi keeps each upload as files under uploads/: one for every row in `files`, at least.
restored="$(find "${files}/uploads" -type f 2> /dev/null | wc -l)"
expected="$(psql -d "$scratch" -tAc "SELECT count(*) FROM files")"
((restored >= expected))

counts="snapshot ${snapshot} UTC, ${counts}, ${restored} en uploads, $((SECONDS - started)) s"
echo "$(date -Is) restore-test: OK (${counts})"
ping "" "$counts"

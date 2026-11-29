#!/usr/bin/env bash
set -euo pipefail

compose_file="${COMPOSE_FILE:-docker-compose.yml}"
backup_dir="${BACKUP_DIR:-./backups}"
retention_days="${RETENTION_DAYS:-14}"
timestamp="$(date -u +%Y%m%d-%H%M)"
dump_file="$backup_dir/agendapay-$timestamp.dump"

if [[ ! -f "$compose_file" ]]; then
  echo "Arquivo de composição não encontrado: $compose_file" >&2
  exit 2
fi

mkdir -p "$backup_dir"

echo "Gerando dump lógico do PostgreSQL"
docker compose -f "$compose_file" exec -T postgres \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc > "$dump_file"

sha256sum "$dump_file" > "$dump_file.sha256"

printf '{"arquivo":"%s","geradoEm":"%s","sha256":"%s"}\n' \
  "$(basename "$dump_file")" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  "$(cut -d' ' -f1 "$dump_file.sha256")" > "$backup_dir/estado.json"

echo "Removendo dumps com mais de $retention_days dias"
find "$backup_dir" -maxdepth 1 -name 'agendapay-*.dump' -mtime "+$retention_days" -delete
find "$backup_dir" -maxdepth 1 -name 'agendapay-*.dump.sha256' -mtime "+$retention_days" -delete

echo "Backup concluído: $dump_file"

#!/usr/bin/env bash
set -euo pipefail

environment="${1:-}"
case "$environment" in
  test|production) ;;
  *) echo "Ambiente inválido: $environment" >&2; exit 2 ;;
esac

compose_file="${COMPOSE_FILE:-docker-compose.yml}"
if [[ ! -f "$compose_file" ]]; then
  echo "Arquivo de composição não encontrado: $compose_file" >&2
  exit 2
fi

state_dir="${STATE_DIR:-$HOME/agendapay-state}"
pending_file="$state_dir/pending-image"
deploying_file="$state_dir/deploying-image"
current_file="$state_dir/current-image"
previous_file="$state_dir/previous-image"

if [[ -n "${ROLLBACK_IMAGE:-}" ]]; then
  target_image="$ROLLBACK_IMAGE"
  target_origin="informada em ROLLBACK_IMAGE"
elif [[ -f "$pending_file" || -f "$deploying_file" ]]; then
  # A nova versão ainda não foi promovida: a última promovida continua válida.
  if [[ ! -f "$current_file" ]]; then
    echo "Nenhuma versão promovida disponível para rollback" >&2
    exit 2
  fi
  target_image="$(cat "$current_file")"
  if [[ -f "$pending_file" ]]; then
    target_origin="current-image, pois a nova versão aguardava a promoção"
  else
    target_origin="current-image, pois a implantação ainda estava em andamento"
  fi
elif [[ -f "$previous_file" ]]; then
  # A versão problemática já foi promovida: a anterior é a válida.
  target_image="$(cat "$previous_file")"
  target_origin="previous-image, pois a versão problemática já havia sido promovida"
else
  echo "Nenhuma versão anterior disponível para rollback em $state_dir" >&2
  exit 2
fi

echo "Reimplantando a versão anterior ($target_origin): $target_image"

export APP_IMAGE="$target_image"
export APP_ENVIRONMENT="$environment"

docker compose -f "$compose_file" pull api
docker compose -f "$compose_file" up -d --no-deps api

for attempt in {1..30}; do
  status="$(docker compose -f "$compose_file" exec -T api wget -qO- http://localhost:8080/health/ready 2>/dev/null || true)"
  if [[ "$status" == *'"status":"ready"'* ]]; then
    rm -f "$pending_file" "$deploying_file"
    printf '%s\n' "$target_image" > "$current_file"
    printf '%s\n' "$target_image" > "$previous_file"
    echo "Rollback concluído; versão restaurada registrada em current-image e previous-image"
    exit 0
  fi
  sleep 5
done

echo "Rollback implantado, mas a verificação de saúde não foi confirmada" >&2
exit 1

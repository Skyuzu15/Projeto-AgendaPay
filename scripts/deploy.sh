#!/usr/bin/env bash
set -euo pipefail

environment="${1:-}"
if [[ -z "${IMAGE:-}" || -z "${IMAGE_DIGEST:-}" ]]; then
  echo "IMAGE e IMAGE_DIGEST são obrigatórios" >&2
  exit 2
fi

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
mkdir -p "$state_dir"

image_ref="$IMAGE"
if [[ "${IMAGE_DIGEST:-}" == sha256:* ]]; then
  image_ref="$IMAGE@$IMAGE_DIGEST"
fi

# O marcador é gravado antes de qualquer passo que possa falhar, para que o
# rollback automático reconheça que a versão válida ainda é a atual.
printf '%s\n' "$image_ref" > "$state_dir/deploying-image"
echo "Implantação em andamento registrada em $state_dir/deploying-image"

echo "Baixando imagem por digest: $image_ref"
docker pull "$image_ref"

export APP_IMAGE="$image_ref"
export APP_ENVIRONMENT="$environment"

docker compose -f "$compose_file" pull api
docker compose -f "$compose_file" up -d --no-deps api
docker compose -f "$compose_file" ps api

echo "Aguardando a verificação de saúde da aplicação"
for attempt in {1..30}; do
  status="$(docker compose -f "$compose_file" exec -T api wget -qO- http://localhost:8080/health/ready 2>/dev/null || true)"
  if [[ "$status" == *'"status":"ready"'* ]]; then
    printf '%s\n' "$image_ref" > "$state_dir/pending-image"
    rm -f "$state_dir/deploying-image"
    echo "Aplicação pronta; versão registrada como pendente em $state_dir/pending-image"
    echo "A versão só é promovida após o teste de fumaça externo"
    exit 0
  fi
  sleep 5
done

echo "A verificação de saúde não concluiu com sucesso" >&2
echo "A implantação permanece marcada em $state_dir/deploying-image para orientar o rollback" >&2
exit 1

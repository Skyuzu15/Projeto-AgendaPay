#!/usr/bin/env bash
set -euo pipefail

environment="${1:-}"
case "$environment" in
  test|production) ;;
  *) echo "Ambiente inválido: $environment" >&2; exit 2 ;;
esac

state_dir="${STATE_DIR:-$HOME/agendapay-state}"
pending_file="$state_dir/pending-image"
current_file="$state_dir/current-image"
previous_file="$state_dir/previous-image"

if [[ ! -f "$pending_file" ]]; then
  echo "Nenhuma versão pendente registrada em $pending_file" >&2
  exit 2
fi

if [[ -f "$current_file" ]]; then
  cp "$current_file" "$previous_file"
fi

mv "$pending_file" "$current_file"
echo "Versão promovida: $(cat "$current_file")"

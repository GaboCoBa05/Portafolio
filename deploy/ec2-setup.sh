#!/usr/bin/env bash
#
# Prepara una instancia EC2 (Amazon Linux 2023 o Ubuntu) para correr
# el Portafolio de Evidencias con Docker Compose.
#
# Uso:
#   bash deploy/ec2-setup.sh
#
# Es idempotente: se puede volver a ejecutar sin efectos secundarios.

set -euo pipefail

log() { printf '\n==> %s\n' "$*"; }

ARCH="$(uname -m)"
case "$ARCH" in
  x86_64 | amd64)  COMPOSE_ARCH="x86_64" ;;
  aarch64 | arm64) COMPOSE_ARCH="aarch64" ;;
  *) echo "Arquitectura no soportada: $ARCH" >&2; exit 1 ;;
esac

if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  log "Docker y Compose ya estan instalados"
else
  log "Instalando Docker"

  if command -v dnf >/dev/null 2>&1; then
    # Amazon Linux 2023 / Fedora
    sudo dnf install -y docker git
    sudo systemctl enable --now docker

  elif command -v apt-get >/dev/null 2>&1; then
    # Ubuntu / Debian
    sudo apt-get update
    sudo apt-get install -y ca-certificates curl gnupg git
    sudo install -m 0755 -d /etc/apt/keyrings

    if [ ! -f /etc/apt/keyrings/docker.asc ]; then
      curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
        | sudo gpg --dearmor -o /etc/apt/keyrings/docker.asc
      sudo chmod a+r /etc/apt/keyrings/docker.asc
    fi

    . /etc/os-release
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/${ID} ${VERSION_CODENAME} stable" \
      | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null

    sudo apt-get update
    sudo apt-get install -y \
      docker-ce docker-ce-cli containerd.io \
      docker-buildx-plugin docker-compose-plugin
    sudo systemctl enable --now docker

  else
    echo "No se reconocio el gestor de paquetes (dnf/apt-get)." >&2
    exit 1
  fi

  # El plugin `docker compose` no viene en el paquete docker de Amazon Linux.
  if ! docker compose version >/dev/null 2>&1; then
    log "Instalando el plugin docker compose"
    sudo mkdir -p /usr/libexec/docker/cli-plugins
    sudo curl -fsSL \
      "https://github.com/docker/compose/releases/latest/download/docker-compose-linux-${COMPOSE_ARCH}" \
      -o /usr/libexec/docker/cli-plugins/docker-compose
    sudo chmod +x /usr/libexec/docker/cli-plugins/docker-compose
  fi

  sudo usermod -aG docker "$(id -un)"
  log "Usuario $(id -un) agregado al grupo docker"
  log "IMPORTANTE: cierra la sesion SSH y vuelve a entrar para aplicar el grupo"
fi

log "Versiones instaladas"
docker --version
docker compose version

log "Siguiente paso: docker compose up -d --build"

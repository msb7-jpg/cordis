#!/usr/bin/env bash
set -euo pipefail

# Garante encerramento de todos os processos filhos e liberação de portas do ambiente dev.
# Por padrão usa 4041 para não colidir com o Cordis instalado no Windows (4040).

DAEMON_PORT="${PORT:-4041}"
UI_PORT="${UI_PORT:-3000}"
BROADCAST_PORT="${BROADCAST_PORT:-5174}"
PORTS=("${DAEMON_PORT}" "${UI_PORT}" "${BROADCAST_PORT}")

export PORT="${DAEMON_PORT}"
export UI_PORT="${UI_PORT}"
export VITE_DAEMON_PORT="${DAEMON_PORT}"
export VITE_DAEMON_URL="http://localhost:${DAEMON_PORT}"

kill_windows_sidecar_if_needed() {
  if [ "${DAEMON_PORT}" != "4040" ]; then
    return
  fi

  if command -v taskkill.exe >/dev/null 2>&1; then
    local output
    if ! output=$(taskkill.exe /F /IM "cordis-daemon.exe" 2>&1); then
      if ! echo "${output}" | grep -qiE "not found|não foi encontrado|não localizado"; then
        echo "[cordis:dev] Aviso: falha ao encerrar cordis-daemon.exe no Windows: ${output}" >&2
      fi
    fi
  elif command -v powershell.exe >/dev/null 2>&1; then
    local output
    if ! output=$(powershell.exe -NoProfile -Command "Stop-Process -Name 'cordis-daemon' -Force -ErrorAction Stop" 2>&1); then
      if ! echo "${output}" | grep -qiE "Cannot find a process|Não é possível localizar"; then
        echo "[cordis:dev] Aviso: falha ao encerrar cordis-daemon no Windows: ${output}" >&2
      fi
    fi
  fi
}

is_port_busy_linux() {
  local port="$1"
  if command -v ss >/dev/null 2>&1; then
    ss -tlnH "sport = :${port}" 2>/dev/null | grep -q .
    return $?
  fi
  if command -v lsof >/dev/null 2>&1; then
    lsof -ti:"${port}" >/dev/null 2>&1
    return $?
  fi
  return 1
}

report_windows_port_owner() {
  local port="$1"
  if command -v powershell.exe >/dev/null 2>&1; then
    powershell.exe -NoProfile -Command "Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object LocalAddress,OwningProcess,@{N='ProcessName';E={(Get-Process -Id \$_.OwningProcess -ErrorAction SilentlyContinue).ProcessName}} | Format-Table -AutoSize" 2>/dev/null || true
  fi
}

is_port_busy_windows() {
  local port="$1"
  if ! command -v powershell.exe >/dev/null 2>&1; then
    return 1
  fi
  local found
  found=$(powershell.exe -NoProfile -Command "if (Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue) { 'BUSY' }" 2>/dev/null | tr -d '\r')
  [ "${found}" = "BUSY" ]
}

kill_port_processes() {
  for port in "${PORTS[@]}"; do
    if command -v fuser >/dev/null 2>&1; then
      fuser -k -9 "${port}/tcp" >/dev/null 2>&1 || true
    fi
    if command -v lsof >/dev/null 2>&1; then
      lsof -ti:"${port}" 2>/dev/null | xargs -r kill -9 2>/dev/null || true
    fi
  done

  if command -v ss >/dev/null 2>&1; then
    ss -lptn "( sport = :${DAEMON_PORT} or sport = :${UI_PORT} or sport = :${BROADCAST_PORT} )" 2>/dev/null | \
      grep -oP 'pid=\K\d+' | xargs -r kill -9 2>/dev/null || true
  fi

  pkill -9 -f "bun.*src/index.ts" >/dev/null 2>&1 || true
  pkill -9 -f "bun.*@cordis" >/dev/null 2>&1 || true
  pkill -9 -f "vite" >/dev/null 2>&1 || true

  kill_windows_sidecar_if_needed
}

verify_ports_free() {
  local port
  for port in "${PORTS[@]}"; do
    local retries=10
    while [ "${retries}" -gt 0 ]; do
      if ! is_port_busy_linux "${port}"; then
        break
      fi
      sleep 0.2
      retries=$((retries - 1))
    done

    if is_port_busy_linux "${port}"; then
      echo "[cordis:dev] ERRO: porta ${port} continua ocupada no WSL após cleanup:" >&2
      ss -tlnp "sport = :${port}" 2>/dev/null || lsof -i:"${port}" 2>/dev/null || true
      exit 1
    fi

    if is_port_busy_windows "${port}"; then
      echo "[cordis:dev] ERRO: porta ${port} está ocupada no host Windows:" >&2
      report_windows_port_owner "${port}" >&2
      echo "[cordis:dev] Feche o processo acima ou defina PORT=<outra_porta> para iniciar o dev." >&2
      exit 1
    fi
  done
}

CLEANED=0
cleanup() {
  if [ "${CLEANED}" -eq 1 ]; then
    return
  fi
  CLEANED=1
  trap '' INT TERM HUP EXIT

  echo ""
  echo "[cordis:dev] Encerrando processos e liberando portas..."

  if [ -n "${PIDS:-}" ]; then
    kill -TERM ${PIDS} 2>/dev/null || true
    sleep 0.2
    kill -KILL ${PIDS} 2>/dev/null || true
  fi

  # Envia sinal de encerramento para o grupo de processos
  kill -- -$$ 2>/dev/null || true

  kill_port_processes
  echo "[cordis:dev] Portas ${DAEMON_PORT}, ${UI_PORT} e ${BROADCAST_PORT} liberadas."
  exit 0
}

trap cleanup INT TERM HUP EXIT

echo "[cordis:dev] Limpando portas e processos antigos (${DAEMON_PORT}, ${UI_PORT}, ${BROADCAST_PORT})..."
kill_port_processes
sleep 0.3
verify_ports_free

echo "[cordis:dev] Iniciando Daemon (:${DAEMON_PORT}), UI (:${UI_PORT}) e Broadcast (:${BROADCAST_PORT})..."

bun run --filter @cordis/daemon dev &
PID_DAEMON=$!

bun run --filter @cordis/ui dev &
PID_UI=$!

bun run --filter @cordis/broadcast dev &
PID_BROADCAST=$!

PIDS="${PID_DAEMON} ${PID_UI} ${PID_BROADCAST}"

# Aguarda qualquer um dos processos filhos terminar ou sinal de interrupção
wait -n ${PIDS} || true
cleanup

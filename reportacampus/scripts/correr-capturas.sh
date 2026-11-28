#!/usr/bin/env bash
# Levanta Vite en 127.0.0.1:5199, toma las capturas y apaga el servidor al terminar.
# Uso: bash scripts/correr-capturas.sh [local|supabase]
#  local    -> vacío las llaves para usar el respaldo local (flujo completo sin cuenta confirmada)
#  supabase -> usa el .env real (solo prueba que el login habla con Supabase)
#  real     -> usa el .env real + TEST_EMAIL/TEST_PASS del entorno: flujo completo autenticado (13-20)
set -u
cd "$(dirname "$0")/.."
MODO="${1:-local}"

if [ "$MODO" = "local" ]; then
  VITE_SUPABASE_URL= VITE_SUPABASE_KEY= npm run dev -- --host 127.0.0.1 --port 5199 --strictPort > ../vite-capturas.log 2>&1 &
else
  npm run dev -- --host 127.0.0.1 --port 5199 --strictPort > ../vite-capturas.log 2>&1 &
fi
PID_NPM=$!

apagar() {
  pkill -TERM -P "$PID_NPM" 2>/dev/null
  pkill -TERM -f 'vite --host 127.0.0.1 --port 5199' 2>/dev/null
  kill "$PID_NPM" 2>/dev/null
  sleep 1
  pkill -KILL -f 'vite --host 127.0.0.1 --port 5199' 2>/dev/null
}
trap apagar EXIT

for _ in $(seq 1 60); do
  curl -s -o /dev/null http://127.0.0.1:5199/ && break
  sleep 0.5
done

node scripts/capturas.mjs http://127.0.0.1:5199/ capturas "$MODO"

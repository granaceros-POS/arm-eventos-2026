#!/bin/bash
# Arranca la web app ARM Eventos
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

cd "$(dirname "$0")/web"

if ! command -v npm >/dev/null 2>&1; then
  echo "❌ Node.js no está instalado."
  echo "   Instálalo con: brew install node"
  echo "   O descarga desde: https://nodejs.org"
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "📦 Instalando dependencias (solo la primera vez)..."
  npm install
fi

# Limpiar caché si quedó apuntando a archivos viejos
if [ -d .next ] && [ ! -f src/hooks/useAppData.ts ] && grep -rq "useAppData.ts" .next 2>/dev/null; then
  echo "🧹 Limpiando caché de compilación..."
  rm -rf .next
fi

echo ""
echo "✅ Abre en tu navegador: http://127.0.0.1:3000"
echo "   PIN edición: 2026"
echo ""

npm run dev -- --port 3000

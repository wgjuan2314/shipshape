#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INSTALL_DIR="$HOME/.shipshape"
BIN_DIR="$INSTALL_DIR/bin"
LAUNCHER="$BIN_DIR/shipshape"

echo ""
echo "Shipshape install"
echo "-----------------"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required. Please install Node.js 20 or newer."
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Node.js 20 or newer is required. Current version: $(node -v)"
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is required."
  exit 1
fi

cd "$SCRIPT_DIR"
npm install

mkdir -p "$BIN_DIR"
cat > "$LAUNCHER" <<EOF
#!/bin/bash
node "$SCRIPT_DIR/bin/shipshape.js" "\$@"
EOF
chmod +x "$LAUNCHER"

echo ""
echo "Shipshape is installed."
echo "Launcher: $LAUNCHER"
echo ""
if [[ ":$PATH:" != *":$BIN_DIR:"* ]]; then
  echo "Add Shipshape to your PATH:"
  echo ""
  echo "  export PATH=\"\$HOME/.shipshape/bin:\$PATH\""
  echo ""
fi
echo "Try it in any project:"
echo ""
echo "  $LAUNCHER"
echo ""

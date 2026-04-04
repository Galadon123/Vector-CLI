#!/usr/bin/env bash
# VECTOR-CLI installer
# Usage: curl -fsSL https://raw.githubusercontent.com/Galadon123/openclaude/main/install.sh | bash

set -e

REPO="Galadon123/openclaude"
BOLD='\033[1m'
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

echo ""
echo -e "${BOLD}Installing vector-cli...${NC}"
echo ""

# ── npm install (preferred, works everywhere Node is installed) ───────
if command -v npm &>/dev/null; then
  npm install -g vector-cli
  echo ""
  echo -e "${GREEN}Installed via npm.${NC}"
  echo ""
  echo "Run the setup wizard:"
  echo -e "  ${BOLD}vector-cli${NC}"
  echo ""
  exit 0
fi

# ── Pre-built binary fallback ─────────────────────────────────────────
OS=$(uname -s)
ARCH=$(uname -m)

case "$OS" in
  Linux)
    case "$ARCH" in
      x86_64)  BINARY="vector-cli-linux-x64"   ;;
      aarch64) BINARY="vector-cli-linux-arm64"  ;;
      *)
        echo -e "${RED}Unsupported architecture: $ARCH${NC}" >&2
        echo "Please install Node.js first: https://nodejs.org" >&2
        exit 1 ;;
    esac
    ;;
  Darwin)
    case "$ARCH" in
      x86_64) BINARY="vector-cli-macos-x64"   ;;
      arm64)  BINARY="vector-cli-macos-arm64"  ;;
      *)
        echo -e "${RED}Unsupported architecture: $ARCH${NC}" >&2
        exit 1 ;;
    esac
    ;;
  *)
    echo -e "${RED}Unsupported OS: $OS${NC}" >&2
    echo "Please install Node.js and run: npm install -g vector-cli" >&2
    exit 1 ;;
esac

# Fetch latest release tag
VERSION=$(curl -fsSL "https://api.github.com/repos/$REPO/releases/latest" \
  | grep '"tag_name"' | head -1 | cut -d'"' -f4)

if [ -z "$VERSION" ]; then
  echo -e "${RED}Could not fetch latest release version.${NC}" >&2
  exit 1
fi

URL="https://github.com/$REPO/releases/download/$VERSION/$BINARY"
DEST=/usr/local/bin/vector-cli

echo "Downloading $BINARY ($VERSION)..."
if curl -fsSL "$URL" -o "$DEST"; then
  chmod +x "$DEST"
else
  # Try with sudo
  echo "Retrying with sudo..."
  sudo curl -fsSL "$URL" -o "$DEST"
  sudo chmod +x "$DEST"
fi

echo ""
echo -e "${GREEN}Installed vector-cli $VERSION to $DEST${NC}"
echo ""
echo "Run the setup wizard:"
echo -e "  ${BOLD}vector-cli${NC}"
echo ""

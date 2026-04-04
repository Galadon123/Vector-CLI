#!/usr/bin/env bash
# VECTOR-CLI installer
# Usage: curl -fsSL https://raw.githubusercontent.com/Galadon123/openclaude/main/install.sh | bash

set -e

REPO="Galadon123/openclaude"
BOLD='\033[1m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
RED='\033[0;31m'
DIM='\033[2m'
NC='\033[0m'

echo ""
echo -e "${BOLD}VECTOR-CLI Installer${NC}"
echo -e "${DIM}Any model. Every tool. Zero limits.${NC}"
echo ""

# ── Detect OS and architecture ────────────────────────────────────────
OS=$(uname -s)
ARCH=$(uname -m)

case "$OS" in
  Linux)
    case "$ARCH" in
      x86_64)  BINARY="vector-cli-linux-x64"  ;;
      aarch64) BINARY="vector-cli-linux-arm64" ;;
      *) echo -e "${RED}Unsupported architecture: $ARCH${NC}" >&2; exit 1 ;;
    esac ;;
  Darwin)
    case "$ARCH" in
      x86_64) BINARY="vector-cli-macos-x64"   ;;
      arm64)  BINARY="vector-cli-macos-arm64"  ;;
      *) echo -e "${RED}Unsupported architecture: $ARCH${NC}" >&2; exit 1 ;;
    esac ;;
  MINGW*|MSYS*|CYGWIN*)
    BINARY="vector-cli-windows-x64.exe" ;;
  *)
    echo -e "${RED}Unsupported OS: $OS${NC}" >&2
    exit 1 ;;
esac

# ── Fetch latest release version ─────────────────────────────────────
echo -e "  Fetching latest release..."
VERSION=$(curl -fsSL "https://api.github.com/repos/$REPO/releases/latest" \
  | grep '"tag_name"' | head -1 | sed 's/.*"tag_name": *"\([^"]*\)".*/\1/')

if [ -z "$VERSION" ]; then
  echo -e "${RED}Could not fetch latest release.${NC}" >&2
  exit 1
fi

echo -e "  Latest version: ${CYAN}$VERSION${NC}"

# ── Download binary ───────────────────────────────────────────────────
URL="https://github.com/$REPO/releases/download/$VERSION/$BINARY"
TMP=$(mktemp)

echo -e "  Downloading $BINARY..."
if ! curl -fsSL "$URL" -o "$TMP"; then
  echo -e "${RED}Download failed.${NC}" >&2
  exit 1
fi
chmod +x "$TMP"

# ── Install to PATH ───────────────────────────────────────────────────
INSTALL_DIR=""
if [ -w "/usr/local/bin" ]; then
  INSTALL_DIR="/usr/local/bin"
elif [ -w "$HOME/.local/bin" ]; then
  INSTALL_DIR="$HOME/.local/bin"
  mkdir -p "$INSTALL_DIR"
else
  INSTALL_DIR="/usr/local/bin"
  echo -e "  Installing to /usr/local/bin (requires sudo)..."
  sudo mv "$TMP" "$INSTALL_DIR/vector-cli"
  sudo chmod +x "$INSTALL_DIR/vector-cli"
  INSTALL_DIR=""  # already done
fi

if [ -n "$INSTALL_DIR" ]; then
  mv "$TMP" "$INSTALL_DIR/vector-cli"
fi

# ── Ensure install dir is in PATH ────────────────────────────────────
SHELL_RC=""
if [ -n "$ZSH_VERSION" ] || echo "$SHELL" | grep -q zsh; then
  SHELL_RC="$HOME/.zshrc"
else
  SHELL_RC="$HOME/.bashrc"
fi

if [ -n "$INSTALL_DIR" ] && ! echo "$PATH" | grep -q "$INSTALL_DIR"; then
  echo "" >> "$SHELL_RC"
  echo "# VECTOR-CLI" >> "$SHELL_RC"
  echo "export PATH=\"\$PATH:$INSTALL_DIR\"" >> "$SHELL_RC"
  export PATH="$PATH:$INSTALL_DIR"
fi

# ── Done ──────────────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}${BOLD}✓ vector-cli $VERSION installed${NC}"
echo ""
echo -e "  Run ${BOLD}vector-cli${NC} to get started."
echo -e "  ${DIM}First launch will guide you through provider setup.${NC}"
echo ""

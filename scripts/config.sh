#!/usr/bin/env bash
# MINIONS-CLI Config Manager
# Usage: minions-cli config

set -e

BOLD='\033[1m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
DIM='\033[2m'
NC='\033[0m'

# ── Detect shell RC file ─────────────────────────────────────────────
if [ -f "$HOME/.zshrc" ] && [ -n "$ZSH_VERSION" ]; then
  SHELL_RC="$HOME/.zshrc"
elif [ -f "$HOME/.zshrc" ] && grep -q "zsh" "${SHELL:-}" 2>/dev/null; then
  SHELL_RC="$HOME/.zshrc"
else
  SHELL_RC="$HOME/.bashrc"
fi

# ── Mask an API key for display ──────────────────────────────────────
mask_key() {
  local key="$1"
  if [ -z "$key" ]; then echo "(not set)"; return; fi
  local len=${#key}
  if [ "$len" -le 8 ]; then echo "****"; return; fi
  echo "${key:0:6}****${key: -4}"
}

# ── Remove existing VECTOR-CLI config lines from RC file ─────────────
remove_config() {
  local rc="$1"
  if [ ! -f "$rc" ]; then return; fi
  # Remove known VECTOR-CLI export lines and their comments
  sed -i \
    -e '/^# VECTOR-CLI/d' \
    -e '/^export CLAUDE_CODE_USE_OPENAI=/d' \
    -e '/^export CLAUDE_CODE_USE_GEMINI=/d' \
    -e '/^export OPENAI_BASE_URL=/d' \
    -e '/^export OPENAI_API_KEY=/d' \
    -e '/^export OPENAI_MODEL=/d' \
    -e '/^export ANTHROPIC_API_KEY=/d' \
    -e '/^export GEMINI_API_KEY=/d' \
    "$rc"
  # Remove trailing blank lines added by previous setup
  sed -i -e '/^[[:space:]]*$/{ N; /^\n[[:space:]]*$/d }' "$rc" 2>/dev/null || true
}

# ── Save config to RC file ───────────────────────────────────────────
save_openai() {
  local base_url="$1" api_key="$2" model="$3" rc="$4"
  remove_config "$rc"
  {
    echo ""
    echo "# VECTOR-CLI - OpenAI-compatible provider"
    echo "export CLAUDE_CODE_USE_OPENAI=1"
    echo "export OPENAI_BASE_URL=\"${base_url}\""
    echo "export OPENAI_API_KEY=\"${api_key}\""
    echo "export OPENAI_MODEL=\"${model}\""
  } >> "$rc"
}

save_anthropic() {
  local api_key="$1" rc="$2"
  remove_config "$rc"
  {
    echo ""
    echo "# VECTOR-CLI - Anthropic provider"
    echo "export ANTHROPIC_API_KEY=\"${api_key}\""
  } >> "$rc"
}

save_gemini() {
  local api_key="$1" rc="$2"
  remove_config "$rc"
  {
    echo ""
    echo "# VECTOR-CLI - Gemini provider"
    echo "export CLAUDE_CODE_USE_GEMINI=1"
    echo "export GEMINI_API_KEY=\"${api_key}\""
  } >> "$rc"
}

save_ollama() {
  local model="$1" rc="$2"
  remove_config "$rc"
  {
    echo ""
    echo "# VECTOR-CLI - Ollama (local inference)"
    echo "export CLAUDE_CODE_USE_OPENAI=1"
    echo "export OPENAI_BASE_URL=\"http://localhost:11434/v1\""
    echo "export OPENAI_API_KEY=\"ollama\""
    echo "export OPENAI_MODEL=\"${model}\""
  } >> "$rc"
}

# ── Detect current provider from env ────────────────────────────────
detect_provider() {
  if [ -n "$ANTHROPIC_API_KEY" ]; then echo "anthropic"
  elif [ "$CLAUDE_CODE_USE_GEMINI" = "1" ] && [ -n "$GEMINI_API_KEY" ]; then echo "gemini"
  elif [ "$CLAUDE_CODE_USE_OPENAI" = "1" ]; then
    local url="${OPENAI_BASE_URL:-}"
    if echo "$url" | grep -qi "openrouter"; then echo "openrouter"
    elif echo "$url" | grep -qi "localhost:11434"; then echo "ollama"
    elif echo "$url" | grep -qi "deepseek"; then echo "deepseek"
    elif echo "$url" | grep -qi "groq"; then echo "groq"
    else echo "openai"
    fi
  else echo "none"
  fi
}

# ── Show current config ──────────────────────────────────────────────
show_config() {
  local provider
  provider=$(detect_provider)

  echo ""
  echo -e "${BOLD}Current configuration${NC}  ${DIM}($SHELL_RC)${NC}"
  echo ""

  case "$provider" in
    anthropic)
      echo -e "  Provider  ${CYAN}Anthropic${NC}"
      echo -e "  API Key   ${DIM}$(mask_key "$ANTHROPIC_API_KEY")${NC}"
      ;;
    gemini)
      echo -e "  Provider  ${CYAN}Google Gemini${NC}"
      echo -e "  API Key   ${DIM}$(mask_key "$GEMINI_API_KEY")${NC}"
      ;;
    openrouter|openai|deepseek|groq)
      local label
      case "$provider" in
        openrouter) label="OpenRouter" ;;
        deepseek)   label="DeepSeek"   ;;
        groq)       label="Groq"       ;;
        *)          label="OpenAI"     ;;
      esac
      echo -e "  Provider  ${CYAN}${label}${NC}"
      echo -e "  Base URL  ${DIM}${OPENAI_BASE_URL:-https://api.openai.com/v1}${NC}"
      echo -e "  Model     ${CYAN}${OPENAI_MODEL:-(not set)}${NC}"
      echo -e "  API Key   ${DIM}$(mask_key "$OPENAI_API_KEY")${NC}"
      ;;
    ollama)
      echo -e "  Provider  ${CYAN}Ollama (local)${NC}"
      echo -e "  Model     ${CYAN}${OPENAI_MODEL:-(not set)}${NC}"
      ;;
    none)
      echo -e "  ${DIM}No provider configured${NC}"
      ;;
  esac
  echo ""
}

# ── Prompt to change model (OpenAI-compatible only) ──────────────────
change_model() {
  local current="${OPENAI_MODEL:-}"
  echo ""
  read -rp "  New model (current: ${current:-(not set)}): " new_model
  new_model="${new_model:-$current}"
  if [ -z "$new_model" ]; then
    echo "  No change." ; return
  fi
  save_openai \
    "${OPENAI_BASE_URL:-https://api.openai.com/v1}" \
    "${OPENAI_API_KEY:-}" \
    "$new_model" \
    "$SHELL_RC"
  echo -e "\n  ${GREEN}Model updated to: $new_model${NC}"
  echo -e "  Run: ${BOLD}source $SHELL_RC${NC}"
}

# ── Prompt to change API key ─────────────────────────────────────────
change_key() {
  local provider
  provider=$(detect_provider)
  echo ""
  read -rp "  New API key: " new_key
  if [ -z "$new_key" ]; then echo "  No change." ; return; fi

  case "$provider" in
    anthropic)
      save_anthropic "$new_key" "$SHELL_RC" ;;
    gemini)
      save_gemini "$new_key" "$SHELL_RC" ;;
    openrouter|openai|deepseek|groq)
      save_openai \
        "${OPENAI_BASE_URL:-https://api.openai.com/v1}" \
        "$new_key" \
        "${OPENAI_MODEL:-gpt-4o}" \
        "$SHELL_RC" ;;
    ollama)
      echo "  Ollama doesn't use an API key." ; return ;;
    *)
      echo "  No provider detected — run: minions-cli config, then choose option 4." ; return ;;
  esac
  echo -e "\n  ${GREEN}API key updated.${NC}"
  echo -e "  Run: ${BOLD}source $SHELL_RC${NC}"
}

# ── Full re-setup (delegate to setup.sh) ─────────────────────────────
full_setup() {
  local setup_dir
  setup_dir="$(dirname "$0")"
  remove_config "$SHELL_RC"
  bash "$setup_dir/setup.sh"
}

# ── Main menu ────────────────────────────────────────────────────────
show_config

echo -e "${BOLD}What would you like to change?${NC}"
echo ""
echo "  1) Change model"
echo "  2) Change API key"
echo "  3) Change base URL"
echo "  4) Switch provider (full re-setup)"
echo "  5) Exit"
echo ""
read -rp "Choice (1-5): " choice

case "$choice" in
  1)
    local_provider=$(detect_provider)
    if [ "$local_provider" = "anthropic" ] || [ "$local_provider" = "gemini" ]; then
      echo ""
      echo "  Model selection is not applicable for this provider."
    else
      change_model
    fi
    ;;
  2)
    change_key
    ;;
  3)
    echo ""
    read -rp "  New base URL (current: ${OPENAI_BASE_URL:-(not set)}): " new_url
    new_url="${new_url:-${OPENAI_BASE_URL:-https://api.openai.com/v1}}"
    save_openai \
      "$new_url" \
      "${OPENAI_API_KEY:-}" \
      "${OPENAI_MODEL:-gpt-4o}" \
      "$SHELL_RC"
    echo -e "\n  ${GREEN}Base URL updated.${NC}"
    echo -e "  Run: ${BOLD}source $SHELL_RC${NC}"
    ;;
  4)
    full_setup
    ;;
  5|"")
    echo ""
    ;;
  *)
    echo "  Invalid choice." >&2
    exit 1
    ;;
esac

echo ""

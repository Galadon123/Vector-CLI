#!/usr/bin/env bash
#
# VECTOR-CLI Setup Wizard
# Interactive script to configure your first provider.

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
BOLD='\033[1m'
NC='\033[0m'

echo ""
echo -e "${BOLD}${GREEN}VECTOR-CLI Setup${NC}"
echo ""

# Detect shell
if [ -n "$ZSH_VERSION" ]; then
    SHELL_RC="$HOME/.zshrc"
elif [ -n "$BASH_VERSION" ]; then
    SHELL_RC="$HOME/.bashrc"
else
    SHELL_RC="$HOME/.bashrc"
fi

# Check if already configured
if [ -n "$CLAUDE_CODE_USE_OPENAI" ] && [ -n "$OPENAI_API_KEY" ]; then
    echo -e "  ${GREEN}[OK]${NC} OpenAI-compatible provider already configured."
    echo "  Base URL: ${OPENAI_BASE_URL:-https://api.openai.com/v1}"
    echo "  Model:    ${OPENAI_MODEL:-not set}"
    echo ""
    exit 0
fi

if [ -n "$ANTHROPIC_API_KEY" ]; then
    echo -e "  ${GREEN}[OK]${NC} Anthropic provider already configured."
    echo ""
    exit 0
fi

if [ -n "$CLAUDE_CODE_USE_GEMINI" ] && [ -n "$GEMINI_API_KEY" ]; then
    echo -e "  ${GREEN}[OK]${NC} Gemini provider already configured."
    echo ""
    exit 0
fi

echo "No API provider is configured yet."
echo ""
echo "Select a provider to get started:"
echo ""
echo "  1) OpenAI-compatible (OpenRouter, DeepSeek, Groq, etc.)"
echo "  2) Anthropic (Claude)"
echo "  3) Google Gemini"
echo "  4) Ollama (local, no API key needed)"
echo "  5) Skip setup (configure env vars manually)"
echo ""
read -rp "Enter your choice (1-5): " choice

case $choice in
    1)
        echo ""
        echo "OpenAI-compatible API Setup"
        echo ""
        read -rp "Base URL (default: https://api.openrouter.ai/api/v1): " base_url
        base_url="${base_url:-https://api.openrouter.ai/api/v1}"

        read -rp "API Key: " api_key
        if [ -z "$api_key" ]; then
            echo -e "\n${RED}Error: API key cannot be empty.${NC}" >&2
            exit 1
        fi

        read -rp "Model (default: gpt-4o): " model
        model="${model:-gpt-4o}"

        echo "" >> "$SHELL_RC"
        echo "# VECTOR-CLI - OpenAI-compatible provider" >> "$SHELL_RC"
        echo "export CLAUDE_CODE_USE_OPENAI=1" >> "$SHELL_RC"
        echo "export OPENAI_BASE_URL=\"${base_url}\"" >> "$SHELL_RC"
        echo "export OPENAI_API_KEY=\"${api_key}\"" >> "$SHELL_RC"
        echo "export OPENAI_MODEL=\"${model}\"" >> "$SHELL_RC"

        echo -e "\n${GREEN}[OK] Configuration saved to $SHELL_RC${NC}"
        ;;
    2)
        echo ""
        echo "Anthropic API Setup"
        echo ""
        read -rp "API Key: " api_key
        if [ -z "$api_key" ]; then
            echo -e "\n${RED}Error: API key cannot be empty.${NC}" >&2
            exit 1
        fi

        echo "" >> "$SHELL_RC"
        echo "# VECTOR-CLI - Anthropic provider" >> "$SHELL_RC"
        echo "export ANTHROPIC_API_KEY=\"${api_key}\"" >> "$SHELL_RC"

        echo -e "\n${GREEN}[OK] Configuration saved to $SHELL_RC${NC}"
        ;;
    3)
        echo ""
        echo "Gemini API Setup"
        echo ""
        read -rp "API Key: " api_key
        if [ -z "$api_key" ]; then
            echo -e "\n${RED}Error: API key cannot be empty.${NC}" >&2
            exit 1
        fi

        echo "" >> "$SHELL_RC"
        echo "# VECTOR-CLI - Gemini provider" >> "$SHELL_RC"
        echo "export CLAUDE_CODE_USE_GEMINI=1" >> "$SHELL_RC"
        echo "export GEMINI_API_KEY=\"${api_key}\"" >> "$SHELL_RC"

        echo -e "\n${GREEN}[OK] Configuration saved to $SHELL_RC${NC}"
        ;;
    4)
        echo ""
        echo "Ollama (Local) Setup"
        echo ""
        read -rp "Model (default: qwen2.5-coder:7b): " model
        model="${model:-qwen2.5-coder:7b}"

        echo "" >> "$SHELL_RC"
        echo "# VECTOR-CLI - Ollama (local inference)" >> "$SHELL_RC"
        echo "export CLAUDE_CODE_USE_OPENAI=1" >> "$SHELL_RC"
        echo "export OPENAI_BASE_URL=\"http://localhost:11434/v1\"" >> "$SHELL_RC"
        echo "export OPENAI_API_KEY=\"ollama\"" >> "$SHELL_RC"
        echo "export OPENAI_MODEL=\"${model}\"" >> "$SHELL_RC"

        echo -e "\n${GREEN}[OK] Configuration saved to $SHELL_RC${NC}"
        ;;
    5)
        echo ""
        echo "No problem. See README.md for manual configuration."
        echo ""
        exit 0
        ;;
    *)
        echo -e "\n${RED}Invalid choice.${NC}" >&2
        exit 1
        ;;
esac

echo ""
echo "Reload your shell or run:"
echo -e "  ${BOLD}source $SHELL_RC${NC}"
echo ""
echo "Then start MINIONS-CLI with:"
echo -e "  ${BOLD}minions-cli${NC}"
echo ""

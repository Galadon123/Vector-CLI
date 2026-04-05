/**
 * VECTOR-CLI inline setup wizard.
 * Runs interactively when no provider is configured.
 * Sets process.env immediately so the CLI can continue without restarting.
 */

import * as readline from 'readline'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'

const BOLD  = '\x1b[1m'
const DIM   = '\x1b[2m'
const GREEN = '\x1b[32m'
const CYAN  = '\x1b[36m'
const RESET = '\x1b[0m'

function detectShellRc(): string {
  const shell = process.env.SHELL ?? ''
  const zshrc  = join(homedir(), '.zshrc')
  const bashrc = join(homedir(), '.bashrc')
  if (shell.includes('zsh') && existsSync(zshrc)) return zshrc
  return bashrc
}

/** Remove any previous VECTOR-CLI config lines from the RC file. */
function cleanRc(rcPath: string): string {
  if (!existsSync(rcPath)) return ''
  return readFileSync(rcPath, 'utf-8')
    .split('\n')
    .filter(line =>
      !line.startsWith('# VECTOR-CLI') &&
      !line.startsWith('export CLAUDE_CODE_USE_OPENAI=') &&
      !line.startsWith('export CLAUDE_CODE_USE_GEMINI=') &&
      !line.startsWith('export OPENAI_BASE_URL=') &&
      !line.startsWith('export OPENAI_API_KEY=') &&
      !line.startsWith('export OPENAI_MODEL=') &&
      !line.startsWith('export ANTHROPIC_API_KEY=') &&
      !line.startsWith('export GEMINI_API_KEY='),
    )
    .join('\n')
}

/** Persist env vars to the shell RC file and set them in the current process. */
function applyConfig(comment: string, vars: Record<string, string>): void {
  // Set in current process so the CLI can continue immediately
  for (const [k, v] of Object.entries(vars)) {
    process.env[k] = v
  }
  // Persist to shell RC for future sessions
  const rcPath = detectShellRc()
  const cleaned = cleanRc(rcPath).trimEnd()
  const lines = [
    '',
    `# VECTOR-CLI - ${comment}`,
    ...Object.entries(vars).map(([k, v]) => `export ${k}="${v}"`),
    '',
  ]
  writeFileSync(rcPath, cleaned + '\n' + lines.join('\n'))
}

function ask(rl: readline.Interface, question: string): Promise<string> {
  return new Promise(resolve => rl.question(question, resolve))
}

function maskKey(key: string): string {
  if (key.length <= 8) return '****'
  return key.slice(0, 6) + '****' + key.slice(-4)
}

// ── Provider setup flows ────────────────────────────────────────────

async function setupOpenAI(rl: readline.Interface, label: string, defaultUrl: string): Promise<void> {
  console.log(`\n  ${BOLD}${label} setup${RESET}\n`)

  const rawUrl = await ask(rl, `  Base URL ${DIM}(${defaultUrl})${RESET}: `)
  const baseUrl = rawUrl.trim() || defaultUrl

  const rawKey = await ask(rl, '  API Key: ')
  const apiKey = rawKey.trim()
  if (!apiKey) throw new Error('API key cannot be empty.')

  const rawModel = await ask(rl, `  Model ${DIM}(gpt-4o)${RESET}: `)
  const model = rawModel.trim() || 'gpt-4o'

  applyConfig(label, {
    CLAUDE_CODE_USE_OPENAI: '1',
    OPENAI_BASE_URL: baseUrl,
    OPENAI_API_KEY: apiKey,
    OPENAI_MODEL: model,
  })

  console.log(`\n  ${GREEN}✓${RESET} Provider: ${CYAN}${label}${RESET}`)
  console.log(`  ${GREEN}✓${RESET} Model:    ${CYAN}${model}${RESET}`)
  console.log(`  ${GREEN}✓${RESET} API Key:  ${DIM}${maskKey(apiKey)}${RESET}`)
}

async function setupAnthropic(rl: readline.Interface): Promise<void> {
  console.log(`\n  ${BOLD}Anthropic setup${RESET}\n`)
  const rawKey = await ask(rl, '  API Key: ')
  const apiKey = rawKey.trim()
  if (!apiKey) throw new Error('API key cannot be empty.')
  applyConfig('Anthropic', { ANTHROPIC_API_KEY: apiKey })
  console.log(`\n  ${GREEN}✓${RESET} Provider: ${CYAN}Anthropic${RESET}`)
  console.log(`  ${GREEN}✓${RESET} API Key:  ${DIM}${maskKey(apiKey)}${RESET}`)
}

async function setupGemini(rl: readline.Interface): Promise<void> {
  console.log(`\n  ${BOLD}Google Gemini setup${RESET}\n`)
  const rawKey = await ask(rl, '  API Key: ')
  const apiKey = rawKey.trim()
  if (!apiKey) throw new Error('API key cannot be empty.')
  applyConfig('Google Gemini', { CLAUDE_CODE_USE_GEMINI: '1', GEMINI_API_KEY: apiKey })
  console.log(`\n  ${GREEN}✓${RESET} Provider: ${CYAN}Google Gemini${RESET}`)
  console.log(`  ${GREEN}✓${RESET} API Key:  ${DIM}${maskKey(apiKey)}${RESET}`)
}

async function setupOllama(rl: readline.Interface): Promise<void> {
  console.log(`\n  ${BOLD}Ollama (local) setup${RESET}\n`)
  const rawModel = await ask(rl, `  Model ${DIM}(qwen2.5-coder:7b)${RESET}: `)
  const model = rawModel.trim() || 'qwen2.5-coder:7b'
  applyConfig('Ollama', {
    CLAUDE_CODE_USE_OPENAI: '1',
    OPENAI_BASE_URL: 'http://localhost:11434/v1',
    OPENAI_API_KEY: 'ollama',
    OPENAI_MODEL: model,
  })
  console.log(`\n  ${GREEN}✓${RESET} Provider: ${CYAN}Ollama (local)${RESET}`)
  console.log(`  ${GREEN}✓${RESET} Model:    ${CYAN}${model}${RESET}`)
}

// ── Config menu (for `minions-cli config`) ──────────────────────────

export async function runConfigMenu(): Promise<void> {
  if (!process.stdin.isTTY) return

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })

  try {
    const provider = process.env.CLAUDE_CODE_USE_GEMINI === '1' ? 'Gemini'
      : process.env.CLAUDE_CODE_USE_OPENAI === '1'
        ? (process.env.OPENAI_BASE_URL?.includes('openrouter') ? 'OpenRouter'
          : process.env.OPENAI_BASE_URL?.includes('localhost') ? 'Ollama'
          : 'OpenAI-compatible')
      : process.env.ANTHROPIC_API_KEY ? 'Anthropic'
      : 'none'

    const keyRaw = process.env.OPENAI_API_KEY ?? process.env.ANTHROPIC_API_KEY ?? process.env.GEMINI_API_KEY ?? ''

    console.log(`\n  ${BOLD}Current configuration${RESET}  ${DIM}(${detectShellRc()})${RESET}\n`)
    console.log(`  Provider  ${CYAN}${provider}${RESET}`)
    if (process.env.OPENAI_BASE_URL) console.log(`  Base URL  ${DIM}${process.env.OPENAI_BASE_URL}${RESET}`)
    if (process.env.OPENAI_MODEL)    console.log(`  Model     ${CYAN}${process.env.OPENAI_MODEL}${RESET}`)
    if (keyRaw) console.log(`  API Key   ${DIM}${maskKey(keyRaw)}${RESET}`)

    console.log(`\n  ${BOLD}What would you like to change?${RESET}\n`)
    console.log('    1) Change model')
    console.log('    2) Change API key')
    console.log('    3) Change base URL')
    console.log('    4) Switch provider')
    console.log('    5) Exit\n')

    const choice = (await ask(rl, '  Choice (1-5): ')).trim()

    if (choice === '1') {
      const raw = await ask(rl, `  New model (current: ${process.env.OPENAI_MODEL ?? 'not set'}): `)
      const model = raw.trim()
      if (model) {
        applyConfig('OpenAI-compatible provider', {
          CLAUDE_CODE_USE_OPENAI: '1',
          OPENAI_BASE_URL: process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1',
          OPENAI_API_KEY: process.env.OPENAI_API_KEY ?? '',
          OPENAI_MODEL: model,
        })
        console.log(`\n  ${GREEN}✓${RESET} Model updated to ${CYAN}${model}${RESET}`)
      }
    } else if (choice === '2') {
      const raw = await ask(rl, '  New API key: ')
      const key = raw.trim()
      if (key) {
        if (process.env.ANTHROPIC_API_KEY) {
          applyConfig('Anthropic', { ANTHROPIC_API_KEY: key })
        } else if (process.env.CLAUDE_CODE_USE_GEMINI === '1') {
          applyConfig('Google Gemini', { CLAUDE_CODE_USE_GEMINI: '1', GEMINI_API_KEY: key })
        } else {
          applyConfig('OpenAI-compatible provider', {
            CLAUDE_CODE_USE_OPENAI: '1',
            OPENAI_BASE_URL: process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1',
            OPENAI_API_KEY: key,
            OPENAI_MODEL: process.env.OPENAI_MODEL ?? 'gpt-4o',
          })
        }
        console.log(`\n  ${GREEN}✓${RESET} API key updated`)
      }
    } else if (choice === '3') {
      const raw = await ask(rl, `  New base URL (current: ${process.env.OPENAI_BASE_URL ?? 'not set'}): `)
      const url = raw.trim()
      if (url) {
        applyConfig('OpenAI-compatible provider', {
          CLAUDE_CODE_USE_OPENAI: '1',
          OPENAI_BASE_URL: url,
          OPENAI_API_KEY: process.env.OPENAI_API_KEY ?? '',
          OPENAI_MODEL: process.env.OPENAI_MODEL ?? 'gpt-4o',
        })
        console.log(`\n  ${GREEN}✓${RESET} Base URL updated to ${CYAN}${url}${RESET}`)
      }
    } else if (choice === '4') {
      await runSetupWizard(rl)
    }

    console.log('')
  } finally {
    rl.close()
  }
}

// ── First-run setup wizard ──────────────────────────────────────────

export async function runSetupWizard(existingRl?: readline.Interface): Promise<boolean> {
  if (!process.stdin.isTTY) return false

  const rl = existingRl ?? readline.createInterface({ input: process.stdin, output: process.stdout })
  const owned = !existingRl

  try {
    console.log(`\n  ${BOLD}Welcome to VECTOR-CLI${RESET}`)
    console.log(`  ${DIM}Any model. Every tool. Zero limits.${RESET}\n`)
    console.log('  Select a provider to get started:\n')
    console.log('    1) OpenRouter   (200+ models, free tier available)')
    console.log('    2) Anthropic    (Claude models)')
    console.log('    3) Google Gemini')
    console.log('    4) Ollama       (local, no API key needed)')
    console.log('    5) OpenAI')
    console.log('    6) Other OpenAI-compatible API\n')

    const choice = (await ask(rl, '  Choice (1-6): ')).trim()

    switch (choice) {
      case '1':
        await setupOpenAI(rl, 'OpenRouter', 'https://openrouter.ai/api/v1')
        break
      case '2':
        await setupAnthropic(rl)
        break
      case '3':
        await setupGemini(rl)
        break
      case '4':
        await setupOllama(rl)
        break
      case '5':
        await setupOpenAI(rl, 'OpenAI', 'https://api.openai.com/v1')
        break
      case '6':
        await setupOpenAI(rl, 'OpenAI-compatible provider', 'https://api.openai.com/v1')
        break
      default:
        console.log('\n  No provider selected. Exiting.')
        process.exit(0)
    }

    console.log(`\n  ${GREEN}${BOLD}Setup complete!${RESET} Starting VECTOR-CLI...\n`)
    return true
  } catch (err: any) {
    console.error(`\n  Setup failed: ${err.message}`)
    return false
  } finally {
    if (owned) rl.close()
  }
}

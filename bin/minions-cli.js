#!/usr/bin/env node

import { existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const projectDir = join(__dirname, '..')
const distPath = join(projectDir, 'dist', 'cli.mjs')
const scriptsDir = join(projectDir, 'scripts')

// ── Check if the built CLI exists ───────────────────────────────────
if (!existsSync(distPath)) {
  console.error(`
  minions-cli: dist/cli.mjs not found.

  Build first:
    bun run build

  Or run with Bun:
    bun run dev
`)
  process.exit(1)
}

// ── Handle `minions-cli config` ──────────────────────────────────────
if (process.argv[2] === 'config') {
  const configScript = join(projectDir, 'scripts', 'config.sh')
  if (existsSync(configScript)) {
    const { spawnSync } = await import('child_process')
    const result = spawnSync('bash', ['config.sh'], { stdio: 'inherit', cwd: scriptsDir })
    process.exit(result.status ?? 0)
  } else {
    console.error('  config.sh not found. Re-install minions-cli.')
    process.exit(1)
  }
}

// ── Check if any provider is configured ─────────────────────────────
const hasProvider = process.env.OPENAI_API_KEY != null ||
  process.env.ANTHROPIC_API_KEY != null ||
  process.env.GEMINI_API_KEY != null ||
  process.env.GITHUB_TOKEN != null ||
  process.env.CLAUDE_CODE_USE_OPENAI === '1' ||
  process.env.CLAUDE_CODE_USE_GEMINI === '1' ||
  process.env.CLAUDE_CODE_USE_GITHUB === '1'

if (!hasProvider) {
  const setupScript = join(projectDir, 'scripts', 'setup.sh')
  if (existsSync(setupScript) && process.stdin.isTTY) {
    const { spawnSync } = await import('child_process')
    const result = spawnSync('bash', ['setup.sh'], { stdio: 'inherit', cwd: scriptsDir })
    if (result.status === 0) {
      console.log('\n  Setup complete. Reload your shell then run minions-cli again:\n')
      console.log('    source ~/.bashrc   (or ~/.zshrc)\n')
    }
  } else {
    console.error(`
  No API provider configured.

  Run the setup wizard:
    bash scripts/setup.sh

  Or set environment variables manually:
    export CLAUDE_CODE_USE_OPENAI=1
    export OPENAI_BASE_URL=https://openrouter.ai/api/v1
    export OPENAI_API_KEY=sk-your-key
    export OPENAI_MODEL=gpt-4o
`)
  }
  process.exit(1)
}

// ── Run the CLI ─────────────────────────────────────────────────────
await import(pathToFileURL(distPath).href)

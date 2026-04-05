/**
 * VECTOR-CLI startup screen.
 */

declare const MACRO: { VERSION: string; DISPLAY_VERSION?: string }

const ESC = '\x1b'
const RESET = `${ESC}[0m`
const DIM = `${ESC}[2m`

type RGB = [number, number, number]
const rgb = (r: number, g: number, b: number) => `${ESC}[38;2;${r};${g};${b}m`

// ─── Logo ─────────────────────────────────────────────────────────────────

// Big ASCII art logo with gradient coloring (ANSI Shadow style)
const BIG_LOGO = [
  '███╗   ███╗ ██╗ ███╗   ██╗ ██╗  ██████╗  ███╗   ██╗ ███████╗',
  '████╗ ████║ ██║ ████╗  ██║ ██║ ██╔═══██╗ ████╗  ██║ ██╔════╝',
  '██╔████╔██║ ██║ ██╔██╗ ██║ ██║ ██║   ██║ ██╔██╗ ██║ ███████╗',
  '██║╚██╔╝██║ ██║ ██║╚██╗██║ ██║ ██║   ██║ ██║╚██╗██║ ╚════██║',
  '██║ ╚═╝ ██║ ██║ ██║ ╚████║ ██║ ╚██████╔╝ ██║ ╚████║ ███████║',
  '╚═╝     ╚═╝ ╚═╝ ╚═╝  ╚═══╝ ╚═╝  ╚═════╝  ╚═╝  ╚═══╝ ╚══════╝',
]

const SUNSET_GRAD: RGB[] = [
  [255, 200, 120],
  [250, 165,  80],
  [235, 120,  60],
  [210,  85,  50],
  [175,  60,  50],
  [140,  45,  45],
]

const ACCENT: RGB = [240, 148, 100]
const CREAM: RGB = [220, 195, 170]
const DIMCOL: RGB = [120, 100, 82]
const BORDER: RGB = [100, 80, 65]

// ─── Gradient ──────────────────────────────────────────────────────────

function gradAt(stops: RGB[], t: number): RGB {
  const c = Math.max(0, Math.min(1, t))
  const s = c * (stops.length - 1)
  const i = Math.floor(s)
  if (i >= stops.length - 1) return stops[stops.length - 1]
  const f = s - i
  return [
    Math.round(stops[i][0] + (stops[i + 1][0] - stops[i][0]) * f),
    Math.round(stops[i][1] + (stops[i + 1][1] - stops[i][1]) * f),
    Math.round(stops[i][2] + (stops[i + 1][2] - stops[i][2]) * f),
  ]
}

function paintLine(text: string, stops: RGB[], lineT: number): string {
  const len = [...text].length
  let out = ''
  for (const ch of text) {
    const idx = out.replace(/\x1b\[[0-9;]*m/g, '').length
    const t = len > 1 ? lineT * 0.5 + (idx / (len - 1)) * 0.5 : lineT
    const [r, g, b] = gradAt(stops, t)
    out += ch === ' ' ? ' ' : `${rgb(r, g, b)}${ch}${RESET}`
  }
  return out
}

// ─── Box drawing ────────────────────────────────────────────────────────

function boxTop(w: number): string {
  return `${rgb(...BORDER)}\u2554${'\u2550'.repeat(w - 2)}\u2557${RESET}`
}
function boxMid(w: number): string {
  return `${rgb(...BORDER)}\u2560${'\u2550'.repeat(w - 2)}\u2563${RESET}`
}
function boxBot(w: number): string {
  return `${rgb(...BORDER)}\u255a${'\u2550'.repeat(w - 2)}\u255d${RESET}`
}
function boxRow(content: string, w: number): string {
  const bare = content.replace(/\x1b\[[0-9;]*m/g, '')
  const pad = Math.max(0, w - 2 - bare.length)
  return `${rgb(...BORDER)}\u2502${RESET}${content}${DIM}${' '.repeat(pad)}${RESET}${rgb(...BORDER)}\u2502${RESET}`
}
function col(k: string, v: string, c: RGB = CREAM): string {
  const padK = k.padEnd(9)
  return ` ${DIM}${rgb(...DIMCOL)}${padK}${RESET} ${rgb(...c)}${v}${RESET}`
}

// ─── Provider ───────────────────────────────────────────────────────────

function detectProvider() {
  const useGemini = process.env.CLAUDE_CODE_USE_GEMINI === '1' || process.env.CLAUDE_CODE_USE_GEMINI === 'true'
  const useOpenAI = process.env.CLAUDE_CODE_USE_OPENAI === '1' || process.env.CLAUDE_CODE_USE_OPENAI === 'true'
  if (useGemini)
    return { name: 'Google Gemini', model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
      baseUrl: process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai', isLocal: false }
  if (useOpenAI) {
    const raw = process.env.OPENAI_MODEL || 'gpt-4o'
    const baseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
    let name = 'OpenAI'
    if (/deepseek/i.test(baseUrl)) name = 'DeepSeek'
    else if (/openrouter/i.test(baseUrl)) name = 'OpenRouter'
    else if (/localhost:11434/i.test(baseUrl)) name = 'Ollama'
    else if (/llama/i.test(raw)) name = 'Meta Llama'
    return { name, model: raw, baseUrl, isLocal: false }
  }
  return { name: 'Anthropic', model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
    baseUrl: 'https://api.anthropic.com', isLocal: false }
}

// ─── Main ───────────────────────────────────────────────────────────────

export function printStartupScreen(): void {
  if (process.env.CI || !process.stdout.isTTY) return
  const p = detectProvider()
  const W = 68
  const out: string[] = ['']

  // Render big logo with gradient coloring
  out.push('')
  for (let i = 0; i < BIG_LOGO.length; i++) {
    out.push(paintLine(BIG_LOGO[i], SUNSET_GRAD, i / (BIG_LOGO.length - 1)))
  }
  out.push('')
  out.push(`  ${rgb(...ACCENT)}✦${RESET} ${rgb(...CREAM)}Any model. Every tool. Zero limits.${RESET} ${rgb(...ACCENT)}✦${RESET}`)
  out.push('')

  out.push(boxTop(W))
  const provC: RGB = p.isLocal ? [130, 175, 130] : ACCENT
  out.push(boxRow(col('Provider', p.name, provC), W))
  out.push(boxRow(col('Model', p.model), W))
  const ep = p.baseUrl.length > 40 ? p.baseUrl.slice(0, 37) + '...' : p.baseUrl
  out.push(boxRow(col('Endpoint', ep), W))
  out.push(boxMid(W))

  const sC: RGB = p.isLocal ? [130, 175, 130] : ACCENT
  const sL = p.isLocal ? 'local' : 'cloud'
  out.push(boxRow(` ${rgb(...sC)}●${RESET} ${DIM}${rgb(...DIMCOL)}${sL}${RESET}    ${DIM}${rgb(...DIMCOL)}Ready — type ${RESET}${rgb(...ACCENT)}/help${RESET}${DIM}${rgb(...DIMCOL)} to begin${RESET}`, W))
  out.push(boxBot(W))
  out.push(`  ${DIM}${rgb(...DIMCOL)}minions-cli ${RESET}${rgb(...ACCENT)}v${MACRO.DISPLAY_VERSION ?? MACRO.VERSION}${RESET}`)
  out.push('')

  process.stdout.write(out.join('\n') + '\n')
}

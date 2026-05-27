import { inspectWorkspace } from './checks.js'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { renderJsonReport, renderTextReport } from './report.js'

function parseArgs(args) {
  const options = {
    cwd: process.cwd(),
    format: 'text',
    markdown: true,
    mode: 'generic',
    reportPath: null,
    strict: false,
  }

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]

    if (arg === '--cwd') {
      options.cwd = args[index + 1]
      index += 1
    } else if (arg.startsWith('--cwd=')) {
      options.cwd = arg.slice('--cwd='.length)
    } else if (arg === '--format') {
      options.format = args[index + 1]
      index += 1
    } else if (arg.startsWith('--format=')) {
      options.format = arg.slice('--format='.length)
    } else if (arg === '--mode') {
      options.mode = args[index + 1]
      index += 1
    } else if (arg.startsWith('--mode=')) {
      options.mode = arg.slice('--mode='.length)
    } else if (arg === '--strict') {
      options.strict = true
    } else if (arg === '--no-markdown') {
      options.markdown = false
    } else if (arg === '--report-path') {
      options.reportPath = args[index + 1]
      index += 1
    } else if (arg.startsWith('--report-path=')) {
      options.reportPath = arg.slice('--report-path='.length)
    } else if (arg === '--help' || arg === '-h') {
      options.help = true
    }
  }

  return options
}

function renderHelp() {
  return [
    'shipshape',
    '',
    'Usage:',
    '  shipshape [--cwd <path>] [--format text|json] [--mode generic|claude-code|codex] [--strict] [--no-markdown]',
    '',
    'Examples:',
    '  shipshape',
    '  shipshape --cwd ~/project --mode claude-code',
    '  shipshape --format json --strict',
  ].join('\n')
}

export async function runDoneInspector(args) {
  const options = parseArgs(args)

  if (options.help) {
    console.log(renderHelp())
    return
  }

  const report = await inspectWorkspace(options)
  const output = options.format === 'json'
    ? renderJsonReport(report)
    : renderTextReport(report)

  console.log(output)

  if (options.markdown) {
    const reportPath = options.reportPath || join(report.cwd, 'shipshape-report.md')
    await writeFile(reportPath, renderTextReport(report), 'utf8')
    console.log(`\nShipshape wrote a Markdown report: ${reportPath}`)
  }

  if (options.strict && report.status !== 'ready') {
    process.exitCode = 1
  }
}

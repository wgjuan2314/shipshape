import { execFile } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

async function run(command, args, cwd) {
  try {
    const result = await execFileAsync(command, args, {
      cwd,
      maxBuffer: 1024 * 1024 * 4,
    })
    return {
      ok: true,
      stdout: result.stdout.trim(),
      stderr: result.stderr.trim(),
    }
  } catch (error) {
    return {
      ok: false,
      stdout: error.stdout?.trim() || '',
      stderr: error.stderr?.trim() || error.message,
    }
  }
}

function parsePackageJson(cwd) {
  const packagePath = join(cwd, 'package.json')
  if (!existsSync(packagePath)) return null

  try {
    return JSON.parse(readFileSync(packagePath, 'utf8'))
  } catch {
    return { invalid: true }
  }
}

function getRiskyPatterns(files) {
  const risks = []

  for (const file of files) {
    if (/\.env($|\.)/.test(file.path)) {
      risks.push({
        level: 'high',
        message: `Environment file changed: ${file.path}`,
      })
    }

    if (/package-lock\.json|pnpm-lock\.yaml|yarn\.lock/.test(file.path)) {
      risks.push({
        level: 'medium',
        message: `Dependency lockfile changed: ${file.path}`,
      })
    }

    if (/migration|schema|database|db\//i.test(file.path)) {
      risks.push({
        level: 'medium',
        message: `Database-related file changed: ${file.path}`,
      })
    }
  }

  return risks
}

async function getGitInfo(cwd) {
  const inside = await run('git', ['rev-parse', '--is-inside-work-tree'], cwd)
  if (!inside.ok || inside.stdout !== 'true') {
    return {
      isGitRepo: false,
      changedFiles: [],
      branch: null,
      risks: [],
    }
  }

  const branch = await run('git', ['branch', '--show-current'], cwd)
  const status = await run('git', ['status', '--porcelain', '-uall'], cwd)
  const changedFiles = status.stdout
    .split('\n')
    .filter(Boolean)
    .map(parseStatusLine)

  return {
    isGitRepo: true,
    branch: branch.stdout || null,
    changedFiles,
    risks: getRiskyPatterns(changedFiles),
  }
}

function parseStatusLine(line) {
  const match = line.match(/^(\?\?|[ MADRCU?!]{1,2})\s+(.+)$/)
  if (!match) {
    return {
      status: 'modified',
      path: line.trim(),
    }
  }

  return {
    status: match[1].trim() || 'modified',
    path: match[2],
  }
}

function getPackageChecks(cwd) {
  const packageJson = parsePackageJson(cwd)

  if (!packageJson) {
    return {
      hasPackageJson: false,
      invalidPackageJson: false,
      scripts: {},
      recommendedCommands: [],
    }
  }

  const scripts = packageJson.scripts || {}
  const recommendedCommands = ['lint', 'test', 'build']
    .filter((name) => scripts[name])
    .map((name) => `npm run ${name}`)

  return {
    hasPackageJson: true,
    invalidPackageJson: Boolean(packageJson.invalid),
    scripts,
    recommendedCommands,
  }
}

async function scanChangedText(cwd, changedFiles) {
  const findings = []
  const codeExtensions = /\.(js|jsx|ts|tsx|mjs|cjs|py|rb|go|rs|java|sh)$/i
  const textExtensions = /\.(js|jsx|ts|tsx|mjs|cjs|json|md|css|scss|html|py|rb|go|rs|java|sh|yml|yaml)$/i

  for (const file of changedFiles) {
    const absolutePath = join(cwd, file.path)
    if (!textExtensions.test(file.path) || !existsSync(absolutePath)) continue

    let text = ''
    try {
      text = readFileSync(absolutePath, 'utf8')
    } catch {
      continue
    }

    const checks = [
      { pattern: /^\s*debugger\s*;?\s*(\/\/.*)?$/m, level: 'high', label: 'debugger statement' },
    ].filter(() => codeExtensions.test(file.path))

    if (!/README\.md$/i.test(file.path)) {
      checks.push(
        { pattern: /(^|\s)(\/\/|#|<!--)\s*(TODO|FIXME)\b/i, level: 'low', label: 'TODO/FIXME comment' },
      )
    }

    const scannableText = text
      .split('\n')
      .filter((line) => !line.includes('pattern:') && !line.includes('label:'))
      .join('\n')

    for (const check of checks) {
      if (check.pattern.test(scannableText)) {
        findings.push({
          level: check.level,
          file: file.path,
          message: `Found ${check.label}`,
        })
      }
    }
  }

  return findings
}

function decideStatus({ gitInfo, packageChecks, textFindings }) {
  const hasHighRisk = [...gitInfo.risks, ...textFindings].some((item) => item.level === 'high')
  if (hasHighRisk) return 'needs-review'

  if (gitInfo.changedFiles.length === 0) return 'no-changes'

  if (packageChecks.recommendedCommands.length > 0) return 'review'

  return 'review'
}

export async function inspectWorkspace(options) {
  const cwd = resolve(options.cwd)
  const gitInfo = await getGitInfo(cwd)
  const packageChecks = getPackageChecks(cwd)
  const textFindings = await scanChangedText(cwd, gitInfo.changedFiles)
  const status = decideStatus({ gitInfo, packageChecks, textFindings })

  return {
    tool: 'shipshape',
    version: '0.1.0',
    mode: options.mode,
    cwd,
    status,
    git: gitInfo,
    package: packageChecks,
    findings: textFindings,
    generatedAt: new Date().toISOString(),
  }
}

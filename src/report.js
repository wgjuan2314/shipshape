function statusLabel(status) {
  if (status === 'ready') return 'Ready'
  if (status === 'no-changes') return 'No changes'
  if (status === 'needs-review') return 'Needs review'
  return 'Review recommended'
}

function renderList(items, emptyText) {
  if (!items.length) return `- ${emptyText}`
  return items.map((item) => `- ${item}`).join('\n')
}

export function renderTextReport(report) {
  const changedFiles = report.git.changedFiles.map((file) => `${file.status} ${file.path}`)
  const risks = report.git.risks.map((risk) => `[${risk.level}] ${risk.message}`)
  const findings = report.findings.map((finding) => `[${finding.level}] ${finding.file}: ${finding.message}`)

  return [
    '# Shipshape Report',
    '',
    'Shipshape checked the handoff. Here is what still deserves a look.',
    '',
    `Status: ${statusLabel(report.status)}`,
    `Mode: ${report.mode}`,
    `Workspace: ${report.cwd}`,
    '',
    '## Git',
    `- Repository: ${report.git.isGitRepo ? 'yes' : 'no'}`,
    `- Branch: ${report.git.branch || 'unknown'}`,
    '',
    'Changed files:',
    renderList(changedFiles, 'No changed files detected.'),
    '',
    'Risk signals:',
    renderList(risks, 'No high-signal risky file patterns detected.'),
    '',
    '## Project Commands',
    `- package.json: ${report.package.hasPackageJson ? 'yes' : 'no'}`,
    `- package.json valid: ${report.package.invalidPackageJson ? 'no' : 'yes'}`,
    '',
    'Recommended verification commands:',
    renderList(report.package.recommendedCommands, 'No npm lint/test/build scripts detected.'),
    '',
    '## Code Findings',
    renderList(findings, 'No debugger or TODO/FIXME markers found in changed text files.'),
    '',
    '## Next Action',
    nextAction(report),
  ].join('\n')
}

function nextAction(report) {
  if (report.status === 'no-changes') {
    return '- Confirm whether the AI coding task was expected to modify files.'
  }

  if (report.status === 'needs-review') {
    return '- Review high-risk findings before accepting the AI coding result.'
  }

  if (report.package.recommendedCommands.length > 0) {
    return `- Run: ${report.package.recommendedCommands.join(' && ')}`
  }

  return '- Manually review the diff and add project-specific verification commands.'
}

export function renderJsonReport(report) {
  return JSON.stringify(report, null, 2)
}

/**
 * Read/fetch-only Git access for the workbench.
 *
 * No user-controlled string is passed to a shell. Local Git is spawned
 * directly. SSH runs a fixed `git` command whose every argv item is quoted
 * for the remote POSIX shell. Repository-controlled hooks, fsmonitor and
 * external diff drivers are disabled or bypassed.
 */

import { spawn } from 'node:child_process';

const HUNK_RE = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/;
const MAX_ERROR_CHARS = 1600;
const GIT_GLOBAL = [
  '-c', 'protocol.ext.allow=never',
  '-c', 'protocol.fd.allow=never',
  '-c', 'core.fsmonitor=false',
  '-c', 'core.hooksPath=/dev/null',
  '-c', 'core.sshCommand=ssh -o BatchMode=yes -o ConnectTimeout=20',
]

export class GitError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'GitError';
    this.code = details.code ?? 'GIT_FAILED';
    this.exitCode = details.exitCode ?? null;
  }
}

export class InputError extends Error {
  constructor(message, field) {
    super(message);
    this.name = 'InputError';
    this.code = 'INPUT_INVALID';
    if (field) this.field = field;
  }
}

export function shellQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`
}

export function cleanErrorMessage(value) {
  let text = String(value ?? '').replace(/\u0000/g, '').trim()
  text = text.replace(/https?:\/\/[^\s/@]+@/gi, (match) => match.replace(/\/\/.*@/, '//***@'))
  text = text.replace(/(authorization:\s*(?:bearer\s+)?)\S+/gi, '$1***')
  text = text.replace(/\b(?:sk|ds)-[A-Za-z0-9_-]{12,}\b/g, '***')
  return text.length > MAX_ERROR_CHARS ? `${text.slice(0, MAX_ERROR_CHARS)}…` : text
}

export function validateBranchName(value) {
  if (typeof value !== 'string') throw new InputError('追踪分支必须是字符串。', 'branch')
  const branch = value.trim()
  if (!branch || branch.length > 200) throw new InputError('请填写追踪分支。', 'branch')
  if (branch.startsWith('-') || branch.includes('..') || branch.includes('//') || branch.includes('@{')) {
    throw new InputError('追踪分支名不合法。', 'branch')
  }
  if (!/^[A-Za-z0-9._/-]+$/.test(branch) || branch.startsWith('/') || branch.endsWith('/') || branch.endsWith('.') || branch.endsWith('.lock')) {
    throw new InputError('追踪分支名不合法。', 'branch')
  }
  return branch
}

/**
 * Allow https/http(loopback), ssh, file and SCP-like Git remotes. Credentials
 * embedded in an HTTP(S) URL are rejected: they leak into settings and argv.
 */
export function validateRemoteUrl(value) {
  if (typeof value !== 'string') throw new InputError('远程仓库 URL 必须是字符串。', 'remoteUrl')
  const url = value.trim()
  if (!url || url.length > 2048) throw new InputError('请填写远程仓库 URL。', 'remoteUrl')
  if (url.startsWith('-') || /[\s\u0000-\u001f]/.test(url)) throw new InputError('远程仓库 URL 不能以 - 开头或包含空白。', 'remoteUrl')
  if (url.includes('::')) throw new InputError('不支持 Git remote helper 或 ext 传输。', 'remoteUrl')
  if (/^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(url)) {
    let parsed
    try { parsed = new URL(url) } catch { throw new InputError('远程仓库 URL 不合法。', 'remoteUrl') }
    const protocol = parsed.protocol.toLowerCase()
    if (!['https:', 'http:', 'ssh:', 'file:'].includes(protocol)) {
      throw new InputError('远程 URL 仅支持 https、http、ssh 或 file。', 'remoteUrl')
    }
    if ((protocol === 'http:' || protocol === 'https:') && (parsed.username || parsed.password)) {
      throw new InputError('请不要把账号或令牌写进 URL；请使用系统 Git 凭据或 SSH。', 'remoteUrl')
    }
    if ((protocol === 'http:' || protocol === 'https:') && (parsed.search || parsed.hash)) {
      throw new InputError('请不要把令牌或参数写进远程 URL；请使用系统 Git 凭据或 SSH。', 'remoteUrl')
    }
    if (protocol === 'file:' && parsed.hostname && parsed.hostname !== 'localhost') {
      throw new InputError('file URL 只能指向本机或 localhost。', 'remoteUrl')
    }
    return url
  }
  // SCP-like syntax: [user@]host:path. A colon followed by // was handled above.
  if (/^[A-Za-z0-9._-]+@?[A-Za-z0-9._-]+:/.test(url) && !url.includes('://')) return url
  throw new InputError('远程仓库 URL 不合法。', 'remoteUrl')
}

export function validateSshHost(value) {
  if (typeof value !== 'string') throw new InputError('SSH 目标必须是字符串。', 'host')
  const host = value.trim()
  if (!host || host.length > 200 || host.startsWith('-') || /[\s\u0000-\u001f]/.test(host)) {
    throw new InputError('SSH 目标应为 ~/.ssh/config 中的别名或 user@host。', 'host')
  }
  if (!/^[A-Za-z0-9_.@:[\]-]+$/.test(host)) throw new InputError('SSH 目标包含不支持的字符。', 'host')
  return host
}

export function validateAbsolutePath(value) {
  if (typeof value !== 'string') throw new InputError('仓库路径必须是字符串。', 'path')
  const path = value.trim()
  if (!path || path.length > 2048 || path.startsWith('-') || /[\u0000-\u001f]/.test(path)) {
    throw new InputError('请填写仓库所在机器上的绝对路径。', 'path')
  }
  if (!path.startsWith('/')) throw new InputError('仓库路径必须是绝对路径。', 'path')
  return path
}

/** Convert a validated branch into a safe plugin-owned Git ref. */
export function analysisRef(repoId) {
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(repoId)) throw new Error('invalid repository id')
  return `refs/project-progress/${repoId}/head`
}

function spawnCollect(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const timeoutMs = options.timeoutMs ?? 90000
    const maxBytes = options.maxBytes ?? 64 * 1024 * 1024
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    const out = []
    const err = []
    let outBytes = 0
    let errBytes = 0
    let settled = false
    let overflow = false
    const finish = (fn, value) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (options.signal) options.signal.removeEventListener('abort', onAbort)
      fn(value)
    }
    const kill = () => {
      if (!child.killed) {
        try { child.kill('SIGTERM') } catch {}
        setTimeout(() => { try { child.kill('SIGKILL') } catch {} }, 1500).unref?.()
      }
    }
    const onAbort = () => { kill(); finish(reject, new GitError('操作已取消。', { code: 'ABORTED' })) }
    const timer = setTimeout(() => { kill(); finish(reject, new GitError('命令执行超时。', { code: 'TIMEOUT' })) }, timeoutMs)
    if (options.signal) {
      if (options.signal.aborted) onAbort()
      else options.signal.addEventListener('abort', onAbort, { once: true })
    }
    child.stdout.on('data', (chunk) => {
      outBytes += chunk.length
      if (outBytes > maxBytes) { overflow = true; kill(); return }
      out.push(chunk)
    })
    child.stderr.on('data', (chunk) => {
      if (errBytes < 128 * 1024) { err.push(chunk); errBytes += chunk.length }
    })
    child.on('error', (error) => finish(reject, new GitError(cleanErrorMessage(error.message), { code: 'SPAWN_FAILED' })))
    child.on('close', (code, signal) => {
      if (overflow) return finish(reject, new GitError('命令输出超过安全上限。', { code: 'OUTPUT_LIMIT' }))
      const stdout = Buffer.concat(out).toString('utf8')
      const stderr = Buffer.concat(err).toString('utf8')
      finish(resolve, { stdout, stderr, exitCode: code, signal })
    })
  })
}

function gitEnvironment(extra = {}) {
  return {
    ...process.env,
    GIT_TERMINAL_PROMPT: '0',
    GIT_OPTIONAL_LOCKS: '0',
    GIT_SSH_COMMAND: 'ssh -o BatchMode=yes -o ConnectTimeout=20',
    ...extra,
  }
}

function sshArgs(location, remoteCommand) {
  const args = ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', '-o', 'ServerAliveInterval=15']
  if (location.port) args.push('-p', String(location.port))
  args.push(location.host, remoteCommand)
  return args
}

/**
 * Run one read/fetch Git operation in a repository. `location` is
 * {kind:'local'|'ssh', path, host?, port?}.
 */
export async function runGit(location, args, options = {}) {
  if (!location || !['local', 'ssh'].includes(location.kind)) throw new Error('invalid location')
  const path = validateAbsolutePath(location.path)
  const argv = [...GIT_GLOBAL, '-C', path, ...args]
  if (location.kind === 'local') {
    const result = await spawnCollect('git', argv, {
      timeoutMs: options.timeoutMs ?? 90000,
      maxBytes: options.maxBytes,
      signal: options.signal,
      env: gitEnvironment(options.env),
    })
    return finishGitResult(result, options)
  }
  const host = validateSshHost(location.host)
  const remote = ['git', ...argv].map(shellQuote).join(' ')
  const result = await spawnCollect('ssh', sshArgs({ host, port: location.port }, remote), {
    timeoutMs: options.timeoutMs ?? 90000,
    maxBytes: options.maxBytes,
    signal: options.signal,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  })
  return finishGitResult(result, options)
}

function finishGitResult(result, options) {
  if (result.exitCode === 0) return result.stdout
  if (options.allowExitCodes?.includes(result.exitCode)) return result.stdout
  const detail = cleanErrorMessage(result.stderr || result.stdout || `exit ${result.exitCode}`)
  throw new GitError(detail || 'Git 命令失败。', { exitCode: result.exitCode })
}

export async function validateRepository(repo, options = {}) {
  const location = { ...repo.location, host: repo.location.host, port: repo.location.port, path: repo.location.path }
  try {
    const answer = await runGit(location, ['rev-parse', '--is-inside-work-tree'], options)
    if (answer.trim() !== 'true') throw new GitError('该路径不是 Git 工作区。')
    const gitDir = (await runGit(location, ['rev-parse', '--show-toplevel'], options)).trim()
    return { topLevel: gitDir }
  } catch (error) {
    const where = location.kind === 'ssh' ? `${location.host}:${location.path}` : location.path
    throw new GitError(`无法读取仓库 ${where}：${error.message}`, { code: error.code, exitCode: error.exitCode })
  }
}

export async function fetchTrackedBranch(repo, refPath, options = {}) {
  validateRemoteUrl(repo.remoteUrl)
  validateBranchName(repo.branch)
  const run = (args, extra = {}) => runGit(repo.location, args, { ...options, ...extra })
  await run(['rev-parse', '--is-inside-work-tree'])
  await run([
    'fetch', '--no-tags', '--no-write-fetch-head', '--no-recurse-submodules', '--quiet',
    '--', repo.remoteUrl, `+refs/heads/${repo.branch}:${refPath}`,
  ], { timeoutMs: options.fetchTimeoutMs ?? options.timeoutMs ?? 90000 })
  return (await run(['rev-parse', `--verify`, `${refPath}^{commit}`])).trim()
}

export async function readCommitTimeWindow(repo, headSha, weekStartMs, options = {}) {
  const run = (args, extra = {}) => runGit(repo.location, args, { ...options, ...extra })
  const baseOut = await run(['rev-list', '--first-parent', '-n', '1', `--before=${Math.floor(weekStartMs / 1000)}`, headSha])
  const baseSha = baseOut.trim() || null
  return { baseSha }
}

export async function isAncestor(repo, first, second, options = {}) {
  if (!first || !second) return false
  try {
    await runGit(repo.location, ['merge-base', '--is-ancestor', first, second], options)
    return true
  } catch (error) {
    if (error instanceof GitError && error.exitCode === 1) return false
    throw error
  }
}

export async function emptyTreeSha(repo, options = {}) {
  return (await runGit(repo.location, ['hash-object', '-t', 'tree', '/dev/null'], options)).trim()
}

function parseNumstat(raw) {
  const tokens = raw.split('\0')
  const entries = []
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    if (!token) continue
    const first = token.indexOf('\t')
    const second = first === -1 ? -1 : token.indexOf('\t', first + 1)
    if (first === -1 || second === -1) continue
    const additionsRaw = token.slice(0, first)
    const deletionsRaw = token.slice(first + 1, second)
    let path = token.slice(second + 1)
    let oldPath = null
    if (!path) {
      oldPath = tokens[i + 1] ?? ''
      path = tokens[i + 2] ?? ''
      i += 2
    }
    entries.push({
      path,
      oldPath,
      additions: additionsRaw === '-' ? null : Number(additionsRaw) || 0,
      deletions: deletionsRaw === '-' ? null : Number(deletionsRaw) || 0,
      binary: additionsRaw === '-' || deletionsRaw === '-',
    })
  }
  return entries
}

function parseNameStatus(raw) {
  const tokens = raw.split('\0')
  const entries = []
  for (let i = 0; i < tokens.length; i += 1) {
    const statusToken = tokens[i]
    if (!statusToken) continue
    const code = statusToken[0]
    if (code === 'R' || code === 'C') {
      const oldPath = tokens[i + 1] ?? ''
      const path = tokens[i + 2] ?? ''
      i += 2
      entries.push({ path, oldPath, status: code })
    } else {
      const path = tokens[i + 1] ?? ''
      i += 1
      entries.push({ path, oldPath: null, status: code })
    }
  }
  return entries
}

const LOCK_NAMES = new Set([
  'package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'pnpm-lock.yaml', 'cargo.lock',
  'go.sum', 'poetry.lock', 'pipfile.lock', 'gemfile.lock', 'composer.lock', 'uv.lock',
])

/** Redact common credential shapes before source leaves the Host for DeepSeek. */
export function redactSecrets(text) {
  let value = String(text ?? '')
  value = value.replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, '[REDACTED PRIVATE KEY]')
  value = value.replace(/(https?:\/\/)[^\s/@:]+:[^\s/@]+@/gi, '$1[REDACTED]@')
  value = value.replace(/\b(api[_-]?key|secret|token|password|passwd|access[_-]?key|private[_-]?key)\b(\s*[:=]\s*)(['"])([^'"\n]{8,})\3/gi, '$1$2$3[REDACTED]$3')
  value = value.replace(/\b(?:sk|rk)-[A-Za-z0-9_-]{16,}\b/g, '[REDACTED]')
  value = value.replace(/\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g, '[REDACTED]')
  value = value.replace(/\bgithub_pat_[A-Za-z0-9_]{20,}\b/g, '[REDACTED]')
  value = value.replace(/\bglpat-[A-Za-z0-9_-]{12,}\b/g, '[REDACTED]')
  value = value.replace(/\bAKIA[0-9A-Z]{16}\b/g, '[REDACTED]')
  value = value.replace(/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g, '[REDACTED]')
  return value
}

export function classifyPath(path) {
  const lower = path.toLowerCase()
  const name = lower.split('/').pop() ?? lower
  if (
    /(^|\/)\.env(\.|$)/.test(lower) ||
    /(^|\/)(secrets?|credentials?)\//.test(lower) ||
    /(^|\/)(id_rsa|id_dsa|id_ecdsa|id_ed25519)(\.|$)/.test(lower) ||
    /(^|\/)(\.npmrc|\.pypirc|\.netrc|known_hosts)$/.test(lower) ||
    /\.(pem|key|p12|pfx|jks|keystore|kdbx)$/.test(lower) ||
    /(^|\/)(service[-_]?account|credentials?|secrets?|tokens?)[^/]*\.(json|ya?ml|ini|conf|txt|env)$/.test(lower)
  ) {
    return { category: 'sensitive', analyzable: false, skipReason: '敏感路径不发送给 DeepSeek' }
  }
  if (LOCK_NAMES.has(name)) return { category: 'lock', analyzable: false, skipReason: '锁文件不进入代码评审' }
  if (/(^|\/)(node_modules|vendor|dist|build|coverage|__generated__|generated)(\/|$)/.test(lower) || /\.min\.(js|css)$/.test(lower) || /\.(map|snap)$/.test(lower)) {
    return { category: 'generated', analyzable: false, skipReason: '生成物或第三方内容不进入代码评审' }
  }
  if (/\.(png|jpe?g|gif|webp|ico|pdf|zip|gz|tgz|bz2|xz|7z|woff2?|ttf|otf|mp3|mp4|mov|webm|so|dll|dylib|class|jar|wasm|bin)$/.test(lower)) {
    return { category: 'binary', analyzable: false, skipReason: '二进制文件无法从文本 diff 评审' }
  }
  if (/(^|\/)(docs?|documentation)(\/|$)/.test(lower) || /\.(md|mdx|rst|adoc)$/.test(lower)) return { category: 'docs', analyzable: true }
  if (/(^|\/)(__tests__|tests?|specs?)(\/|$)/.test(lower) || /\.(test|spec)\.[A-Za-z0-9]+$/.test(lower)) return { category: 'test', analyzable: true }
  if (/\.(json|ya?ml|toml|ini|cfg|conf|xml|properties|env|sql|graphql|gql)$/.test(lower) || name.startsWith('.env')) return { category: 'config', analyzable: true }
  return { category: 'code', analyzable: true }
}

const PRIORITY = { code: 0, test: 1, config: 2, docs: 3, other: 7, generated: 8, lock: 9, binary: 10, sensitive: 11 }

function excerpt(text, maxChars) {
  if (text.length <= maxChars) return { text, truncated: false }
  const cut = text.lastIndexOf('\n', maxChars)
  return { text: text.slice(0, cut > maxChars * 0.6 ? cut : maxChars), truncated: true }
}

export async function collectWeekFacts(repo, options = {}) {
  const config = options.config ?? {}
  const startedAt = options.now ? new Date(options.now) : new Date()
  const weekStartMs = options.weekStartMs
  const headSha = options.headSha
  const baseSha = options.baseSha
  const previousHeadSha = options.previousHeadSha ?? null
  const timeoutMs = config.requestTimeoutMs ?? 90000
  const run = (args, extra = {}) => runGit(repo.location, args, { timeoutMs, signal: options.signal, ...options.git, ...extra })
  const emptyTree = await emptyTreeSha(repo, { timeoutMs })
  const fromTree = baseSha ?? emptyTree
  const [numstat, nameStatus] = await Promise.all([
    run(['diff', '--no-ext-diff', '--no-textconv', '--find-renames', '--numstat', '-z', fromTree, headSha, '--'], { maxBytes: 16 * 1024 * 1024 }),
    run(['diff', '--no-ext-diff', '--no-textconv', '--find-renames', '--name-status', '-z', fromTree, headSha, '--'], { maxBytes: 16 * 1024 * 1024 }),
  ])
  const stats = parseNumstat(numstat)
  const statusMap = new Map(parseNameStatus(nameStatus).map((entry) => [entry.path, entry]))
  const files = stats.map((entry) => {
    const st = statusMap.get(entry.path)
    const pathClass = classifyPath(entry.path)
    return {
      path: entry.path,
      oldPath: entry.oldPath ?? st?.oldPath ?? null,
      status: st?.status ?? (entry.oldPath ? 'R' : 'M'),
      additions: entry.additions,
      deletions: entry.deletions,
      binary: entry.binary,
      ...pathClass,
    }
  }).sort((a, b) => (PRIORITY[a.category] ?? 6) - (PRIORITY[b.category] ?? 6) || a.path.localeCompare(b.path))

  const totalFiles = files.length
  const maxAnalyzedFiles = config.maxAnalyzedFiles ?? 80
  const candidates = files.filter((file) => file.analyzable && !file.binary).slice(0, maxAnalyzedFiles)
  const candidateSet = new Set(candidates.map((file) => file.path))
  const analyzed = []
  const maxFilePatchChars = config.maxFilePatchChars ?? 4000000
  const maxObjectBytes = config.maxObjectBytes ?? 4 * 1024 * 1024
  for (const file of candidates) {
    const pathspec = file.status === 'D' ? [file.oldPath ?? file.path] : (file.status === 'R' || file.status === 'C') ? [file.oldPath, file.path] : [file.path]
    let diff = ''
    let diffTruncated = false
    let diffIssue = null
    try {
      diff = await run(['diff', '--no-ext-diff', '--no-textconv', '--find-renames', '--unified=4', fromTree, headSha, '--', ...pathspec], { maxBytes: 8 * 1024 * 1024 })
    } catch (error) {
      if (error instanceof GitError && (error.code === 'OUTPUT_LIMIT' || error.code === 'TIMEOUT')) {
        diffIssue = `无法读取完整 diff：${error.message}`
        diffTruncated = true
      } else {
        throw error
      }
    }
    if (diff.length > maxFilePatchChars) {
      const cut = excerpt(diff, maxFilePatchChars)
      diff = cut.text
      diffTruncated = true
    }
    let source = ''
    let lineCount = null
    const sourceSide = file.status === 'D' ? 'old' : 'new'
    let sourceTruncated = false
    try {
      const ref = file.status === 'D'
        ? (baseSha ? `${baseSha}:${file.oldPath ?? file.path}` : null)
        : `${headSha}:${file.path}`
      if (ref) {
        source = await run(['show', ref], { maxBytes: maxObjectBytes })
        if (source.includes('\0')) {
          diffIssue = diffIssue ? `${diffIssue}；完整文件包含 NUL，无法按文本读取` : '完整文件包含 NUL，无法按文本读取'
          source = ''
          sourceTruncated = true
        } else {
          source = source.replace(/\r\n/g, '\n')
          lineCount = source.split('\n').length
        }
      }
    } catch (error) {
      const reason = `无法读取完整文件内容：${error.message}`
      diffIssue = diffIssue ? `${diffIssue}；${reason}` : reason
      sourceTruncated = true
    }
    const record = { ...file, diff, diffTruncated, diffIssue, source, sourceSide, sourceTruncated, lineCount }
    analyzed.push(record)
  }
  // Candidate files beyond the file cap are marked with the real reason.
  for (const file of files) {
    if (file.analyzable && !file.binary && !candidateSet.has(file.path)) {
      file.skipReason = `超过单次评审文件上限（${maxAnalyzedFiles}）`
    }
  }

  const commits = await collectCommits(run, baseSha, headSha, config.maxCommits ?? 500)
  const local = await collectLocalState(run, repo.branch, headSha)

  let historyRewritten = false
  if (previousHeadSha && previousHeadSha !== headSha) {
    try { historyRewritten = !(await isAncestor(repo, previousHeadSha, headSha, { timeoutMs })) } catch { historyRewritten = false }
  }

  const fileBytesPotential = analyzed.reduce((sum, file) => sum + file.diff.length + file.source.length, 0)
  const coverage = {
    totalFiles,
    analyzedFiles: analyzed.length,
    fullyAnalyzedFiles: analyzed.filter((file) => !file.diffTruncated && !file.sourceTruncated).length,
    omitted: files.filter((file) => !file.analyzable || file.binary || file.skipReason).map((file) => ({ path: file.path, category: file.category, reason: file.binary ? '二进制文件无法从文本 diff 评审' : file.skipReason ?? '未分析' })),
    limited: analyzed.filter((file) => file.diffTruncated || file.sourceTruncated).map((file) => ({
      path: file.path,
      reasons: [file.diffTruncated ? 'diff 过长或无法完整读取' : null, file.sourceTruncated ? '完整文件内容被截断或无法读取' : null, file.diffIssue ?? null].filter(Boolean),
    })),
    candidateBytes: fileBytesPotential,
  }
  return {
    baseSha: baseSha ?? null,
    headSha,
    emptyTreeSha: emptyTree,
    weekStart: new Date(weekStartMs).toISOString(),
    windowEnd: startedAt.toISOString(),
    timezone: options.timezone,
    fetchedAt: startedAt.toISOString(),
    commits: commits.list,
    commitTotal: commits.total,
    files: files.map(({ skipReason, ...rest }) => ({ ...rest, skipReason: skipReason ?? null })),
    analyzedFiles: analyzed,
    local,
    historyRewritten,
    coverage,
  }
}

async function collectCommits(run, baseSha, headSha, maxCommits) {
  const range = baseSha ? `${baseSha}..${headSha}` : headSha
  const countOut = await run(['rev-list', '--count', range, '--'], { maxBytes: 1024 * 1024 })
  const total = Number(countOut.trim()) || 0
  const args = ['log', '--topo-order', '-n', String(maxCommits), '--format=%H%x1f%P%x1f%an%x1f%aI%x1f%cI%x1f%s%x1f%b%x1e']
  args.push(range, '--')
  const raw = await run(args, { maxBytes: 16 * 1024 * 1024 })
  const list = []
  for (const record of raw.split('\x1e')) {
    if (!record.trim()) continue
    const fields = record.replace(/^\n/, '').split('\x1f')
    if (fields.length < 7) continue
    const [sha, parents, author, authoredAt, committedAt, subject, body] = fields
    const conventional = /^([A-Za-z]+)(?:\([^)]+\))?!?:\s*(.*)$/.exec(subject.trim())
    list.push({
      sha,
      shortSha: sha.slice(0, 8),
      parents: parents ? parents.split(' ').filter(Boolean) : [],
      merge: parents.includes(' '),
      author,
      authoredAt,
      committedAt,
      subject,
      body: body.trim().slice(0, 4000),
      declaredType: conventional ? conventional[1].toLowerCase() : null,
      declaredScope: null,
    })
  }
  return { list, total }
}

async function collectLocalState(run, branch, headSha) {
  let localSha = null
  let currentBranch = null
  let ahead = null
  let behind = null
  let dirtyCount = null
  let dirtyTruncated = false
  try { currentBranch = (await run(['symbolic-ref', '--short', '-q', 'HEAD'])).trim() || null } catch {}
  try { localSha = (await run(['rev-parse', '--verify', `refs/heads/${branch}^{commit}`])).trim() } catch {}
  if (localSha) {
    try {
      const counts = (await run(['rev-list', '--left-right', '--count', `${localSha}...${headSha}`])).trim().split(/\s+/)
      ahead = Number(counts[0]) || 0
      behind = Number(counts[1]) || 0
    } catch {}
  }
  try {
    const status = await run(['status', '--porcelain=v1', '--untracked-files=normal'], { maxBytes: 4 * 1024 * 1024 })
    const lines = status.split('\n').filter(Boolean)
    dirtyCount = lines.length
    dirtyTruncated = false
  } catch { dirtyCount = null; dirtyTruncated = true }
  return { currentBranch, localSha, localBranch: branch, ahead, behind, dirtyCount, dirtyTruncated }
}

/** Build the evidence payload used by the DS layer. */
export function buildEvidenceChunks(facts, config = {}) {
  const budget = config.maxChunkChars ?? 70000
  const maxChunks = config.maxChunksPerRepo ?? 200
  const candidates = facts.analyzedFiles
  const chunks = []
  let current = null
  const skipped = new Set()
  const represented = new Set()
  const segmentBudget = Math.max(6000, Math.floor(budget * 0.72))

  const newChunk = () => {
    if (chunks.length >= maxChunks) return false
    current = { files: [], chars: 0, byPath: new Map(), hasLimited: false }
    chunks.push(current)
    return true
  }
  const ensureRoom = (size) => {
    if (size > budget) return false
    if (current === null) return newChunk()
    if (current.chars > 0 && current.chars + size > budget) {
      current = null
      return newChunk()
    }
    return true
  }
  const put = (file, kind, text, label) => {
    if (!ensureRoom(text.length)) {
      skipped.add(file.path)
      return false
    }
    let entry = current.byPath.get(file.path)
    if (!entry) {
      entry = {
        path: file.path,
        status: file.status,
        additions: file.additions,
        deletions: file.deletions,
        diff: '',
        context: '',
        parts: [],
        truncated: Boolean(file.diffTruncated || file.sourceTruncated),
        analysisIssue: file.diffIssue ?? null,
      }
      current.byPath.set(file.path, entry)
      current.files.push(entry)
    }
    if (kind === 'diff') entry.diff += `${entry.diff ? '\n' : ''}${text}`
    else entry.context += `${entry.context ? '\n' : ''}${text}`
    entry.parts.push(label)
    current.chars += text.length
    represented.add(file.path)
    return true
  }

  for (const file of candidates) {
    const rawDiff = file.diff || ''
    const rawSource = file.source || ''
    const note = file.diffIssue ? `\n[注意：${file.diffIssue}]\n` : ''
    if (rawDiff) {
      const headers = `\n===== FILE ${file.path} [${file.status}] · GIT DIFF =====\n`
      const redacted = redactSecrets(rawDiff)
      const pieces = splitTextByLines(redacted, segmentBudget)
      for (let index = 0; index < pieces.length; index += 1) {
        const piece = pieces[index]
        const label = `diff lines ${piece.startLine}-${piece.endLine}${piece.continued ? ' (continued)' : ''}`
        const body = `${headers}${index === 0 ? note : ''}${piece.text}\n`
        if (!put(file, 'diff', body, label)) break
      }
    } else {
      put(file, 'diff', `\n===== FILE ${file.path} [${file.status}] · GIT DIFF =====\n${note}(diff 为空或无法读取)\n`, 'diff empty')
    }
    if (rawSource) {
      const pieces = splitNumberedSource(redactSecrets(rawSource), segmentBudget)
      for (let index = 0; index < pieces.length; index += 1) {
        const piece = pieces[index]
        const label = `${file.sourceSide === 'old' ? 'old' : 'new'} source lines ${piece.startLine}-${piece.endLine}${piece.continued ? ' (continued)' : ''}`
        const body = `\n===== FILE ${file.path} · COMPLETE ${file.sourceSide === 'old' ? 'OLD' : 'NEW'} FILE WITH LINE NUMBERS · lines ${piece.startLine}-${piece.endLine}${pieces.length > 1 ? ` · part ${index + 1}/${pieces.length}` : ''} =====\n${piece.text}\n`
        if (!put(file, 'source', body, label)) break
      }
    } else {
      put(file, 'source', `\n===== FILE ${file.path} · COMPLETE ${file.sourceSide === 'old' ? 'OLD' : 'NEW'} FILE =====\n${note}(文件内容为空或无法读取)\n`, 'source unavailable')
    }
  }

  for (const chunk of chunks) {
    chunk.representedPaths = [...new Set(chunk.files.map((file) => file.path))]
    delete chunk.byPath
  }
  return {
    chunks: chunks.filter((chunk) => chunk.files.length > 0),
    representedPaths: [...represented],
    skippedAfterLimit: [...skipped],
  }
}

function splitTextByLines(text, maxChars) {
  const lines = String(text).split('\n')
  const segments = []
  let buffer = []
  let chars = 0
  let startLine = 1
  const flush = (endLine) => {
    if (buffer.length === 0) return
    segments.push({ text: buffer.join('\n'), startLine, endLine, continued: false })
    buffer = []
    chars = 0
  }
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    const size = line.length + 1
    if (size > maxChars) {
      flush(index)
      for (let offset = 0; offset < line.length; offset += maxChars) {
        segments.push({ text: line.slice(offset, offset + maxChars), startLine: index + 1, endLine: index + 1, continued: offset > 0 })
      }
      startLine = index + 2
      continue
    }
    if (buffer.length > 0 && chars + size > maxChars) {
      flush(index)
      startLine = index + 1
    }
    buffer.push(line)
    chars += size
  }
  flush(lines.length)
  return segments
}

function splitNumberedSource(source, maxChars) {
  const lines = String(source).split('\n')
  const segments = []
  let buffer = []
  let chars = 0
  let startLine = 1
  const flush = (endLine) => {
    if (buffer.length === 0) return
    segments.push({ text: buffer.join('\n'), startLine, endLine, continued: false })
    buffer = []
    chars = 0
  }
  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1
    const line = lines[index]
    const numbered = `${lineNumber}: ${line}`
    const size = numbered.length + 1
    if (size > maxChars) {
      flush(lineNumber - 1)
      let offset = 0
      let part = 0
      while (offset < numbered.length) {
        const piece = numbered.slice(offset, offset + maxChars)
        segments.push({ text: piece, startLine: lineNumber, endLine: lineNumber, continued: part > 0 })
        offset += maxChars
        part += 1
      }
      startLine = lineNumber + 1
      continue
    }
    if (buffer.length > 0 && chars + size > maxChars) {
      flush(lineNumber - 1)
      startLine = lineNumber
    }
    buffer.push(numbered)
    chars += size
  }
  flush(lines.length)
  return segments
}

export { HUNK_RE, excerpt }

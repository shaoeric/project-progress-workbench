/**
 * Host half of the project progress workbench.
 *
 * Owns the durable project/report domain, the fetch-plus-analysis run engine,
 * authenticated same-origin routes consumed by the Web panel, and the
 * DeepSeek credential. No repository code or test is executed.
 */

import { randomUUID } from 'node:crypto'

import {
  GitError,
  InputError,
  analysisRef,
  buildEvidenceChunks,
  classifyPath,
  cleanErrorMessage,
  collectWeekFacts,
  fetchTrackedBranch,
  readCommitTimeWindow,
  validateAbsolutePath,
  validateBranchName,
  validateRemoteUrl,
  validateRepository,
  validateSshHost,
} from './lib/git.js'
import {
  ANALYZER_VERSION,
  AnalysisError,
  analyzeRepository,
  normalizeEndpoint,
  testDeepSeek,
} from './lib/analysis.js'
import { DEFAULT_TIMEZONE, isValidTimeZone, normalizeTimeZone, startOfWeek } from './lib/time.js'

const DOMAIN_NAME = 'project_progress_workbench'
const CREDENTIAL_KEY = 'project-progress-workbench/deepseek'
const STATE_PATH = '/api/project-progress.state'
const ACTION_PATH = '/api/project-progress.action'
const MAX_PROJECTS = 100
const MAX_REPOS_PER_PROJECT = 20

const DEFAULTS = {
  timezone: DEFAULT_TIMEZONE,
  deepseekBaseUrl: 'https://api.deepseek.com',
  deepseekModel: 'deepseek-chat',
  maxChunksPerRepo: 200,
  maxChunkChars: 70000,
  maxFilePatchChars: 4000000,
  maxAnalyzedFiles: 500,
  maxCommits: 500,
  maxObjectBytes: 16 * 1024 * 1024,
  requestTimeoutMs: 120000,
  fetchTimeoutMs: 90000,
}

export function resolveConfig(raw) {
  const input = raw && typeof raw === 'object' ? raw : {}
  const bounded = (key, fallback, min, max) => {
    const value = Number(input[key])
    return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.floor(value))) : fallback
  }
  return {
    timezone: normalizeTimeZone(input.timezone, DEFAULTS.timezone),
    deepseekBaseUrl: typeof input.deepseekBaseUrl === 'string' && input.deepseekBaseUrl.trim() ? input.deepseekBaseUrl.trim() : DEFAULTS.deepseekBaseUrl,
    deepseekModel: typeof input.deepseekModel === 'string' && input.deepseekModel.trim() ? input.deepseekModel.trim() : DEFAULTS.deepseekModel,
    maxChunksPerRepo: bounded('maxChunksPerRepo', DEFAULTS.maxChunksPerRepo, 200, 500),
    maxChunkChars: bounded('maxChunkChars', DEFAULTS.maxChunkChars, 12000, 180000),
    maxFilePatchChars: bounded('maxFilePatchChars', DEFAULTS.maxFilePatchChars, 200000, 20000000),
    maxAnalyzedFiles: bounded('maxAnalyzedFiles', DEFAULTS.maxAnalyzedFiles, 1, 500),
    maxCommits: bounded('maxCommits', DEFAULTS.maxCommits, 10, 3000),
    maxObjectBytes: bounded('maxObjectBytes', DEFAULTS.maxObjectBytes, 100000, 64000000),
    requestTimeoutMs: bounded('requestTimeoutMs', DEFAULTS.requestTimeoutMs, 10000, 600000),
    fetchTimeoutMs: bounded('fetchTimeoutMs', DEFAULTS.fetchTimeoutMs, 5000, 300000),
  }
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function nowIso() {
  return new Date().toISOString()
}

function emptyState() {
  return { version: 1, projects: {}, runs: {}, reports: {}, successful: {} }
}

function normalizeStoredState(value) {
  if (!isObject(value)) return emptyState()
  return {
    version: 1,
    projects: isObject(value.projects) ? value.projects : {},
    runs: isObject(value.runs) ? value.runs : {},
    reports: isObject(value.reports) ? value.reports : {},
    successful: isObject(value.successful) ? value.successful : {},
  }
}

function storedStateSpec() {
  return {
    name: DOMAIN_NAME,
    version: 1,
    tables: {},
    global: {
      initial: emptyState(),
      schema: { parse(value) { return normalizeStoredState(value) } },
    },
  }
}

export function resolveTimeZoneForProject(project, config) {
  return normalizeTimeZone(project?.timezone || config.timezone, config.timezone)
}

function remoteName(remoteUrl, branch) {
  let candidate = ''
  try {
    if (/^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(remoteUrl)) {
      const parsed = new URL(remoteUrl)
      candidate = decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() || '')
    } else {
      candidate = remoteUrl.split(':').pop()?.split('/').filter(Boolean).pop() || ''
    }
  } catch {}
  candidate = candidate.replace(/\.git$/i, '').replace(/[^A-Za-z0-9._\-\u4e00-\u9fff]+/g, '-').replace(/^-+|-+$/g, '')
  return (candidate || branch || 'repository').slice(0, 80)
}

function normalizeRepoInput(raw, previous) {
  if (!isObject(raw)) throw new InputError('仓库信息格式不正确。')
  const remoteUrl = validateRemoteUrl(raw.remoteUrl)
  const branch = validateBranchName(raw.branch)
  const loc = isObject(raw.location) ? raw.location : {}
  const kind = loc.kind === 'ssh' ? 'ssh' : 'local'
  const path = validateAbsolutePath(loc.path)
  let host = null
  let port = null
  if (kind === 'ssh') {
    host = validateSshHost(loc.host)
    if (loc.port !== null && loc.port !== undefined && loc.port !== '') {
      port = Number(loc.port)
      if (!Number.isInteger(port) || port < 1 || port > 65535) throw new InputError('SSH 端口必须在 1–65535 之间。', 'port')
    }
  }
  const rawName = typeof raw.name === 'string' ? raw.name.trim() : ''
  const name = (rawName || previous?.name || remoteName(remoteUrl, branch)).slice(0, 120)
  if (!name) throw new InputError('请填写仓库名称。', 'name')
  return {
    id: previous?.id ?? (typeof raw.id === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(raw.id) ? raw.id : randomUUID()),
    name,
    remoteUrl,
    branch,
    location: kind === 'ssh' ? { kind, host, port, path } : { kind, path },
    createdAt: previous?.createdAt ?? nowIso(),
    updatedAt: nowIso(),
  }
}

function validateUniqueRepos(repos) {
  const seen = new Set()
  for (const repo of repos) {
    const key = JSON.stringify([repo.location.kind, repo.location.host ?? '', repo.location.port ?? '', repo.location.path, repo.remoteUrl, repo.branch])
    if (seen.has(key)) throw new InputError(`仓库「${repo.name}」重复了相同的地址、路径和分支。`, 'repositories')
    seen.add(key)
  }
}

function normalizeRepos(rawRepos, previousRepos = []) {
  if (!Array.isArray(rawRepos) || rawRepos.length === 0) throw new InputError('一个项目至少需要一个仓库。', 'repositories')
  if (rawRepos.length > MAX_REPOS_PER_PROJECT) throw new InputError(`一个项目最多 ${MAX_REPOS_PER_PROJECT} 个仓库。`, 'repositories')
  const prev = new Map(previousRepos.map((repo) => [repo.id, repo]))
  const usedIds = new Set()
  const repos = rawRepos.map((raw) => {
    const oldId = typeof raw?.id === 'string' && prev.has(raw.id) ? raw.id : null
    const candidate = oldId ? raw : { ...(isObject(raw) ? raw : {}), id: undefined }
    const repo = normalizeRepoInput(candidate, oldId ? prev.get(oldId) : undefined)
    if (repo.id === oldId) usedIds.add(repo.id)
    return repo
  })
  validateUniqueRepos(repos)
  return repos
}

function projectName(raw) {
  if (typeof raw !== 'string' || !raw.trim()) throw new InputError('请填写项目名称。', 'name')
  const name = raw.trim()
  if (name.length > 100) throw new InputError('项目名称过长。', 'name')
  return name
}

function repoById(state, projectId, repoId) {
  const project = state.projects[projectId]
  if (!project) return null
  return (project.repositories ?? []).find((repo) => repo.id === repoId) ?? null
}

function activeRun(state, projectId) {
  return Object.values(state.runs)
    .filter((run) => run.projectId === projectId && run.status === 'running')
    .sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)))[0] ?? null
}

function latestRun(state, projectId) {
  return Object.values(state.runs)
    .filter((run) => run.projectId === projectId)
    .sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)))[0] ?? null
}

function cleanPublicReport(report) {
  if (!report) return null
  return report
}

function summarizeProject(state, project) {
  const run = activeRun(state, project.id)
  const last = latestRun(state, project.id)
  let analyzed = 0
  let limited = 0
  let failed = 0
  for (const repo of project.repositories ?? []) {
    const report = state.reports[repo.id]
    if (!report) continue
    if (['complete', 'limited', 'no_reviewable_code'].includes(report.analysisStatus)) {
      analyzed += 1
      if (report.analysisStatus === 'limited') limited += 1
    } else if (report.analysisStatus === 'failed' || report.analysisStatus === 'needs_key') failed += 1
  }
  return {
    id: project.id,
    name: project.name,
    repoCount: project.repositories.length,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    active: Boolean(run),
    lastRunStatus: last?.status ?? null,
    lastRunAt: last?.finishedAt ?? last?.startedAt ?? null,
    analyzedRepos: analyzed,
    limitedRepos: limited,
    failedRepos: failed,
  }
}

function publicState(state, projectId, config, keyInfo, storageError) {
  const projects = Object.values(state.projects)
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
    .map((project) => summarizeProject(state, project))
  let selected = projectId && state.projects[projectId] ? state.projects[projectId] : null
  if (!selected && projects.length > 0) selected = state.projects[projects[0].id]
  let detail = null
  if (selected) {
    const run = latestRun(state, selected.id)
    const active = activeRun(state, selected.id)
    detail = {
      ...selected,
      latestRun: run,
      activeRun: active,
      repositories: selected.repositories.map((repo) => {
        const current = state.reports[repo.id] ?? null
        const previous = state.successful[repo.id] ?? null
        return {
          ...repo,
          report: cleanPublicReport(current),
          staleAnalysis: current?.analysis ? null : previous && previous.headSha !== current?.headSha ? cleanPublicReport(previous) : null,
        }
      }),
    }
  }
  return {
    ok: true,
    generatedAt: nowIso(),
    projects,
    project: detail,
    config: {
      timezone: config.timezone,
      deepseekBaseUrl: config.deepseekBaseUrl,
      deepseekModel: config.deepseekModel,
      maxChunksPerRepo: config.maxChunksPerRepo,
      maxChunkChars: config.maxChunkChars,
      maxAnalyzedFiles: config.maxAnalyzedFiles,
      maxCommits: config.maxCommits,
    },
    keyConfigured: Boolean(keyInfo?.configured),
    keySource: keyInfo?.source ?? null,
    storageError: storageError ?? null,
  }
}

function responseJson(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

function sameOrigin(request) {
  const origin = request.headers.get('origin')
  if (origin) {
    try { if (new URL(origin).origin !== new URL(request.url).origin) return false } catch { return false }
  }
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin' && site !== 'none') return false
  return true
}

function errorPayload(error, fallback) {
  const input = error instanceof InputError
  const known = error instanceof GitError || error instanceof AnalysisError
  return {
    ok: false,
    code: error?.code ?? 'ERROR',
    error: input || known ? cleanErrorMessage(error?.message || fallback) : cleanErrorMessage(error?.message || fallback),
  }
}

// ---------------------------------------------------------------------------
// Plugin
// ---------------------------------------------------------------------------

export const inject = ['connection']

export function apply(ctx, rawConfig) {
  const config = resolveConfig(rawConfig)
  const logger = ctx.logger
  const logWarn = (message, error) => {
    try { logger?.warn?.(`[project-progress] ${cleanErrorMessage(message)}${error ? `: ${cleanErrorMessage(error?.message ?? error)}` : ''}`) } catch {}
  }

  let state = emptyState()
  let domain = null
  let domainOwned = false
  let storageError = null
  let storeReady = null
  let writeChain = Promise.resolve()
  let disposed = false
  const shutdown = new AbortController()
  const activeExecutions = new Set()

  const ensureStore = () => {
    if (storeReady !== null) return storeReady
    storeReady = (async () => {
      const storageDomain = ctx.get('storageDomain')
      if (!storageDomain || typeof storageDomain.open !== 'function') {
        storageError = 'DSH 存储服务不可用；项目和其他数据不会被假装保存。'
        return null
      }
      try {
        let opened
        try {
          opened = await storageDomain.open(storedStateSpec())
          domainOwned = true
        } catch (error) {
          if (String(error?.code ?? '') === 'already-open' || /already open/i.test(String(error))) {
            opened = storageDomain.get?.(DOMAIN_NAME)
            domainOwned = false
          }
          if (!opened) throw error
        }
        domain = opened
        state = normalizeStoredState(opened.global.get())
        let interrupted = false
        const stamp = nowIso()
        for (const run of Object.values(state.runs)) {
          if (run.status !== 'running') continue
          run.status = 'failed'
          run.finishedAt = stamp
          run.interrupted = true
          for (const entry of Object.values(run.repos ?? {})) {
            if (entry.status === 'running' || entry.status === 'queued') {
              entry.status = 'failed'
              entry.stage = 'interrupted'
              entry.error = 'Host 在此次刷新期间重启或重载，运行已中断。'
              entry.finishedAt = stamp
            }
          }
          interrupted = true
        }
        if (interrupted) await domain.global.set(state)
        storageError = null
        return domain
      } catch (error) {
        storageError = `无法打开工作台存储：${cleanErrorMessage(error?.message ?? error)}`
        logWarn('storage open failed', error)
        return null
      }
    })()
    return storeReady
  }

  const mutate = (change) => {
    const task = writeChain.then(async () => {
      const opened = await ensureStore()
      if (!opened) throw new InputError(storageError || '工作台存储不可用。')
      const draft = structuredClone(state)
      const result = await change(draft)
      // Keep the run history bounded without dropping current or last successful reports.
      const runs = Object.values(draft.runs).sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)))
      for (const old of runs.slice(80)) delete draft.runs[old.id]
      await opened.global.set(draft)
      state = draft
      storageError = null
      return result
    })
    writeChain = task.catch(() => {})
    return task
  }

  const readKey = async () => {
    const credentials = ctx.get('credentials')
    if (!credentials) return { key: null, configured: false, source: null }
    try {
      const stored = await credentials.readRecord(CREDENTIAL_KEY)
      if (stored?.kind === 'api-key' && typeof stored.key === 'string' && stored.key.length > 0) {
        return { key: stored.key, configured: true, source: 'stored' }
      }
    } catch (error) {
      logWarn('credential record read failed', error)
    }
    try {
      const env = await credentials.resolve('DEEPSEEK_API_KEY')
      if (env?.value) return { key: env.value, configured: true, source: 'env:DEEPSEEK_API_KEY' }
    } catch {}
    return { key: null, configured: false, source: null }
  }

  const requireKey = async () => {
    const info = await readKey()
    if (!info.key) throw new InputError('尚未配置 DeepSeek API key。请先在工作台设置中保存密钥。', 'apiKey')
    return info
  }

  let keyInfoCache = { configured: false, source: null, at: 0 }
  const currentKeyInfo = async () => {
    if (Date.now() - keyInfoCache.at < 1500) return keyInfoCache
    const info = await readKey()
    keyInfoCache = { configured: info.configured, source: info.source, at: Date.now() }
    return keyInfoCache
  }

  const readStateResponse = async (projectId) => {
    const opened = await ensureStore()
    if (!opened) return { ...publicState(state, projectId, config, await currentKeyInfo(), storageError), ok: false }
    return publicState(state, projectId, config, await currentKeyInfo(), storageError)
  }

  const ensureNoActiveRun = (draft, projectId) => {
    if (activeRun(draft, projectId)) throw new InputError('这个项目正在刷新；请等待完成后再修改项目或仓库。', 'active')
  }

  const saveSettings = async (input) => {
    const baseUrl = typeof input.baseUrl === 'string' ? input.baseUrl.trim() : config.deepseekBaseUrl
    const model = typeof input.model === 'string' ? input.model.trim() : config.deepseekModel
    const timezone = typeof input.timezone === 'string' ? input.timezone.trim() : config.timezone
    if (!isValidTimeZone(timezone)) throw new InputError('时区不是有效的 IANA 时区，例如 Asia/Shanghai。', 'timezone')
    if (!/^[A-Za-z0-9._:/-]{1,120}$/.test(model)) throw new InputError('DeepSeek 模型名不合法。', 'model')
    let normalizedUrl
    try { normalizedUrl = normalizeEndpoint(baseUrl) } catch (error) { throw new InputError(error.message, 'baseUrl') }
    const editor = ctx.get('configEditor')
    const entry = ctx.fiber?.entry ?? ctx.scope?.fiber?.entry
    if (!editor || typeof editor.edit !== 'function' || !entry) throw new InputError('当前 profile 无法写入插件配置；请在插件配置中修改时区和 DeepSeek 地址。', 'configEditor')
    await editor.edit(entry, (current) => ({
      ...current,
      timezone,
      deepseekBaseUrl: baseUrl,
      deepseekModel: model,
    }))
    return { ok: true, reloading: true, baseUrl: normalizedUrl, timezone, model }
  }

  const updateRunState = async (runId, edit) => {
    try {
      await mutate((draft) => {
        const run = draft.runs[runId]
        if (!run || run.status !== 'running') return
        edit(run, draft)
      })
    } catch (error) {
      if (!disposed) logWarn('run progress could not be persisted', error)
    }
  }

  const finishRun = async (runId) => {
    await mutate((draft) => {
      const run = draft.runs[runId]
      if (!run || run.status !== 'running') return
      const entries = Object.values(run.repos)
      for (const entry of entries) {
        if (!['done', 'no_changes', 'limited', 'failed', 'needs_key'].includes(entry.status)) {
          entry.status = 'failed'
          entry.stage = 'interrupted'
          entry.error = entry.error || '运行提前结束，这个仓库没有完成。'
          entry.finishedAt = entry.finishedAt || nowIso()
        }
      }
      const failed = entries.filter((entry) => entry.status === 'failed' || entry.status === 'needs_key')
      const good = entries.filter((entry) => ['done', 'no_changes', 'limited'].includes(entry.status))
      run.status = failed.length === 0 ? 'completed' : good.length > 0 ? 'partial' : 'failed'
      run.finishedAt = nowIso()
    })
  }

  const executeRepo = async ({ runId, projectId, repoId, weekStart, weekStartMs, runStartIso }) => {
    const snapshot = structuredClone(state)
    const project = snapshot.projects[projectId]
    const repo = project?.repositories.find((item) => item.id === repoId)
    if (!project || !repo) throw new InputError('项目或仓库已被移除。')
    const setStage = (stage, progress, extra = {}) => updateRunState(runId, (run) => {
      const entry = run.repos[repoId]
      if (!entry) return
      entry.status = 'running'
      entry.stage = stage
      entry.progress = progress
      entry.startedAt = entry.startedAt ?? nowIso()
      Object.assign(entry, extra)
    })
    await setStage('fetching', 8)
    try {
      await validateRepository(repo, { timeoutMs: config.fetchTimeoutMs, signal: shutdown.signal })
      const headSha = await fetchTrackedBranch(repo, analysisRef(repoId), {
        timeoutMs: config.fetchTimeoutMs,
        fetchTimeoutMs: config.fetchTimeoutMs,
        signal: shutdown.signal,
      })
      await setStage('facts', 20, { headSha })
      const { baseSha } = await readCommitTimeWindow(repo, headSha, weekStartMs, { timeoutMs: config.fetchTimeoutMs, signal: shutdown.signal })
      const previous = snapshot.reports[repoId] ?? null
      const previousHeadSha = previous?.headSha ?? snapshot.successful[repoId]?.headSha ?? null
      const facts = await collectWeekFacts(repo, {
        config,
        now: new Date(runStartIso),
        weekStartMs,
        headSha,
        baseSha,
        previousHeadSha,
        timezone: project.timezone || config.timezone,
        signal: shutdown.signal,
      })
      const factsReport = {
        id: `${runId}:${repoId}`,
        projectId,
        repoId,
        fetchedAt: facts.fetchedAt,
        weekStart: weekStart,
        windowEnd: facts.windowEnd,
        timezone: facts.timezone,
        baseSha: facts.baseSha,
        headSha: facts.headSha,
        previousHeadSha,
        historyRewritten: facts.historyRewritten,
        commits: facts.commits,
        commitTotal: facts.commitTotal,
        files: facts.files,
        coverage: facts.coverage,
        local: facts.local,
        analysisStatus: 'pending',
        analysis: null,
        analysisError: null,
        analyzedAt: null,
        analyzerVersion: ANALYZER_VERSION,
        requestedModel: config.deepseekModel,
      }
      await mutate((draft) => { draft.reports[repoId] = factsReport })
      await setStage('facts', 34, { headSha, baseSha })

      if (facts.commits.length === 0 && facts.files.length === 0) {
        const noChanges = {
          ...factsReport,
          analysisStatus: 'no_changes',
          analysis: null,
          analysisError: null,
          analyzedAt: nowIso(),
        }
        await mutate((draft) => { draft.reports[repoId] = noChanges })
        await updateRunState(runId, (run) => {
          const entry = run.repos[repoId]
          if (entry) { entry.status = 'no_changes'; entry.stage = 'done'; entry.progress = 100; entry.finishedAt = nowIso(); entry.headSha = headSha; entry.baseSha = baseSha }
        })
        return
      }

      const chunks = buildEvidenceChunks(facts, config)
      factsReport.coverage = {
        ...factsReport.coverage,
        plannedFiles: chunks.representedPaths.length,
        sentFiles: 0,
        ...(chunks.skippedAfterLimit.length > 0 ? { notSentByChunkLimit: chunks.skippedAfterLimit } : {}),
      }
      await mutate((draft) => {
        const current = draft.reports[repoId]
        if (current) current.coverage = factsReport.coverage
      })

      const cacheHit = previous && previous.headSha === headSha && previous.baseSha === baseSha
        && previous.weekStart === weekStart && previous.timezone === facts.timezone
        && previous.analysis && previous.requestedModel === config.deepseekModel
        && previous.analysis.analyzerVersion === ANALYZER_VERSION
      if (cacheHit) {
        const reused = {
          ...factsReport, analysisStatus: previous.analysisStatus, analysis: previous.analysis, analyzedAt: previous.analyzedAt, analysisError: null,
          coverage: { ...factsReport.coverage, sentFiles: previous.coverage?.sentFiles ?? chunks.representedPaths.length },
        }
        await mutate((draft) => {
          draft.reports[repoId] = reused
          draft.successful[repoId] = reused
        })
        await updateRunState(runId, (run) => {
          const entry = run.repos[repoId]
          if (entry) { entry.status = reused.analysisStatus === 'limited' ? 'limited' : 'done'; entry.stage = 'done'; entry.progress = 100; entry.reused = true; entry.finishedAt = nowIso() }
        })
        return
      }

      const key = await readKey()
      if (!key.key) {
        await mutate((draft) => {
          const current = draft.reports[repoId]
          if (current) { current.analysisStatus = 'needs_key'; current.analysisError = '未配置 DeepSeek API key，已保留 Git 事实但尚未进行模型分析。' }
        })
        await updateRunState(runId, (run) => {
          const entry = run.repos[repoId]
          if (entry) { entry.status = 'needs_key'; entry.stage = 'needs_key'; entry.progress = 40; entry.error = '未配置 DeepSeek API key'; entry.finishedAt = nowIso() }
        })
        return
      }

      await setStage('analysing', 45)
      let analysis
      try {
        analysis = await analyzeRepository({
          project, repo, facts, chunks, apiKey: key.key, config, signal: shutdown.signal,
          onProgress: ({ stage, chunk, total }) => {
            const base = stage === 'synthesizing' ? 82 : 45 + Math.round((chunk - 1) / Math.max(total, 1) * 35)
            void updateRunState(runId, (run) => {
              const entry = run.repos[repoId]
              if (entry) { entry.stage = stage; entry.progress = base; entry.chunk = chunk ?? null; entry.chunkTotal = total }
            })
          },
        })
      } catch (error) {
        const message = error instanceof AnalysisError ? cleanErrorMessage(error.message) : 'DeepSeek 分析失败。'
        await mutate((draft) => {
          const current = draft.reports[repoId]
          if (current) { current.analysisStatus = 'failed'; current.analysisError = message; current.analyzedAt = nowIso() }
        })
        await updateRunState(runId, (run) => {
          const entry = run.repos[repoId]
          if (entry) { entry.status = 'failed'; entry.stage = 'failed'; entry.error = message; entry.finishedAt = nowIso() }
        })
        return
      }
      const analyzedAt = nowIso()
      const analyzedStatus = analysis.status
      const finalReport = {
        ...factsReport,
        coverage: { ...factsReport.coverage, sentFiles: chunks.representedPaths.length },
        analysisStatus: analyzedStatus,
        analysis,
        analysisError: null,
        analyzedAt,
        requestedModel: config.deepseekModel,
        analyzerVersion: ANALYZER_VERSION,
      }
      delete finalReport.pending
      await mutate((draft) => {
        draft.reports[repoId] = finalReport
        draft.successful[repoId] = finalReport
      })
      await updateRunState(runId, (run) => {
        const entry = run.repos[repoId]
        if (entry) {
          entry.status = analyzedStatus === 'limited' || analyzedStatus === 'no_reviewable_code' ? 'limited' : 'done'
          entry.stage = 'done'; entry.progress = 100; entry.finishedAt = nowIso()
          entry.analysisStatus = analyzedStatus
        }
      })
    } catch (error) {
      const message = cleanErrorMessage(error?.message || '刷新失败。')
      await updateRunState(runId, (run) => {
        const entry = run.repos[repoId]
        if (entry) { entry.status = 'failed'; entry.stage = 'failed'; entry.progress = 0; entry.error = message; entry.finishedAt = nowIso() }
      })
      throw error
    }
  }

  const executeRun = async (runId) => {
    try {
      const runSnapshot = structuredClone(state)
      const run = runSnapshot.runs[runId]
      if (!run) return
      const project = runSnapshot.projects[run.projectId]
      if (!project) return
      const window = startOfWeek(new Date(run.startedAt), project.timezone || config.timezone)
      for (const repoId of run.targetRepoIds) {
        if (shutdown.signal.aborted) break
        try {
          await executeRepo({ runId, projectId: project.id, repoId, weekStart: window.weekStartIso, weekStartMs: window.startMs, runStartIso: run.startedAt })
        } catch (error) {
          logWarn(`repository refresh failed (${repoId})`, error)
        }
      }
      await finishRun(runId)
    } catch (error) {
      logWarn('refresh run failed', error)
      await updateRunState(runId, (run) => {
        run.error = cleanErrorMessage(error?.message || '刷新失败。')
      })
      await finishRun(runId)
    } finally {
      activeExecutions.delete(runId)
    }
  }

  const startRefresh = async (projectId, repoIds) => {
    const result = await mutate((draft) => {
      const project = draft.projects[projectId]
      if (!project) throw new InputError('项目不存在。', 'projectId')
      const existing = activeRun(draft, projectId)
      if (existing) return { runId: existing.id, existing: true }
      let targets = project.repositories.map((repo) => repo.id)
      if (Array.isArray(repoIds) && repoIds.length > 0) {
        const allowed = new Set(targets)
        if (repoIds.some((id) => !allowed.has(id))) throw new InputError('待刷新仓库不属于这个项目。', 'repoIds')
        targets = repoIds
      }
      const id = randomUUID()
      const startedAt = nowIso()
      draft.runs[id] = {
        id,
        projectId,
        startedAt,
        finishedAt: null,
        status: 'running',
        targetRepoIds: targets,
        repos: Object.fromEntries(targets.map((repoId) => [repoId, {
          repoId, status: 'queued', stage: 'queued', progress: 0, error: null,
          startedAt: null, finishedAt: null,
        }])),
      }
      return { runId: id, existing: false }
    })
    if (!result.existing) {
      activeExecutions.add(result.runId)
      queueMicrotask(() => { void executeRun(result.runId) })
    }
    return result
  }

  const handleAction = async (request) => {
    if (!sameOrigin(request)) return responseJson({ ok: false, code: 'ORIGIN', error: '跨源请求被拒绝。' }, 403)
    let body
    try {
      const length = Number(request.headers.get('content-length') || 0)
      if (length > 2 * 1024 * 1024) return responseJson({ ok: false, code: 'TOO_LARGE', error: '请求过大。' }, 413)
      body = await request.json()
    } catch {
      return responseJson({ ok: false, code: 'BAD_JSON', error: '请求不是有效 JSON。' }, 400)
    }
    if (!isObject(body) || typeof body.action !== 'string') return responseJson({ ok: false, code: 'BAD_ACTION', error: '缺少 action。' }, 400)
    try {
      await ensureStore()
      if (!domain) throw new InputError(storageError || '工作台存储不可用。')
      let result = { ok: true }
      switch (body.action) {
        case 'project.create': {
          const name = projectName(body.name)
          const repositories = normalizeRepos(body.repositories)
          const id = randomUUID()
          const stamp = nowIso()
          await mutate((draft) => {
            if (Object.keys(draft.projects).length >= MAX_PROJECTS) throw new InputError(`最多保存 ${MAX_PROJECTS} 个项目。`)
            draft.projects[id] = { id, name, createdAt: stamp, updatedAt: stamp, repositories }
          })
          result = { ok: true, projectId: id }
          break
        }
        case 'project.update': {
          const id = String(body.projectId || '')
          const name = projectName(body.name)
          const repositories = normalizeRepos(body.repositories, state.projects[id]?.repositories ?? [])
          await mutate((draft) => {
            const project = draft.projects[id]
            if (!project) throw new InputError('项目不存在。')
            ensureNoActiveRun(draft, id)
            const before = new Set(project.repositories.map((repo) => repo.id))
            project.name = name
            project.repositories = repositories
            project.updatedAt = nowIso()
            const keep = new Set(repositories.map((repo) => repo.id))
            for (const repoId of before) {
              if (!keep.has(repoId)) { delete draft.reports[repoId]; delete draft.successful[repoId] }
            }
          })
          result = { ok: true, projectId: id }
          break
        }
        case 'project.delete': {
          const id = String(body.projectId || '')
          await mutate((draft) => {
            const project = draft.projects[id]
            if (!project) throw new InputError('项目不存在。')
            ensureNoActiveRun(draft, id)
            for (const repo of project.repositories) { delete draft.reports[repo.id]; delete draft.successful[repo.id] }
            for (const [runId, run] of Object.entries(draft.runs)) if (run.projectId === id) delete draft.runs[runId]
            delete draft.projects[id]
          })
          result = { ok: true }
          break
        }
        case 'refresh.start': {
          const projectId = String(body.projectId || '')
          const started = await startRefresh(projectId, Array.isArray(body.repoIds) ? body.repoIds.map(String) : undefined)
          result = { ok: true, ...started, projectId }
          break
        }
        case 'settings.save': {
          result = await saveSettings(body)
          break
        }
        case 'key.save': {
          const credentials = ctx.get('credentials')
          if (!credentials) throw new InputError('DSH 凭据服务不可用。', 'credentials')
          const key = typeof body.apiKey === 'string' ? body.apiKey.trim() : ''
          if (key.length < 8 || key.length > 500 || /[\s\u0000-\u001f]/.test(key)) throw new InputError('DeepSeek API key 格式不正确。', 'apiKey')
          await credentials.modifyRecord(CREDENTIAL_KEY, async () => ({ kind: 'api-key', key }))
          keyInfoCache = { configured: true, source: 'stored', at: Date.now() }
          result = { ok: true }
          break
        }
        case 'key.clear': {
          const credentials = ctx.get('credentials')
          if (!credentials) throw new InputError('DSH 凭据服务不可用。', 'credentials')
          await credentials.deleteRecord(CREDENTIAL_KEY)
          keyInfoCache = { configured: false, source: null, at: 0 }
          result = { ok: true }
          break
        }
        case 'key.test': {
          const info = await requireKey()
          const test = await testDeepSeek({
            baseUrl: config.deepseekBaseUrl,
            model: config.deepseekModel,
            apiKey: info.key,
            timeoutMs: Math.min(config.requestTimeoutMs, 45000),
            signal: shutdown.signal,
          })
          result = { ok: true, ...test }
          break
        }
        default:
          return responseJson({ ok: false, code: 'UNKNOWN_ACTION', error: '未知操作。' }, 400)
      }
      const projectId = typeof body.projectId === 'string' ? body.projectId : result.projectId
      const snapshot = await readStateResponse(projectId)
      return responseJson({ ...snapshot, result })
    } catch (error) {
      if (!(error instanceof InputError)) logWarn(`action ${body.action} failed`, error)
      const payload = errorPayload(error, '操作失败。')
      const status = error instanceof InputError ? 400 : error instanceof AnalysisError && error.code === 'AUTH' ? 400 : 500
      return responseJson(payload, status)
    }
  }

  // Connection's authenticated Fetch channel gets the admitted DSH peer and
  // same-origin policy instead of exposing an anonymous raw HTTP endpoint.
  ctx.effect(() => ctx.connection.fetch.register({
    path: STATE_PATH,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: async (request) => {
      try {
        if (!sameOrigin(request)) return responseJson({ ok: false, code: 'ORIGIN', error: '跨源请求被拒绝。' }, 403)
        let projectId = null
        try { projectId = new URL(request.url).searchParams.get('projectId') } catch {}
        return responseJson(await readStateResponse(projectId))
      } catch (error) {
        logWarn('state request failed', error)
        return responseJson({ ok: false, error: cleanErrorMessage(error?.message || '读取状态失败。') }, 500)
      }
    },
  }), 'project-progress: state route')

  ctx.effect(() => ctx.connection.fetch.register({
    path: ACTION_PATH,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: handleAction,
  }), 'project-progress: action route')

  ctx.effect(() => {
    void ensureStore()
    return async () => {
      disposed = true
      shutdown.abort()
      for (const running of [...activeExecutions]) {
        try { await Promise.race([writeChain, new Promise((resolve) => setTimeout(resolve, 2000))]) } catch {}
        activeExecutions.delete(running)
      }
      if (domain && domainOwned) {
        try { await domain.close?.() } catch {}
      }
    }
  }, 'project-progress: storage and runs')
}

export const __test = {
  normalizeRepoInput,
  normalizeRepos,
  normalizeStoredState,
  summarizeProject,
  cleanPublicReport,
}

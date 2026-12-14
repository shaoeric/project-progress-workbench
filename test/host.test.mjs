import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import http from 'node:http'

import { apply } from '../index.js'
import { startOfWeek } from '../lib/time.js'

function git(cwd, args, env = {}) {
  return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env: { ...process.env, ...env } })
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function makeApp() {
  let stored = null
  let cleanups = []
  const routes = new Map()
  let credentialRecord = null
  let editedConfig = null
  const services = {
    storageDomain: {
      async open(spec) {
        if (stored === null) stored = structuredClone(spec.global.initial)
        return {
          global: {
            get: () => structuredClone(stored),
            set: async (value) => { stored = structuredClone(value) },
          },
          async close() {},
        }
      },
    },
    credentials: {
      async readRecord() { return credentialRecord },
      async modifyRecord(_key, mutate) {
        credentialRecord = await mutate(credentialRecord)
        return credentialRecord
      },
      async deleteRecord() { credentialRecord = null },
      async resolve() { return undefined },
    },
    configEditor: {
      async edit(_entry, change) {
        editedConfig = change({ timezone: 'UTC', deepseekBaseUrl: 'https://old.example', deepseekModel: 'old-model' })
      },
    },
  }
  const ctx = {
    get(name) { return services[name] },
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') cleanups.push(dispose)
      return dispose
    },
    connection: {
      fetch: {
        register(route) {
          routes.set(route.path, route)
          return () => routes.delete(route.path)
        },
      },
    },
    logger: { warn() {} },
    fiber: { entry: { id: 'test' } },
  }
  return {
    ctx,
    routes,
    setKey(value) { credentialRecord = value ? { kind: 'api-key', key: value } : null },
    get stored() { return stored },
    get editedConfig() { return editedConfig },
    async dispose() { for (const cleanup of cleanups.splice(0)) await cleanup() },
  }
}

async function postAction(routes, action, fields) {
  const route = routes.get('/api/project-progress.action')
  const response = await route.fetch(new Request('http://dsh.local/api/project-progress.action', {
    method: 'POST',
    headers: { origin: 'http://dsh.local', 'content-type': 'application/json' },
    body: JSON.stringify({ action, ...fields }),
  }))
  return { status: response.status, body: await response.json() }
}

async function getState(routes, projectId) {
  const route = routes.get('/api/project-progress.state')
  const url = `http://dsh.local/api/project-progress.state${projectId ? `?projectId=${projectId}` : ''}`
  const response = await route.fetch(new Request(url))
  return { status: response.status, body: await response.json() }
}

async function waitForFinish(routes, projectId) {
  const deadline = Date.now() + 20000
  while (Date.now() < deadline) {
    const { body } = await getState(routes, projectId)
    if (body.project?.latestRun && body.project.latestRun.status !== 'running' && !body.project.activeRun) return body
    await wait(80)
  }
  throw new Error('run did not finish')
}

test('Host lifecycle creates, fetches, analyzes, caches, and exposes no key', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'ppw-host-'))
  const remote = path.join(root, 'remote.git')
  const work = path.join(root, 'work')
  mkdirSync(remote); mkdirSync(work)
  try {
    git(remote, ['init', '-q', '--bare'])
    git(work, ['init', '-q', '-b', 'main'])
    git(work, ['config', 'user.name', 'Tester'])
    git(work, ['config', 'user.email', 'test@example.com'])
    const now = new Date()
    const week = startOfWeek(now, 'Asia/Shanghai')
    const baseIso = new Date(week.startMs - 2 * 86400000).toISOString()
    const featureIso = new Date(Math.min(now.getTime() - 60000, week.startMs + 3600000)).toISOString()
    writeFileSync(path.join(work, 'app.js'), 'export function real() { return 1 }\n')
    git(work, ['add', '.'])
    git(work, ['commit', '-qm', 'chore: base'], { GIT_AUTHOR_DATE: baseIso, GIT_COMMITTER_DATE: baseIso })
    writeFileSync(path.join(work, 'app.js'), 'function fake(){ return [] }\nexport { fake }\n')
    git(work, ['add', '.'])
    git(work, ['commit', '-qm', 'feat(api): pretend endpoint'], { GIT_AUTHOR_DATE: featureIso, GIT_COMMITTER_DATE: featureIso })
    git(work, ['remote', 'add', 'origin', remote])
    git(work, ['push', '-q', 'origin', 'main'])
    writeFileSync(path.join(work, 'local-only.txt'), 'not committed\n')
    const beforeStatus = git(work, ['status', '--porcelain=v1'])
    const beforeHead = git(work, ['rev-parse', 'HEAD']).trim()

    const requests = []
    const ds = http.createServer((req, res) => {
      let raw = ''
      req.on('data', (chunk) => { raw += chunk })
      req.on('end', () => {
        const payload = JSON.parse(raw)
        requests.push(payload)
        const synthesis = payload.messages?.[0]?.content?.includes('仓库级去重')
        const content = synthesis
          ? {
              verdict: 'slow', verdictSummary: '有接口改动，但占位实现让本周推进偏慢。',
              interfaces: [{ sources: ['c1-i1'], name: 'GET /api/fake', change: 'added', feature: '声明返回列表，实际为空占位。' }],
              fixes: [],
              risks: [{ sources: ['c1-r1'], issue: '接口不读数据源。', impact: '调用方会误判查询成功。', severity: 'high' }],
            }
          : {
              interfaces: [{ name: 'GET /api/fake', change: 'added', feature: '声明返回列表，实际为空占位。', evidence: [{ path: 'app.js', startLine: 1, endLine: 1, quote: 'function fake(){ return [] }' }], confidence: 0.9 }],
              fixes: [],
              risks: [{ issue: '接口不读数据源。', impact: '调用方会误判查询成功。', severity: 'high', category: 'data', evidence: [{ path: 'app.js', startLine: 1, endLine: 1, quote: 'function fake(){ return [] }' }], confidence: 0.9 }],
            }
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ model: 'mock-ds', choices: [{ message: { content: JSON.stringify(content) } }], usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } }))
      })
    })
    await new Promise((resolve) => ds.listen(0, '127.0.0.1', resolve))
    const { port } = ds.address()
    const app = makeApp()
    app.setKey('secret-test-key')
    apply(app.ctx, {
      timezone: 'Asia/Shanghai',
      deepseekBaseUrl: `http://127.0.0.1:${port}`,
      deepseekModel: 'mock-model',
      maxChunksPerRepo: 2,
      maxChunkChars: 20000,
      requestTimeoutMs: 10000,
      fetchTimeoutMs: 10000,
    })
    try {
      const repo = {
        name: 'demo', remoteUrl: `file://${remote}`, branch: 'main',
        location: { kind: 'local', path: work },
      }
      const created = await postAction(app.routes, 'project.create', { name: 'Demo project', repositories: [repo] })
      assert.equal(created.status, 200)
      const projectId = created.body.result.projectId
      const started = await postAction(app.routes, 'refresh.start', { projectId })
      assert.equal(started.status, 200)
      const finished = await waitForFinish(app.routes, projectId)
      assert.equal(finished.project.latestRun.status, 'completed')
      const report = finished.project.repositories[0].report
      assert.equal(report.analysisStatus, 'complete')
      assert.equal(report.commits.length, 1)
      assert.equal(report.commits[0].subject, 'feat(api): pretend endpoint')
      assert.equal(report.analysis.verdict, 'slow')
      assert.equal(report.analysis.interfaces[0].name, 'GET /api/fake')
      assert.equal(report.analysis.interfaces[0].evidence[0].quoteVerified, true)
      assert.equal(report.analysis.risks[0].severity, 'high')
      assert.equal(report.coverage.totalFiles, 1)
      assert.equal(report.coverage.sentFiles, 1)
      assert.equal(report.local.dirtyCount, 1)
      assert.equal(requests.length, 2)
      assert.equal(git(work, ['rev-parse', 'HEAD']).trim(), beforeHead)
      assert.equal(git(work, ['symbolic-ref', '--short', 'HEAD']).trim(), 'main')
      assert.equal(git(work, ['status', '--porcelain=v1']), beforeStatus)
      assert.equal(JSON.stringify(finished).includes('secret-test-key'), false)
      assert.equal(JSON.stringify(app.stored).includes('secret-test-key'), false)

      const second = await postAction(app.routes, 'refresh.start', { projectId })
      assert.equal(second.status, 200)
      const cached = await waitForFinish(app.routes, projectId)
      assert.equal(cached.project.latestRun.status, 'completed')
      assert.equal(cached.project.latestRun.repos[Object.keys(cached.project.latestRun.repos)[0]].reused, true)
      assert.equal(requests.length, 2, 'unchanged head must not call DS again')

      const settings = await postAction(app.routes, 'settings.save', {
        baseUrl: 'https://api.deepseek.com', model: 'new-model', timezone: 'Asia/Hong_Kong',
      })
      assert.equal(settings.status, 200)
      assert.equal(settings.body.result.reloading, true)
      assert.deepEqual(app.editedConfig, { timezone: 'Asia/Hong_Kong', deepseekBaseUrl: 'https://api.deepseek.com', deepseekModel: 'new-model' })

      const bad = await postAction(app.routes, 'project.create', { name: 'Bad', repositories: [{ ...repo, remoteUrl: 'https://u:p@example.com/x.git' }] })
      assert.equal(bad.status, 400)
      assert.equal(bad.body.ok, false)
      const cross = await postAction(app.routes, 'project.delete', { projectId })
      assert.equal(cross.status, 200)

      git(work, ['branch', 'review', beforeHead])
      git(work, ['push', '-q', 'origin', 'review'])
      const multi = await postAction(app.routes, 'project.create', {
        name: 'Two repositories',
        repositories: [repo, { ...repo, name: 'review-branch', branch: 'review' }],
      })
      assert.equal(multi.status, 200)
      const multiId = multi.body.result.projectId
      const multiRun = await postAction(app.routes, 'refresh.start', { projectId: multiId })
      assert.equal(multiRun.status, 200)
      const multiFinished = await waitForFinish(app.routes, multiId)
      assert.equal(multiFinished.project.repositories.length, 2)
      assert.equal(multiFinished.project.latestRun.status, 'completed')
      assert.deepEqual(multiFinished.project.repositories.map((item) => item.report.analysisStatus), ['complete', 'complete'])
      assert.equal(requests.length, 6, 'both repositories were individually analyzed')

      const badPath = await postAction(app.routes, 'project.create', {
        name: 'Missing checkout',
        repositories: [{ ...repo, name: 'missing', location: { kind: 'local', path: path.join(root, 'not-here') } }],
      })
      assert.equal(badPath.status, 200)
      const badId = badPath.body.result.projectId
      await postAction(app.routes, 'refresh.start', { projectId: badId })
      const badFinished = await waitForFinish(app.routes, badId)
      assert.equal(badFinished.project.latestRun.status, 'failed')
      assert.equal(badFinished.project.repositories[0].report, null)
      assert.equal(Object.values(badFinished.project.latestRun.repos)[0].status, 'failed')
      assert.ok(Object.values(badFinished.project.latestRun.repos)[0].error.length > 10)
      assert.equal(requests.length, 6, 'a checkout failure never calls DeepSeek')

      const crossSite = await app.routes.get('/api/project-progress.action').fetch(new Request('http://dsh.local/api/project-progress.action', {
        method: 'POST',
        headers: { origin: 'http://evil.example', 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'project.delete', projectId: multiId }),
      }))
      assert.equal(crossSite.status, 403)
      assert.ok(app.stored.projects[multiId], 'a cross-origin write is refused before mutation')
    } finally {
      await app.dispose()
      await new Promise((resolve) => ds.close(resolve))
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

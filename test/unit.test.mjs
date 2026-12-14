import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import http from 'node:http'

import { startOfWeek } from '../lib/time.js'
import {
  InputError,
  buildEvidenceChunks,
  classifyPath,
  collectWeekFacts,
  fetchTrackedBranch,
  redactSecrets,
  validateBranchName,
  validateRemoteUrl,
} from '../lib/git.js'
import {
  normalizeChunkOutput,
  normalizeEndpoint,
  normalizeSynthesisOutput,
  analyzeRepository,
} from '../lib/analysis.js'

function git(cwd, args, env = {}) {
  return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env: { ...process.env, ...env } })
}

function commit(cwd, message, iso) {
  git(cwd, ['add', '.'])
  git(cwd, ['commit', '-qm', message], {
    GIT_AUTHOR_DATE: iso,
    GIT_COMMITTER_DATE: iso,
  })
}

test('Monday boundary is computed in the configured zone', () => {
  const monday = startOfWeek(new Date('2026-12-14T00:30:00+08:00'), 'Asia/Shanghai')
  assert.equal(monday.start.toISOString(), '2026-12-13T16:00:00.000Z')
  const sunday = startOfWeek(new Date('2026-12-13T23:59:59+08:00'), 'Asia/Shanghai')
  assert.equal(sunday.start.toISOString(), '2026-12-06T16:00:00.000Z')
  const ny = startOfWeek(new Date('2026-03-08T12:00:00-04:00'), 'America/New_York')
  assert.equal(ny.start.toISOString(), '2026-03-02T05:00:00.000Z')
  assert.equal(startOfWeek(new Date('2026-12-14T00:00:00Z'), 'Bad/Zone').start.toISOString(), '2026-12-13T16:00:00.000Z')
})

test('remote and branch validation reject argv injection and embedded credentials', () => {
  assert.equal(validateRemoteUrl('git@example.com:team/app.git'), 'git@example.com:team/app.git')
  assert.equal(validateRemoteUrl('https://example.com/team/app.git'), 'https://example.com/team/app.git')
  assert.equal(validateBranchName('main'), 'main')
  for (const bad of ['--upload-pack=x', 'ext::sh -c pwn', 'https://user:token@example.com/a.git', 'ftp://example.com/a.git', 'https://example.com/a?token=x']) {
    assert.throws(() => validateRemoteUrl(bad), InputError)
  }
  assert.equal(validateRemoteUrl('http://example.com/a.git'), 'http://example.com/a.git')
  assert.throws(() => validateBranchName('../bad'), InputError)
})

test('secret paths are omitted and credential shapes are redacted before analysis', () => {
  assert.equal(classifyPath('.env.production').analyzable, false)
  assert.equal(classifyPath('config/service-account-prod.json').category, 'sensitive')
  assert.equal(classifyPath('keys/server.pem').category, 'sensitive')
  assert.equal(classifyPath('secrets/production.json').category, 'sensitive')
  assert.equal(classifyPath('src/secrets.ts').category, 'code')
  assert.equal(classifyPath('src/user.ts').category, 'code')
  const redacted = redactSecrets('const apiKey = "sk-1234567890abcdefghijklmnop"; url=https://user:pass@example.com/x')
  assert.equal(redacted.includes('1234567890abcdef'), false)
  assert.equal(redacted.includes('user:pass'), false)
  assert.match(redacted, /\[REDACTED\]/)
  assert.match(redacted, /\[REDACTED\]@example\.com/)
})

test('weekly facts use commits newly reachable from the Monday base, not author dates', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'ppw-git-'))
  try {
    const work = path.join(root, 'work')
    mkdirSync(work)
    git(work, ['init', '-q', '-b', 'main'])
    git(work, ['config', 'user.name', 'Tester'])
    git(work, ['config', 'user.email', 'test@example.com'])
    const week = startOfWeek(new Date('2026-12-16T12:00:00+08:00'), 'Asia/Shanghai')
    const baseIso = '2026-12-10T10:00:00+08:00'
    const featureIso = '2026-12-14T09:00:00+08:00'
    writeFileSync(path.join(work, 'app.js'), 'export function real() { return 1 }\n')
    commit(work, 'chore: base', baseIso)
    const base = git(work, ['rev-parse', 'HEAD']).trim()
    writeFileSync(path.join(work, 'app.js'), 'export function fake() { return [] }\n')
    mkdirSync(path.join(work, 'docs'))
    writeFileSync(path.join(work, 'docs', 'feature.md'), '# Feature\n')
    commit(work, 'feat(api): pretend endpoint', featureIso)
    const head = git(work, ['rev-parse', 'HEAD']).trim()
    const repo = { remoteUrl: 'https://example.com/team/app.git', branch: 'main', location: { kind: 'local', path: work } }
    const facts = await collectWeekFacts(repo, {
      config: { maxCommits: 50, maxAnalyzedFiles: 20 },
      now: new Date('2026-12-16T12:00:00+08:00'),
      weekStartMs: week.startMs,
      headSha: head,
      baseSha: base,
      timezone: 'Asia/Shanghai',
    })
    assert.equal(facts.baseSha, base)
    assert.deepEqual(facts.commits.map((item) => item.subject), ['feat(api): pretend endpoint'])
    assert.equal(facts.commits[0].declaredType, 'feat')
    assert.deepEqual(facts.files.map((file) => file.path).sort(), ['app.js', 'docs/feature.md'])
    assert.equal(facts.coverage.limited.length, 0)
    assert.equal(facts.coverage.omitted.length, 0)
    assert.equal(facts.local.dirtyCount, 0)
    const chunks = buildEvidenceChunks(facts, { maxChunkChars: 20000, maxChunksPerRepo: 2 })
    assert.equal(chunks.chunks.length, 1)
    assert.match(chunks.chunks[0].files[0].context, /function fake/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('fetch updates only its namespaced ref and leaves branch and worktree alone', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'ppw-fetch-'))
  try {
    const remote = path.join(root, 'remote.git')
    const work = path.join(root, 'work')
    mkdirSync(remote); mkdirSync(work)
    git(remote, ['init', '-q', '--bare'])
    git(work, ['init', '-q', '-b', 'main'])
    git(work, ['config', 'user.name', 'Tester'])
    git(work, ['config', 'user.email', 'test@example.com'])
    writeFileSync(path.join(work, 'a.txt'), 'a\n')
    commit(work, 'init', '2026-12-14T09:00:00+08:00')
    const head = git(work, ['rev-parse', 'HEAD']).trim()
    git(work, ['remote', 'add', 'origin', remote])
    git(work, ['push', '-q', 'origin', 'main'])
    writeFileSync(path.join(work, 'dirty.txt'), 'uncommitted\n')
    const repo = { remoteUrl: `file://${remote}`, branch: 'main', location: { kind: 'local', path: work } }
    const fetched = await fetchTrackedBranch(repo, 'refs/project-progress/r1/head')
    assert.equal(fetched, head)
    assert.equal(git(work, ['symbolic-ref', '--short', 'HEAD']).trim(), 'main')
    assert.equal(git(work, ['rev-parse', 'HEAD']).trim(), head)
    assert.equal(git(work, ['status', '--porcelain=v1']).trim(), '?? dirty.txt')
    assert.equal(git(work, ['for-each-ref', '--format=%(refname)', 'refs/project-progress/r1/head']).trim(), 'refs/project-progress/r1/head')
    assert.throws(() => git(work, ['rev-parse', '--verify', 'FETCH_HEAD']))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('every changed file and every oversized source line enters an evidence chunk', () => {
  const analyzedFiles = []
  for (let fileIndex = 0; fileIndex < 12; fileIndex += 1) {
    const source = Array.from({ length: 40 }, (_, i) => `${fileIndex}-line-${i}-${'x'.repeat(30)}`).join('\n')
    analyzedFiles.push({
      path: `src/file-${fileIndex}.js`, status: 'M', additions: 2, deletions: 0,
      diff: `+${fileIndex}-changed`, source, sourceSide: 'new', lineCount: 40,
      diffTruncated: false, sourceTruncated: false, diffIssue: null,
    })
  }
  const largeSource = Array.from({ length: 5000 }, (_, i) => `large-line-${i}-${'y'.repeat(20)}`).join('\n')
  const largeDiff = Array.from({ length: 5000 }, (_, i) => `+large-diff-${i}-${'z'.repeat(10)}`).join('\n')
  analyzedFiles.push({
    path: 'src/large.py', status: 'M', additions: 5000, deletions: 0,
    diff: largeDiff, source: largeSource, sourceSide: 'new', lineCount: 5000,
    diffTruncated: false, sourceTruncated: false, diffIssue: null,
  })
  const chunks = buildEvidenceChunks({ analyzedFiles }, { maxChunkChars: 20000, maxChunksPerRepo: 200 })
  assert.equal(chunks.skippedAfterLimit.length, 0)
  assert.equal(chunks.representedPaths.length, 13)
  assert.ok(chunks.chunks.length > 10)
  const largeFileEntries = chunks.chunks.flatMap((chunk) => chunk.files).filter((file) => file.path === 'src/large.py')
  const sourceText = largeFileEntries.map((file) => file.context).join('\n')
  const diffText = largeFileEntries.map((file) => file.diff).join('\n')
  for (const index of [0, 1, 1000, 2500, 4999]) {
    assert.ok(sourceText.includes(`${index + 1}: large-line-${index}-`), `missing source line ${index + 1}`)
    assert.ok(diffText.includes(`+large-diff-${index}-`), `missing diff line ${index}`)
  }
  for (let fileIndex = 0; fileIndex < 12; fileIndex += 1) {
    assert.ok(chunks.representedPaths.includes(`src/file-${fileIndex}.js`))
  }
})

test('model evidence is grounded and invalid paths are removed', () => {
  const facts = {
    analyzedFiles: [{ path: 'app.js', lineCount: 2 }],
  }
  const chunk = {
    files: [{ path: 'app.js', diff: '+function fake(){ return [] }', context: '1: function fake(){ return [] }\n2: export { fake }' }],
  }
  const out = normalizeChunkOutput({
    interfaces: [{
      name: 'GET /api/fake', change: 'added', feature: 'Returns an empty placeholder list.',
      evidence: [
        { path: 'app.js', startLine: 1, endLine: 1, quote: 'function fake(){ return [] }' },
        { path: 'not-sent.js', startLine: 1, endLine: 1, quote: 'x' },
        { path: 'app.js', startLine: 999, endLine: 999, quote: 'x' },
      ],
      confidence: 0.9,
    }],
    fixes: [],
    risks: [{
      issue: 'Placeholder API returns no real data.', impact: 'Clients may treat an empty result as success.',
      severity: 'high', category: 'data', evidence: [{ path: 'app.js', startLine: 1, endLine: 1, quote: 'function fake(){ return [] }' }], confidence: 0.8,
    }],
  }, { chunkIndex: 0, facts, chunk })
  assert.equal(out.interfaces.length, 1)
  assert.equal(out.interfaces[0].id, 'c1-i1')
  assert.equal(out.interfaces[0].evidence.length, 1)
  assert.equal(out.interfaces[0].evidence[0].quoteVerified, true)
  assert.equal(out.risks[0].id, 'c1-r1')
  const synth = normalizeSynthesisOutput({
    verdict: 'slow', verdictSummary: '占位接口没有真实数据源。',
    interfaces: [{ sources: ['c1-i1'], name: 'GET /api/fake', change: 'added', feature: 'Returns an empty placeholder list.' }],
    fixes: [],
    risks: [{ sources: ['c1-r1'], issue: 'Placeholder API returns no real data.', impact: 'Clients may treat an empty result as success.', severity: 'high' }],
  }, out)
  assert.equal(synth.verdict, 'slow')
  assert.equal(synth.interfaces.length, 1)
  assert.equal(synth.interfaces[0].evidence[0].quoteVerified, true)
  assert.equal(synth.risks[0].evidence.length, 1)
  assert.equal(synth.fixes.length, 0)
  const gated = normalizeSynthesisOutput({
    verdict: 'normal', verdictSummary: '模型原本判正常。',
    interfaces: [{ sources: ['c1-i1'], name: 'GET /api/fake', change: 'added', feature: 'Returns an empty placeholder list.' }],
    fixes: [],
    risks: [{ sources: ['c1-r1'], issue: 'Placeholder API returns no real data.', impact: 'Clients may treat an empty result as success.', severity: 'high' }],
  }, out)
  assert.equal(gated.verdict, 'slow')
  assert.equal(gated.verdictGatedByRisk, true)
  assert.match(normalizeEndpoint('https://api.deepseek.com'), /\/chat\/completions$/)
  assert.throws(() => normalizeEndpoint('http://example.com'))
})

test('DeepSeek chunk and synthesis calls produce a grounded repo result', async () => {
  const requests = []
  const server = http.createServer((req, res) => {
    let body = ''
    req.on('data', (chunk) => { body += chunk })
    req.on('end', () => {
      const payload = JSON.parse(body)
      requests.push({ auth: req.headers.authorization, payload })
      const synthesis = payload.messages?.[0]?.content?.includes('仓库级去重')
      const content = synthesis
        ? {
            verdict: 'slow', verdictSummary: '有接口改动，但占位实现和缺失验证表明本周推进偏慢。',
            interfaces: [{ sources: ['c1-i1'], name: 'GET /api/fake', change: 'added', feature: '声明返回列表，实际是空占位。' }],
            fixes: [],
            risks: [{ sources: ['c1-r1'], issue: '接口直接返回空数组，没有真实数据源。', impact: '调用方会误以为查询成功。', severity: 'high' }],
          }
        : {
            interfaces: [{ name: 'GET /api/fake', change: 'added', feature: '声明返回列表，实际是空占位。', evidence: [{ path: 'app.js', startLine: 1, endLine: 1, quote: 'function fake(){ return [] }' }], confidence: 0.91 }],
            fixes: [],
            risks: [{ issue: '接口直接返回空数组，没有真实数据源。', impact: '调用方会误以为查询成功。', severity: 'high', category: 'data', evidence: [{ path: 'app.js', startLine: 1, endLine: 1, quote: 'function fake(){ return [] }' }], confidence: 0.9 }],
          }
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ model: 'mock-ds', choices: [{ message: { content: JSON.stringify(content) } }], usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } }))
    })
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  try {
    const facts = {
      timezone: 'Asia/Shanghai', weekStart: '2026-12-14T00:00:00.000Z', fetchedAt: '2026-12-16T00:00:00.000Z',
      baseSha: 'a'.repeat(40), headSha: 'b'.repeat(40), commits: [{ shortSha: 'bbbbbbbb', declaredType: 'feat', merge: false, author: 'T', committedAt: '2026-12-15T00:00:00Z', subject: 'feat(api): endpoint', body: '' }],
      commitTotal: 1, coverage: { totalFiles: 1, analyzedFiles: 1, omitted: [], limited: [] }, local: {}, historyRewritten: false,
      files: [{ path: 'app.js', status: 'M', category: 'code' }],
      analyzedFiles: [{ path: 'app.js', lineCount: 2 }],
    }
    const chunk = { files: [{ path: 'app.js', status: 'M', additions: 1, deletions: 1, diff: '+function fake(){ return [] }', context: '1: function fake(){ return [] }\n2: export { fake }', truncated: false }] }
    const chunks = { chunks: [chunk], skippedAfterLimit: [] }
    const result = await analyzeRepository({
      project: { name: 'P' }, repo: { name: 'R', branch: 'main' }, facts, chunks,
      apiKey: 'test-key', config: { deepseekBaseUrl: `http://127.0.0.1:${port}`, deepseekModel: 'mock-model', requestTimeoutMs: 10000 },
    })
    assert.equal(requests.length, 2)
    assert.equal(requests[0].auth, 'Bearer test-key')
    assert.equal(result.status, 'complete')
    assert.equal(result.verdict, 'slow')
    assert.equal(result.interfaces[0].name, 'GET /api/fake')
    assert.equal(result.interfaces[0].evidence[0].quoteVerified, true)
    assert.equal(result.risks[0].severity, 'high')
    assert.equal(result.calls, 2)
    assert.equal(result.usage.totalTokens, 30)
    assert.equal(result.model, 'mock-ds')
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
})

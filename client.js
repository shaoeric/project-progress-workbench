window.__ModuleLoader__.load({
  id: '@local/project-progress-workbench',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'project-progress-workbench'
    const PANEL_ID = 'project-progress'
    const STATE_URL = '/api/project-progress.state'
    const ACTION_URL = '/api/project-progress.action'

    const zh = {
      panel: '项目进度',
      title: '项目进度工作台',
      intro: '以仓库里真实落下的提交和代码为证据，提前暴露功能缺口、假接口、返工和信息不对称。',
      refreshAll: '刷新全部仓库',
      refreshing: '正在刷新…',
      newProject: '新建项目',
      editProject: '编辑项目',
      settings: '模型设置',
      selectProject: '切换项目',
      noProjects: '还没有项目',
      noProjectsBody: '新建一个项目，填写仓库的远程 URL、本机或 SSH 上的路径，以及要追踪的分支。',
      noKey: '尚未配置 DeepSeek API key',
      noKeyBody: '刷新仍会抓取并保留 Git 事实，但不会完成模型分析。',
      openSettings: '配置模型',
      weekNote: '每周从项目时区的周一 00:00 开始；分析的是新增到追踪分支的工作。',
      factsNote: '刷新只 fetch 到插件分析引用，不拉工作区、不切分支、不合并。',
      costNote: '刷新会把受限的代码证据发送到 DeepSeek；未变化的 head 会复用报告。',
      unshared: '未共享工作',
      awaitingRefresh: '还没有刷新记录。点击「刷新全部仓库」获取提交并分析。',
      noChanges: '本周没有新落到该追踪分支的提交，未调用 DeepSeek。',
      noChangesHint: '没有新提交不等于没有工作；未共享的本地提交会单独列出。',
      commits: '提交记录',
      declaredType: '声明类型',
      merge: '合并提交',
      all: '全部',
      other: '未声明',
      base: '周基线',
      head: '本次 head',
      fetched: '抓取时间',
      analysis: 'DeepSeek 分析',
      analyzedAt: '分析时间',
      model: '模型',
      usage: 'Token 用量',
      calls: '调用',
      details: '详情',
      weekStart: '本周起点',
      commitClipped: '仅展示前 {n} 条',
      noCommitsFilter: '这个分类下没有提交。',
      analysisPending: '正在整理分析结果…',
      projectVerdict: '项目进度判断',
      verdictNormal: '正常',
      verdictSlow: '偏慢',
      verdictAhead: '超出预期',
      verdictUnknown: '证据不足',
      verdictNoBaseline: '按本周代码证据判断；无计划基线，不计算落后天数。',
      interfacesTitle: '新增/改动接口与功能',
      fixesTitle: '修复的问题',
      risksTitle: '风险 / 问题',
      changeAdded: '新增',
      changeModified: '修改',
      changeRemoved: '删除',
      noInterfaces: '未发现本周有实际接口级改动。',
      noFixes: '未发现明确的修复记录。',
      noRisks: '未发现附有代码证据的风险。',
      evidenceShort: '依据',
      oldReportNeedRefresh: '这是旧版分析结果；刷新一次生成新的简洁结论。',
      severityHigh: '高风险',
      severityMedium: '中风险',
      severityLow: '低风险',
      allFilesRead: '全部 {n} 个改动文件已发送评审',
      coverageDetails: '覆盖详情',
      verdictCounts: '正常 {normal} · 偏慢 {slow} · 超出预期 {ahead}',
      noVerdictYet: '还没有可用的进度判断，请刷新仓库。',
      baselineNote: '本面板没有接入任务计划或里程碑基线：只给可核验的进度与风险信号，不计算「落后几天」。',
      retryRepo: '重试此仓库',
      httpWarning: '远程 URL 使用明文 HTTP',
      analysisCompleted: '分析完成',
      obsFeatureClosed: '代码闭环（未运行）',
      obsFeaturePartial: '部分实现',
      obsFeatureMissing: '未发现实现',
      obsFakeStub: '有直接占位证据',
      obsFakePartial: '部分占位',
      obsFixFixed: '有修复证据',
      obsFixPartial: '部分修复',
      obsTestPresent: '有测试改动（未执行）',
      obsTestMissing: '未发现测试',
      obsUnverified: '未验证',
      obsHigh: '高',
      obsMedium: '中',
      obsLow: '低',
      summary: '仓库小结',
      bottomLine: '一句话结论',
      managementSummary: '交付与管理判断',
      openQuestions: '仍需人回答的问题',
      feature: '功能闭环',
      fix: '修复',
      fake: '假数据 / 玩具接口',
      risk: '代码与交付风险',
      management: '管理与信息不对称信号',
      test: '测试与验证证据',
      noFindings: '模型没有报告这一类发现。这不等于不存在；请查看覆盖限制。',
      noObservations: '模型没有给出可列出的观察项。请看覆盖和限制。',
      evidence: '证据',
      noEvidence: '未附可核验证据',
      quoteUnverified: '引文未在发送材料中核对',
      gaps: '缺口',
      confidence: '置信度',
      priority: '优先',
      coverage: '覆盖范围',
      coverageComplete: '完整覆盖',
      coverageLimited: '覆盖有限',
      omittedFiles: '未进入评审',
      limitedFiles: '被截断或上下文有限',
      notSentFiles: '因分析块上限未发送',
      analyzedFiles: '已检查',
      sentFiles: '已发送分析',
      totalFiles: '改动文件',
      commitTotal: '实际提交总数',
      historyRewritten: '历史被改写：上次 head 不再是当前 head 的祖先，提交归因不可靠。',
      localAhead: '本地另有 {n} 个未共享提交',
      localBehind: '本地分支比远端少 {n} 个提交',
      localDirty: '工作区有 {n} 个未提交改动',
      localNoBranch: '本机没有同名本地分支',
      localNote: '这些是本机工作区事实，未计入已落到远端分支的结论。',
      staleTitle: '上次成功分析（旧 head，不能代表当前代码）',
      needsKey: '已保留 Git 事实，但尚未进行 DeepSeek 分析：未配置 API key。',
      failed: '本次分析失败；没有发布冒充当前 head 的新报告。',
      factsOnly: '仅 Git 事实',
      statusComplete: '已完成',
      statusPartial: '部分完成',
      statusFailed: '失败',
      statusLimited: '完成但覆盖有限',
      statusRunning: '运行中',
      statusQueued: '排队中',
      statusDone: '完成',
      statusNoChanges: '无新提交',
      statusNeedsKey: '需要 API key',
      newReport: '新报告',
      stale: '旧报告',
      stage_fetching: '读取仓库并抓取分支',
      stage_facts: '计算本周范围与 net diff',
      stage_analysing: 'DeepSeek 分段评审',
      stage_synthesizing: 'DeepSeek 汇总证据',
      stage_done: '完成',
      stage_failed: '失败',
      stage_needs_key: '等待配置 API key',
      stage_queued: '排队中',
      stage_interrupted: '已中断',
      chunk: '分段 {n}/{total}',
      runProgress: '刷新进度',
      runStarted: '开始于',
      lastRefresh: '上次刷新',
      noReportYet: '暂无报告',
      repoPath: '仓库位置',
      remoteUrl: '远程 URL',
      branch: '追踪分支',
      localHost: '本机',
      sshHost: 'SSH',
      addRepository: '添加仓库',
      remove: '移除',
      removeRepoNote: '保存后，这个仓库的报告也会被删除。',
      repoName: '仓库名称（可选）',
      remoteUrlPlaceholder: '例如 git@gitlab.example.com:team/app.git',
      pathLabel: '仓库绝对路径',
      pathPlaceholder: '/home/team/app',
      hostLabel: 'SSH 目标',
      hostPlaceholder: '~/.ssh/config 别名，或 user@host',
      portLabel: '端口（可选）',
      branchLabel: '追踪分支',
      locationLabel: '仓库所在位置',
      save: '保存',
      saveAndRefresh: '保存并刷新',
      saveOnly: '仅保存',
      cancel: '取消',
      close: '关闭',
      saving: '保存中…',
      createTitle: '新建项目',
      editTitle: '编辑项目',
      projectName: '项目名称',
      projectNamePlaceholder: '例如：智能研发平台',
      repositories: '仓库',
      requiredRepo: '至少保留一个仓库。',
      deleteProject: '删除项目',
      confirmDeleteProject: '删除项目会移除它的仓库配置和报告，且不能恢复。继续？',
      confirmRemoveRepo: '有仓库被移除；保存后它的报告也会删除。继续？',
      configTitle: 'DeepSeek 与时间设置',
      modelConfigSection: '模型与时间',
      apiKey: 'DeepSeek API key',
      apiKeyHint: '只保存在 DSH 凭据服务中；保存后不再显示。留空不会覆盖已有密钥。',
      apiKeyPlaceholder: '粘贴 API key，仅本次提交',
      saveKey: '保存密钥',
      keySaved: '已保存到 DSH 凭据',
      clearKey: '清除密钥',
      keyStored: '已配置（{source}）',
      keyMissing: '未配置',
      test: '测试连接',
      testing: '测试中…',
      testOk: '连接成功：模型 {model}',
      baseUrl: 'API 基础地址',
      modelName: '模型',
      timezone: '项目时区',
      saveConfig: '保存设置',
      configSaveNote: '保存设置会通过 DSH 重新加载此插件；项目与报告保存在插件存储中。',
      configReconnect: '设置已提交，DSH 正在重新加载插件；面板会自动重连。',
      privacyNote: '源码和证据会发送到上面的 DeepSeek 接口。请确认这是你允许使用的服务。',
      settingsSaved: '设置已保存',
      keyCleared: '密钥已清除',
      errorPrefix: '出错了',
      retry: '重试',
      auth: 'DSH 登录已失效，请刷新页面。',
      loading: '正在读取工作台…',
      loadFailed: '工作台读取失败',
      refreshStarted: '刷新已开始；可以离开并稍后回来。',
      refreshExisting: '这个项目已经在刷新。',
      actionFailed: '操作失败',
      totalRepos: '仓库',
      weeks: '本周口径',
      unsharedRepos: '有未共享工作的仓库',
      highRisk: 'DS 高风险观察',
      analysisRepos: '已有分析',
      noHighRisk: '暂无',
      fromModel: '以下为模型判断，不是运行事实。',
      evidenceFacts: 'Git 事实',
      limitNote: '未分析的内容不会算作通过。',
      settingsTitle: '设置',
      stageProgress: '阶段',
      runId: '运行',
      noData: '暂无',
      closeMenu: '关闭',
      pathClipboard: '已复制',
      copyPath: '复制',
      configReadOnly: '',
    }

    const en = {
      panel: 'Project progress',
      title: 'Project progress workbench',
      intro: 'Use commits and code that actually landed to expose functional gaps, fake APIs, rework, and information asymmetry early.',
      refreshAll: 'Refresh all repositories',
      refreshing: 'Refreshing…',
      newProject: 'New project',
      editProject: 'Edit project',
      settings: 'Model settings',
      selectProject: 'Switch project',
      noProjects: 'No projects yet',
      noProjectsBody: 'Create a project with a remote URL, a local or SSH-accessible checkout path, and the branch to track.',
      noKey: 'DeepSeek API key is not configured',
      noKeyBody: 'Refresh still fetches and keeps Git facts, but model analysis cannot finish.',
      openSettings: 'Configure model',
      weekNote: 'Weeks start Monday 00:00 in the project time zone; the scope is work newly landed on the tracked branch.',
      factsNote: 'Refresh only fetches into a plugin analysis ref. It never updates the worktree, switches branches, or merges.',
      costNote: 'Refresh sends bounded code evidence to DeepSeek. An unchanged head reuses its report.',
      unshared: 'Unshared work',
      awaitingRefresh: 'No refresh yet. Choose “Refresh all repositories” to fetch commits and analyze.',
      noChanges: 'No commits newly landed on this tracked branch this week; DeepSeek was not called.',
      noChangesHint: 'No new commits does not mean no work; unshared local commits are listed separately.',
      commits: 'Commits',
      declaredType: 'Declared type',
      merge: 'Merge commit',
      all: 'All',
      other: 'Undeclared',
      base: 'Week base',
      head: 'Fetched head',
      fetched: 'Fetched at',
      analysis: 'DeepSeek analysis',
      analyzedAt: 'Analyzed at',
      model: 'Model',
      usage: 'Tokens',
      calls: 'Calls',
      details: 'Details',
      weekStart: 'Week start',
      commitClipped: 'showing the first {n}',
      noCommitsFilter: 'No commits in this category.',
      analysisPending: 'Preparing the analysis…',
      projectVerdict: 'Project progress verdict',
      verdictNormal: 'Normal',
      verdictSlow: 'Slow',
      verdictAhead: 'Ahead',
      verdictUnknown: 'Insufficient evidence',
      verdictNoBaseline: 'Judged from this week’s code evidence; no plan baseline is connected, so no day-level slip is calculated.',
      interfacesTitle: 'Added / changed interfaces and features',
      fixesTitle: 'Fixed problems',
      risksTitle: 'Risks / problems',
      changeAdded: 'Added',
      changeModified: 'Changed',
      changeRemoved: 'Removed',
      noInterfaces: 'No concrete interface-level change found this week.',
      noFixes: 'No explicit fix found.',
      noRisks: 'No code-evidenced risk found.',
      evidenceShort: 'Evidence',
      oldReportNeedRefresh: 'This is an older analysis format. Refresh once to generate the concise conclusions.',
      severityHigh: 'High risk',
      severityMedium: 'Medium risk',
      severityLow: 'Low risk',
      allFilesRead: 'All {n} changed files were sent for review',
      coverageDetails: 'Coverage details',
      verdictCounts: '{normal} normal · {slow} slow · {ahead} ahead',
      noVerdictYet: 'No usable progress verdict yet. Refresh the repository.',
      baselineNote: 'No task plan or milestone baseline is connected: this panel shows verifiable progress and risk signals, not a “days behind” estimate.',
      retryRepo: 'Retry this repository',
      httpWarning: 'Remote URL uses plain HTTP',
      analysisCompleted: 'Analysis complete',
      obsFeatureClosed: 'Closed in code (not run)',
      obsFeaturePartial: 'Partly implemented',
      obsFeatureMissing: 'No implementation found',
      obsFakeStub: 'Direct stub evidence',
      obsFakePartial: 'Partly stubbed',
      obsFixFixed: 'Fix evidence',
      obsFixPartial: 'Partly fixed',
      obsTestPresent: 'Tests changed (not run)',
      obsTestMissing: 'No tests found',
      obsUnverified: 'Unverified',
      obsHigh: 'High',
      obsMedium: 'Medium',
      obsLow: 'Low',
      summary: 'Repository briefing',
      bottomLine: 'Bottom line',
      managementSummary: 'Delivery and management view',
      openQuestions: 'Questions still needing a person',
      feature: 'Feature closure',
      fix: 'Fixes',
      fake: 'Fake / toy APIs',
      risk: 'Code and delivery risks',
      management: 'Management and asymmetry signals',
      test: 'Tests and verification evidence',
      noFindings: 'The model reported nothing in this category. That does not prove absence; check coverage limits.',
      noObservations: 'The model returned no listable observations. Check coverage and limits.',
      evidence: 'Evidence',
      noEvidence: 'No verifiable evidence attached',
      quoteUnverified: 'Quote not found in the supplied material',
      gaps: 'Gaps',
      confidence: 'Confidence',
      priority: 'Priority',
      coverage: 'Coverage',
      coverageComplete: 'Full coverage',
      coverageLimited: 'Limited coverage',
      omittedFiles: 'Not reviewed',
      limitedFiles: 'Truncated or limited context',
      notSentFiles: 'Not sent because the chunk limit was reached',
      analyzedFiles: 'Checked',
      sentFiles: 'Sent for analysis',
      totalFiles: 'Changed files',
      commitTotal: 'Actual commit total',
      historyRewritten: 'History was rewritten: the previous head is not an ancestor of the current head; commit attribution is unreliable.',
      localAhead: '{n} local commits are not shared',
      localBehind: 'The local branch is {n} commits behind the fetched branch',
      localDirty: '{n} files have uncommitted changes',
      localNoBranch: 'No local branch with this name',
      localNote: 'These are local worktree facts and are not counted as landed remote work.',
      staleTitle: 'Previous successful analysis (old head; it does not describe current code)',
      needsKey: 'Git facts were kept, but DeepSeek analysis has not run because no API key is configured.',
      failed: 'This analysis failed; no new report masquerading as current was published.',
      factsOnly: 'Git facts only',
      statusComplete: 'Completed',
      statusPartial: 'Partially completed',
      statusFailed: 'Failed',
      statusLimited: 'Completed with limited coverage',
      statusRunning: 'Running',
      statusQueued: 'Queued',
      statusDone: 'Done',
      statusNoChanges: 'No new commits',
      statusNeedsKey: 'Needs API key',
      newReport: 'New report',
      stale: 'Stale report',
      stage_fetching: 'Reading the repository and fetching the branch',
      stage_facts: 'Computing the week range and net diff',
      stage_analysing: 'DeepSeek chunk review',
      stage_synthesizing: 'DeepSeek evidence synthesis',
      stage_done: 'Done',
      stage_failed: 'Failed',
      stage_needs_key: 'Waiting for an API key',
      stage_queued: 'Queued',
      stage_interrupted: 'Interrupted',
      chunk: 'Chunk {n}/{total}',
      runProgress: 'Refresh progress',
      runStarted: 'Started at',
      lastRefresh: 'Last refresh',
      noReportYet: 'No report yet',
      repoPath: 'Repository location',
      remoteUrl: 'Remote URL',
      branch: 'Tracked branch',
      localHost: 'Local',
      sshHost: 'SSH',
      addRepository: 'Add repository',
      remove: 'Remove',
      removeRepoNote: 'Saving also deletes this repository’s report.',
      repoName: 'Repository name (optional)',
      remoteUrlPlaceholder: 'For example git@gitlab.example.com:team/app.git',
      pathLabel: 'Absolute repository path',
      pathPlaceholder: '/home/team/app',
      hostLabel: 'SSH target',
      hostPlaceholder: 'A ~/.ssh/config alias or user@host',
      portLabel: 'Port (optional)',
      branchLabel: 'Tracked branch',
      locationLabel: 'Repository location',
      save: 'Save',
      saveAndRefresh: 'Save and refresh',
      saveOnly: 'Save only',
      cancel: 'Cancel',
      close: 'Close',
      saving: 'Saving…',
      createTitle: 'New project',
      editTitle: 'Edit project',
      projectName: 'Project name',
      projectNamePlaceholder: 'For example: Intelligent platform',
      repositories: 'Repositories',
      requiredRepo: 'Keep at least one repository.',
      deleteProject: 'Delete project',
      confirmDeleteProject: 'Deleting the project removes its repository settings and reports permanently. Continue?',
      confirmRemoveRepo: 'A repository was removed; saving also deletes its report. Continue?',
      configTitle: 'DeepSeek and time settings',
      modelConfigSection: 'Model and time',
      apiKey: 'DeepSeek API key',
      apiKeyHint: 'Stored only in DSH credentials. It is never shown again after saving. An empty field keeps the existing key.',
      apiKeyPlaceholder: 'Paste an API key for this submission only',
      saveKey: 'Save key',
      keySaved: 'Saved in DSH credentials',
      clearKey: 'Clear key',
      keyStored: 'Configured ({source})',
      keyMissing: 'Not configured',
      test: 'Test connection',
      testing: 'Testing…',
      testOk: 'Connected: model {model}',
      baseUrl: 'API base URL',
      modelName: 'Model',
      timezone: 'Project time zone',
      saveConfig: 'Save settings',
      configSaveNote: 'Saving settings reloads this plugin through DSH; projects and reports remain in plugin storage.',
      configReconnect: 'Settings submitted; DSH is reloading the plugin and the panel will reconnect.',
      privacyNote: 'Source and evidence are sent to the DeepSeek endpoint above. Make sure this is a service you permit.',
      settingsSaved: 'Settings saved',
      keyCleared: 'Key cleared',
      errorPrefix: 'Error',
      retry: 'Retry',
      auth: 'Your DSH sign-in has expired. Refresh the page.',
      loading: 'Loading the workbench…',
      loadFailed: 'Could not load the workbench',
      refreshStarted: 'Refresh started. You can leave and return later.',
      refreshExisting: 'This project is already refreshing.',
      actionFailed: 'Action failed',
      totalRepos: 'Repositories',
      weeks: 'Week basis',
      unsharedRepos: 'Repositories with unshared work',
      highRisk: 'High-risk DS observations',
      analysisRepos: 'Analyzed',
      noHighRisk: 'None',
      fromModel: 'What follows is model judgment, not runtime fact.',
      evidenceFacts: 'Git facts',
      limitNote: 'Content that was not analyzed is never counted as passing.',
      settingsTitle: 'Settings',
      stageProgress: 'Stage',
      runId: 'Run',
      noData: 'None',
      closeMenu: 'Close',
      pathClipboard: 'Copied',
      copyPath: 'Copy',
      configReadOnly: '',
    }

    function makeT(translate, locale) {
      const dict = locale && locale.toLowerCase().startsWith('zh') ? zh : en
      return (key, vars) => {
        let value = dict[key] ?? zh[key] ?? translate?.(key) ?? key
        if (vars) for (const [name, replacement] of Object.entries(vars)) value = value.replaceAll(`{${name}}`, String(replacement))
        return value
      }
    }

    function useLocale(context) {
      const [, force] = React.useReducer((n) => n + 1, 0)
      React.useEffect(() => {
        try { return context.locale.subscribe(() => force()) } catch { return undefined }
      }, [context])
      let active = 'zh'
      try { active = context.locale.getSnapshot().active || 'zh' } catch {}
      const raw = locale => locale && String(locale).toLowerCase().startsWith('zh') ? zh : en
      const t = (key, vars) => {
        let value = raw(active)[key] ?? zh[key] ?? key
        if (vars) for (const [name, replacement] of Object.entries(vars)) value = value.replaceAll(`{${name}}`, String(replacement))
        return value
      }
      return { locale: active, t }
    }

    async function readJsonResponse(response) {
      let payload = null
      try { payload = await response.json() } catch {}
      if (response.status === 401) throw new Error('AUTH')
      if (!payload) throw new Error(`HTTP ${response.status}`)
      if (!response.ok || payload.ok === false) {
        const error = new Error(payload.error || `HTTP ${response.status}`)
        error.code = payload.code
        error.payload = payload
        throw error
      }
      return payload
    }

    async function requestState(projectId, signal) {
      const url = projectId ? `${STATE_URL}?projectId=${encodeURIComponent(projectId)}` : STATE_URL
      const response = await fetch(url, { credentials: 'same-origin', headers: { accept: 'application/json' }, signal, cache: 'no-store' })
      return readJsonResponse(response)
    }

    async function requestAction(action, fields) {
      const response = await fetch(ACTION_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ action, ...(fields || {}) }),
      })
      return readJsonResponse(response)
    }

    function formatDateTime(value, locale) {
      if (!value) return '—'
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return String(value)
      try {
        return new Intl.DateTimeFormat(String(locale).toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US', {
          month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
        }).format(date)
      } catch { return date.toLocaleString() }
    }

    function formatFullDate(value, locale) {
      if (!value) return '—'
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return String(value)
      try {
        return new Intl.DateTimeFormat(String(locale).toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US', {
          year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
        }).format(date)
      } catch { return date.toLocaleString() }
    }

    function shortSha(value) {
      return value ? String(value).slice(0, 10) : '—'
    }

    function declaredTypeLabel(type) {
      if (!type) return 'other'
      const lower = String(type).toLowerCase()
      if (['docs', 'doc', 'documentation'].includes(lower)) return 'docs'
      if (['feat', 'feature'].includes(lower)) return 'feat'
      if (lower === 'fix' || lower === 'bugfix') return 'fix'
      return lower
    }

    function statusTone(status) {
      if (['completed', 'done', 'no_changes', 'closed', 'fixed', 'present', 'ok'].includes(status)) return 'ok'
      if (['failed', 'missing', 'direct_stub', 'high', 'error', 'needs_key'].includes(status)) return 'danger'
      if (['partial', 'limited', 'unverified', 'medium', 'needs_key', 'interrupted'].includes(status)) return 'warn'
      return 'neutral'
    }

    function btn(label, onClick, extra) {
      return h('button', { type: 'button', className: `pp-btn${extra?.primary ? ' primary' : ''}${extra?.danger ? ' danger' : ''}`, onClick, disabled: extra?.disabled, title: extra?.title, 'aria-label': extra?.['aria-label'] }, label)
    }

    // Inline colors keep the primary label legible under the host's button
    // focus rules, which can override the plugin stylesheet.
    const PRIMARY_STYLE = {
      background: 'var(--dsw-alias-brand-primary)',
      color: 'var(--dsw-alias-bg-base)',
      borderColor: 'var(--dsw-alias-brand-primary)',
    }

    function Badge({ children, tone }) {
      return h('span', { className: `pp-badge pp-badge-${tone || 'neutral'}` }, children)
    }

    function Progress({ value }) {
      const safe = Math.min(100, Math.max(0, Number(value) || 0))
      return h('div', { className: 'pp-progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': safe },
        h('div', { className: 'pp-progress-bar', style: { width: `${safe}%` } }))
    }

    function ProjectIcon({ size = 22, active = false }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('rect', { x: 2.5, y: 4, width: 19, height: 16, rx: 4, stroke: 'currentColor', strokeWidth: 1.7, opacity: active ? 1 : 0.86 }),
        h('path', { d: 'M7 17v-5M11 17V8M15 17v-4M19 17V6', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
        h('circle', { cx: 19, cy: 6, r: 1.6, fill: 'currentColor' }))
    }

    const CSS = `
      .pp-root { min-height: 100%; overflow: auto; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); padding: 26px clamp(16px, 3vw, 42px) 60px; box-sizing: border-box; }
      .pp-wrap { max-width: 1360px; margin: 0 auto; }
      .pp-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; flex-wrap: wrap; }
      .pp-title { margin: 0; font-size: 25px; line-height: 1.25; font-weight: 680; letter-spacing: -.01em; }
      .pp-sub { margin: 7px 0 0; max-width: 860px; color: var(--dsw-alias-label-secondary); line-height: 1.6; font-size: 13.5px; }
      .pp-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
      .pp-btn { appearance: none; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); border-radius: 9px; padding: 7px 12px; font: inherit; font-size: 13px; line-height: 1.25; cursor: pointer; white-space: nowrap; transition: background .14s, border-color .14s; }
      .pp-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
      .pp-btn.primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); font-weight: 600; }
      .pp-btn.danger { color: var(--dsw-alias-state-error-primary); }
      .pp-btn:focus { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
      .pp-btn.primary:focus, .pp-btn.primary:focus-visible { background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
      .pp-btn.ghost:focus, .pp-btn.ghost:focus-visible { background: transparent; color: var(--dsw-alias-label-secondary); }
      .pp-btn.danger:focus { color: var(--dsw-alias-state-error-primary); }
      .pp-btn:disabled { opacity: .48; cursor: not-allowed; }
      .pp-btn.small { padding: 4px 8px; font-size: 12px; border-radius: 7px; }
      .pp-btn.ghost { border-color: transparent; background: transparent; color: var(--dsw-alias-label-secondary); }
      .pp-btn.ghost:hover:not(:disabled) { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
      .pp-select, .pp-input, .pp-textarea { box-sizing: border-box; width: 100%; background: var(--dsw-alias-bg-base); border: 1px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 7px 9px; font: inherit; font-size: 13px; line-height: 1.4; }
      .pp-select { width: auto; max-width: 260px; }
      .pp-textarea { min-height: 92px; resize: vertical; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
      .pp-input:focus, .pp-select:focus, .pp-textarea:focus, .pp-btn:focus-visible, summary:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .pp-topbar { display: flex; gap: 9px; align-items: center; justify-content: space-between; margin-top: 20px; padding: 12px 14px; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; flex-wrap: wrap; }
      .pp-topbar-left, .pp-topbar-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .pp-label { font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .pp-note { margin: 9px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.55; }
      .pp-alert { border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; padding: 10px 12px; margin-top: 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; font-size: 13px; line-height: 1.5; background: var(--dsw-alias-bg-layer-1); }
      .pp-alert-warn { border-color: var(--dsw-alias-state-warn-primary); color: var(--dsw-alias-state-warn-primary); }
      .pp-alert-danger { border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
      .pp-alert-ok { border-color: var(--dsw-alias-state-success-primary); color: var(--dsw-alias-state-success-primary); }
      .pp-alert-info { color: var(--dsw-alias-label-secondary); }
      .pp-run { margin-top: 16px; }
      .pp-run-head { display: flex; justify-content: space-between; gap: 10px; align-items: baseline; flex-wrap: wrap; font-size: 13px; }
      .pp-progress { height: 7px; border-radius: 99px; overflow: hidden; background: var(--dsw-alias-bg-layer-2); margin-top: 8px; }
      .pp-progress-bar { height: 100%; border-radius: inherit; background: var(--dsw-alias-brand-primary); transition: width .25s ease; }
      .pp-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-top: 16px; }
      .pp-stat { background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 11px; padding: 12px 14px; min-width: 0; }
      .pp-stat-value { font-size: 21px; font-weight: 650; line-height: 1.25; }
      .pp-stat-label { margin-top: 4px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .pp-card { background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; padding: 17px 18px; margin-top: 14px; }
      .pp-repo-head { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; flex-wrap: wrap; }
      .pp-repo-title { margin: 0; font-size: 17px; font-weight: 650; line-height: 1.3; overflow-wrap: anywhere; }
      .pp-repo-meta { display: flex; flex-wrap: wrap; gap: 7px 13px; margin-top: 7px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .pp-code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
      .pp-badges { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
      .pp-badge { display: inline-flex; align-items: center; border: 1px solid currentColor; border-radius: 99px; padding: 2px 8px; font-size: 11px; line-height: 1.45; white-space: nowrap; color: var(--dsw-alias-label-secondary); }
      .pp-badge-ok { color: var(--dsw-alias-state-success-primary); }
      .pp-badge-warn { color: var(--dsw-alias-state-warn-primary); }
      .pp-badge-danger { color: var(--dsw-alias-state-error-primary); }
      .pp-badge-info { color: var(--dsw-alias-brand-primary); }
      .pp-section { margin-top: 18px; padding-top: 15px; border-top: 1px solid var(--dsw-alias-border-l1); }
      .pp-section-title { margin: 0 0 9px; font-size: 13px; font-weight: 650; }
      .pp-facts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px 18px; font-size: 12px; }
      .pp-fact-label { color: var(--dsw-alias-label-secondary); margin-bottom: 3px; }
      .pp-fact-value { overflow-wrap: anywhere; }
      .pp-chips { display: flex; flex-wrap: wrap; gap: 6px; }
      .pp-chip { appearance: none; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary); border-radius: 99px; padding: 4px 9px; font: inherit; font-size: 12px; cursor: pointer; }
      .pp-chip[aria-pressed="true"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); font-weight: 600; }
      .pp-commits { margin: 10px 0 0; padding: 0; list-style: none; }
      .pp-commit { padding: 9px 0; border-top: 1px dashed var(--dsw-alias-border-l1); }
      .pp-commit:first-child { border-top: 0; }
      .pp-commit-row { display: flex; align-items: flex-start; gap: 8px; flex-wrap: wrap; }
      .pp-commit-subject { flex: 1 1 280px; min-width: 0; overflow-wrap: anywhere; line-height: 1.5; font-size: 13px; }
      .pp-commit-meta { color: var(--dsw-alias-label-secondary); font-size: 11.5px; margin-top: 3px; }
      .pp-commit-body { margin: 8px 0 0; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.55; }
      .pp-analysis { background: var(--dsw-alias-bg-base); border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; padding: 14px; margin-top: 10px; }
      .pp-project-verdict { display: flex; align-items: flex-start; gap: 10px; flex-wrap: wrap; margin-top: 12px; padding: 12px 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 11px; background: var(--dsw-alias-bg-layer-1); }
      .pp-project-verdict-main { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .pp-project-verdict-text { flex: 1 1 480px; min-width: 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.6; }
      .pp-brief { background: var(--dsw-alias-bg-base); border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; padding: 14px; margin-top: 10px; }
      .pp-brief-verdict { display: flex; align-items: flex-start; gap: 9px; flex-wrap: wrap; padding-bottom: 12px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .pp-brief-verdict-text { flex: 1 1 420px; min-width: 0; font-size: 13px; line-height: 1.65; }
      .pp-brief-section { margin-top: 14px; }
      .pp-brief-section h4 { margin: 0 0 7px; font-size: 13px; }
      .pp-brief-list { margin: 0; padding: 0; list-style: none; }
      .pp-brief-item { padding: 8px 0; border-top: 1px dashed var(--dsw-alias-border-l1); font-size: 12.5px; line-height: 1.6; }
      .pp-brief-item:first-child { border-top: 0; padding-top: 0; }
      .pp-brief-item-head { display: flex; gap: 7px; align-items: flex-start; flex-wrap: wrap; }
      .pp-brief-interface { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; font-weight: 650; overflow-wrap: anywhere; }
      .pp-brief-feature { flex: 1 1 320px; min-width: 0; overflow-wrap: anywhere; }
      .pp-brief-muted { color: var(--dsw-alias-label-secondary); }
      .pp-brief-arrow { color: var(--dsw-alias-label-secondary); margin: 0 4px; }
      .pp-evidence-inline { margin-top: 3px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; }
      .pp-analysis h4 { margin: 16px 0 8px; font-size: 13px; }
      .pp-analysis h4:first-child { margin-top: 0; }
      .pp-analysis p { margin: 6px 0; line-height: 1.65; font-size: 13px; white-space: pre-wrap; overflow-wrap: anywhere; }
      .pp-obs { border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; padding: 11px 12px; margin-top: 8px; background: var(--dsw-alias-bg-layer-1); }
      .pp-obs-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
      .pp-obs-title { margin: 0; font-size: 13px; font-weight: 650; line-height: 1.45; overflow-wrap: anywhere; }
      .pp-obs-summary { margin: 6px 0 0; line-height: 1.6; font-size: 12.5px; white-space: pre-wrap; overflow-wrap: anywhere; }
      .pp-evidence { margin-top: 9px; border-left: 2px solid var(--dsw-alias-border-l2); padding-left: 9px; }
      .pp-evidence-path { font-size: 11.5px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .pp-quote { margin: 4px 0 0; padding: 7px 9px; border-radius: 6px; background: var(--dsw-alias-bg-layer-2); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; max-height: 190px; overflow: auto; }
      .pp-gaps { margin: 8px 0 0; padding-left: 18px; color: var(--dsw-alias-state-warn-primary); font-size: 12px; line-height: 1.6; }
      .pp-assumptions { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.55; }
      .pp-coverage-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 8px; }
      .pp-small-list { margin: 5px 0 0; padding-left: 17px; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
      .pp-section details { margin-top: 8px; }
      summary { cursor: pointer; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }
      .pp-empty { text-align: center; padding: 46px 20px; margin-top: 18px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
      .pp-empty h3 { margin: 0 0 6px; font-size: 16px; }
      .pp-empty p { margin: 0 auto; max-width: 560px; color: var(--dsw-alias-label-secondary); line-height: 1.6; font-size: 13px; }
      .pp-empty .pp-actions { justify-content: center; margin-top: 14px; }
      .pp-modal-backdrop { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: flex-start; justify-content: center; overflow: auto; padding: 5vh 16px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 42%, transparent); }
      .pp-modal { box-sizing: border-box; width: min(880px, 100%); background: var(--dsw-alias-bg-overlay); border: 1px solid var(--dsw-alias-border-l2); border-radius: 15px; padding: 20px; box-shadow: 0 24px 60px color-mix(in srgb, var(--dsw-alias-label-primary) 20%, transparent); }
      .pp-modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
      .pp-modal-title { margin: 0; font-size: 18px; }
      .pp-field { margin-top: 12px; }
      .pp-field label { display: block; margin-bottom: 5px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .pp-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
      .pp-row-three { display: grid; grid-template-columns: 1.2fr 0.8fr 1.6fr; gap: 10px; }
      .pp-repo-form { border: 1px solid var(--dsw-alias-border-l1); border-radius: 11px; padding: 13px; margin-top: 10px; background: var(--dsw-alias-bg-layer-1); }
      .pp-repo-form-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .pp-modal-footer { display: flex; justify-content: flex-end; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 18px; }
      .pp-inline-note { margin: 0; font-size: 11.5px; color: var(--dsw-alias-label-secondary); line-height: 1.5; }
      .pp-mono-input { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
      .pp-loading { padding: 70px 20px; text-align: center; color: var(--dsw-alias-label-secondary); }
      .pp-danger-text { color: var(--dsw-alias-state-error-primary); }
      .pp-warn-text { color: var(--dsw-alias-state-warn-primary); }
      .pp-ok-text { color: var(--dsw-alias-state-success-primary); }
      .pp-tiny { font-size: 11.5px; }
      .pp-spacer { flex: 1; }
      @media (max-width: 820px) {
        .pp-stats, .pp-facts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .pp-row, .pp-row-three, .pp-coverage-grid { grid-template-columns: 1fr; }
      }
      @media (prefers-reduced-motion: reduce) { .pp-progress-bar { transition: none; } }
    `

    let localKeySeed = 0
    function nextLocalKey() {
      localKeySeed += 1
      return `new-repo-${Date.now()}-${localKeySeed}`
    }

    function Modal({ title, t, onClose, children }) {
      const dialogRef = React.useRef(null)
      React.useEffect(() => {
        const onKey = (event) => { if (event.key === 'Escape') onClose() }
        document.addEventListener('keydown', onKey)
        const timer = setTimeout(() => {
          const target = dialogRef.current?.querySelector('input, select, textarea, button')
          if (target) target.focus()
        }, 20)
        return () => {
          document.removeEventListener('keydown', onKey)
          clearTimeout(timer)
        }
      }, [onClose])
      return h('div', {
        className: 'pp-modal-backdrop',
        onMouseDown: (event) => { if (event.target === event.currentTarget) onClose() },
      }, h('div', { className: 'pp-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pp-modal-title', tabIndex: -1, ref: dialogRef },
        h('div', { className: 'pp-modal-head' },
          h('h2', { className: 'pp-modal-title', id: 'pp-modal-title' }, title),
          h('button', { type: 'button', className: 'pp-btn ghost small', onClick: onClose, 'aria-label': t('close') }, '×')),
        children,
      ))
    }

    function Field({ label, children, hint }) {
      return h('div', { className: 'pp-field' },
        h('label', null, label),
        children,
        hint ? h('p', { className: 'pp-inline-note', style: { marginTop: '5px' } }, hint) : null)
    }

    function newRepoDraft() {
      return { _key: nextLocalKey(), name: '', remoteUrl: '', branch: 'main', kind: 'local', host: '', port: '', path: '' }
    }

    function repoToDraft(repo) {
      return {
        _key: repo.id,
        id: repo.id,
        name: repo.name || '',
        remoteUrl: repo.remoteUrl || '',
        branch: repo.branch || 'main',
        kind: repo.location?.kind === 'ssh' ? 'ssh' : 'local',
        host: repo.location?.host || '',
        port: repo.location?.port ?? '',
        path: repo.location?.path || '',
      }
    }

    function RepoForm({ repo, index, editing, t, onChange, onRemove, canRemove }) {
      const prefix = `pp-repo-${repo._key}`
      const set = (patch) => onChange({ ...repo, ...patch })
      return h('div', { className: 'pp-repo-form' },
        h('div', { className: 'pp-repo-form-head' },
          h('strong', { style: { fontSize: '13px' } }, `${t('repositories')} ${index + 1}`),
          h('button', {
            type: 'button', className: 'pp-btn ghost small danger', disabled: !canRemove,
            onClick: onRemove, title: canRemove ? t('removeRepoNote') : t('requiredRepo'),
          }, t('remove'))),
        h('div', { className: 'pp-row' },
          h(Field, { label: t('repoName') }, h('input', { id: `${prefix}-name`, className: 'pp-input', value: repo.name, onChange: (e) => set({ name: e.target.value }), maxLength: 120, autoComplete: 'off' })),
          h(Field, { label: t('remoteUrl') }, h('input', { id: `${prefix}-url`, className: 'pp-input pp-mono-input', value: repo.remoteUrl, onChange: (e) => set({ remoteUrl: e.target.value }), placeholder: t('remoteUrlPlaceholder'), spellCheck: false, autoCapitalize: 'off', autoComplete: 'off' }))),
        h(Field, { label: t('locationLabel') }, h('select', {
          id: `${prefix}-kind`, className: 'pp-select', style: { width: '100%', maxWidth: 'none' }, value: repo.kind,
          onChange: (e) => set({ kind: e.target.value }),
        }, h('option', { value: 'local' }, t('localHost')), h('option', { value: 'ssh' }, t('sshHost')))),
        repo.kind === 'ssh'
          ? h('div', { className: 'pp-row-three' },
              h(Field, { label: t('hostLabel') }, h('input', { id: `${prefix}-host`, className: 'pp-input pp-mono-input', value: repo.host, onChange: (e) => set({ host: e.target.value }), placeholder: t('hostPlaceholder'), spellCheck: false, autoComplete: 'off' })),
              h(Field, { label: t('portLabel') }, h('input', { id: `${prefix}-port`, className: 'pp-input', value: repo.port, inputMode: 'numeric', onChange: (e) => set({ port: e.target.value.replace(/[^0-9]/g, '') }), placeholder: '22' })),
              h(Field, { label: t('pathLabel') }, h('input', { id: `${prefix}-path`, className: 'pp-input pp-mono-input', value: repo.path, onChange: (e) => set({ path: e.target.value }), placeholder: t('pathPlaceholder'), spellCheck: false, autoCapitalize: 'off', autoComplete: 'off' })))
          : h('div', { className: 'pp-row' },
              h(Field, { label: t('pathLabel') }, h('input', { id: `${prefix}-path`, className: 'pp-input pp-mono-input', value: repo.path, onChange: (e) => set({ path: e.target.value }), placeholder: t('pathPlaceholder'), spellCheck: false, autoCapitalize: 'off', autoComplete: 'off' })),
              h(Field, { label: t('branchLabel') }, h('input', { id: `${prefix}-branch`, className: 'pp-input pp-mono-input', value: repo.branch, onChange: (e) => set({ branch: e.target.value }), spellCheck: false, autoCapitalize: 'off', autoComplete: 'off' }))),
        repo.kind === 'ssh'
          ? h(Field, { label: t('branchLabel') }, h('input', { id: `${prefix}-branch-ssh`, className: 'pp-input pp-mono-input', value: repo.branch, onChange: (e) => set({ branch: e.target.value }), spellCheck: false, autoCapitalize: 'off', autoComplete: 'off' }))
          : null,
        repo.id ? h('p', { className: 'pp-inline-note', style: { marginTop: '8px' } }, t('removeRepoNote')) : null,
      )
    }

    function ProjectDialog({ t, initialProject, perform, onClose, onDeleted }) {
      const editing = Boolean(initialProject)
      const [name, setName] = React.useState(initialProject?.name || '')
      const [repos, setRepos] = React.useState(() => (initialProject?.repositories?.length ? initialProject.repositories.map(repoToDraft) : [newRepoDraft()]))
      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState(null)
      const originalRepoIds = React.useMemo(() => new Set((initialProject?.repositories || []).map((repo) => repo.id)), [initialProject])

      const submit = async (refreshAfter) => {
        if (busy) return
        if (!name.trim()) { setError(t('projectName')); return }
        if (repos.length === 0) { setError(t('requiredRepo')); return }
        if (editing && [...originalRepoIds].some((id) => !repos.some((repo) => repo.id === id))) {
          if (!window.confirm(t('confirmRemoveRepo'))) return
        }
        setBusy(true)
        setError(null)
        try {
          const payloadRepos = repos.map((repo) => ({
            ...(repo.id ? { id: repo.id } : {}),
            name: repo.name.trim(),
            remoteUrl: repo.remoteUrl.trim(),
            branch: repo.branch.trim(),
            location: repo.kind === 'ssh'
              ? { kind: 'ssh', host: repo.host.trim(), port: repo.port === '' ? null : Number(repo.port), path: repo.path.trim() }
              : { kind: 'local', path: repo.path.trim() },
          }))
          if (editing) {
            await perform('project.update', { projectId: initialProject.id, name: name.trim(), repositories: payloadRepos })
          } else {
            const created = await perform('project.create', { name: name.trim(), repositories: payloadRepos })
            if (refreshAfter) await perform('refresh.start', { projectId: created.result.projectId })
          }
          onClose()
        } catch (cause) {
          setError(cause?.message || t('actionFailed'))
        } finally {
          setBusy(false)
        }
      }

      const removeProject = async () => {
        if (busy || !initialProject) return
        if (!window.confirm(t('confirmDeleteProject'))) return
        setBusy(true)
        setError(null)
        try {
          await perform('project.delete', { projectId: initialProject.id })
          onDeleted?.()
          onClose()
        } catch (cause) {
          setError(cause?.message || t('actionFailed'))
        } finally { setBusy(false) }
      }

      return h(Modal, { title: editing ? t('editTitle') : t('createTitle'), t, onClose },
        error ? h('div', { className: 'pp-alert pp-alert-danger', role: 'alert' }, error) : null,
        h(Field, { label: t('projectName') },
          h('input', { className: 'pp-input', value: name, onChange: (e) => setName(e.target.value), placeholder: t('projectNamePlaceholder'), maxLength: 100, autoComplete: 'off' })),
        h('div', { className: 'pp-section', style: { marginTop: '16px' } },
          h('h3', { className: 'pp-section-title' }, t('repositories')),
          repos.map((repo, index) => h(RepoForm, {
            key: repo._key, repo, index, editing, t,
            canRemove: repos.length > 1,
            onChange: (next) => setRepos((current) => current.map((item) => item._key === repo._key ? next : item)),
            onRemove: () => setRepos((current) => current.filter((item) => item._key !== repo._key)),
          })),
          h('div', { style: { marginTop: '10px' } },
            h('button', { type: 'button', className: 'pp-btn small', onClick: () => setRepos((current) => [...current, newRepoDraft()]) }, `+ ${t('addRepository')}`))),
        h('p', { className: 'pp-note' }, t('factsNote')),
        h('div', { className: 'pp-modal-footer' },
          editing ? h('button', { type: 'button', className: 'pp-btn danger', disabled: busy, onClick: removeProject }, t('deleteProject')) : null,
          h('span', { className: 'pp-spacer' }),
          h('button', { type: 'button', className: 'pp-btn', disabled: busy, onClick: onClose }, t('cancel')),
          editing
            ? h('button', { type: 'button', className: 'pp-btn primary', style: PRIMARY_STYLE, disabled: busy, onClick: () => submit(false) }, busy ? t('saving') : t('save'))
            : h('button', { type: 'button', className: 'pp-btn', disabled: busy, onClick: () => submit(false) }, busy ? t('saving') : t('saveOnly')),
          editing ? null : h('button', { type: 'button', className: 'pp-btn primary', style: PRIMARY_STYLE, disabled: busy, onClick: () => submit(true) }, busy ? t('saving') : t('saveAndRefresh'))))
    }

    function SettingsDialog({ t, config, keyConfigured, keySource, perform, onClose, onReconnect }) {
      const [apiKey, setApiKey] = React.useState('')
      const [baseUrl, setBaseUrl] = React.useState(config.deepseekBaseUrl || 'https://api.deepseek.com')
      const [model, setModel] = React.useState(config.deepseekModel || 'deepseek-chat')
      const [timezone, setTimezone] = React.useState(config.timezone || 'Asia/Shanghai')
      const [busy, setBusy] = React.useState('')
      const [error, setError] = React.useState(null)
      const [notice, setNotice] = React.useState(null)
      const [testResult, setTestResult] = React.useState(null)

      const saveKey = async () => {
        if (busy || !apiKey.trim()) return
        setBusy('key'); setError(null); setNotice(null); setTestResult(null)
        try {
          await perform('key.save', { apiKey: apiKey.trim() })
          setApiKey('')
          setNotice(t('keySaved'))
        } catch (cause) { setError(cause?.message || t('actionFailed')) } finally { setBusy('') }
      }
      const clearKey = async () => {
        if (busy || !window.confirm(t('clearKey') + '?')) return
        setBusy('clear'); setError(null); setNotice(null); setTestResult(null)
        try {
          await perform('key.clear', {})
          setNotice(t('keyCleared'))
        } catch (cause) { setError(cause?.message || t('actionFailed')) } finally { setBusy('') }
      }
      const test = async () => {
        if (busy) return
        setBusy('test'); setError(null); setTestResult(null); setNotice(null)
        try {
          const result = await perform('key.test', {})
          setTestResult(t('testOk', { model: result.result?.model || model }))
        } catch (cause) { setError(cause?.message || t('actionFailed')) } finally { setBusy('') }
      }
      const saveConfig = async () => {
        if (busy) return
        setBusy('config'); setError(null); setNotice(null)
        try {
          await perform('settings.save', { baseUrl: baseUrl.trim(), model: model.trim(), timezone: timezone.trim() })
          setNotice(t('configReconnect'))
          onReconnect?.()
          onClose()
        } catch (cause) {
          const message = cause?.message || t('actionFailed')
          if (cause instanceof TypeError) {
            setNotice(t('configReconnect'))
            onReconnect?.()
          } else {
            setError(message)
          }
        } finally { setBusy('') }
      }

      return h(Modal, { title: t('configTitle'), t, onClose },
        error ? h('div', { className: 'pp-alert pp-alert-danger', role: 'alert' }, error) : null,
        notice ? h('div', { className: 'pp-alert pp-alert-ok', role: 'status' }, notice) : null,
        testResult ? h('div', { className: 'pp-alert pp-alert-ok', role: 'status' }, testResult) : null,
        h('div', { className: 'pp-alert pp-alert-info' },
          h('span', null, keyConfigured ? t('keyStored', { source: keySource || 'DSH' }) : t('keyMissing')),
          keyConfigured ? h('button', { type: 'button', className: 'pp-btn small', disabled: Boolean(busy), onClick: clearKey }, t('clearKey')) : null),
        h(Field, { label: t('apiKey'), hint: t('apiKeyHint') },
          h('div', { style: { display: 'flex', gap: '8px', alignItems: 'stretch' } },
            h('input', { type: 'password', className: 'pp-input pp-mono-input', value: apiKey, onChange: (e) => setApiKey(e.target.value), placeholder: t('apiKeyPlaceholder'), autoComplete: 'new-password', spellCheck: false }),
            h('button', { type: 'button', className: 'pp-btn', disabled: Boolean(busy) || !apiKey.trim(), onClick: saveKey }, busy === 'key' ? t('saving') : t('saveKey')))),
        h('div', { style: { marginTop: '10px' } },
          h('button', { type: 'button', className: 'pp-btn small', disabled: Boolean(busy) || !keyConfigured, onClick: test }, busy === 'test' ? t('testing') : t('test'))),
        h('div', { className: 'pp-section', style: { marginTop: '16px' } },
          h('h3', { className: 'pp-section-title' }, t('modelConfigSection')),
          h('div', { className: 'pp-row' },
            h(Field, { label: t('baseUrl') }, h('input', { className: 'pp-input pp-mono-input', value: baseUrl, onChange: (e) => setBaseUrl(e.target.value), spellCheck: false, autoComplete: 'off' })),
            h(Field, { label: t('modelName') }, h('input', { className: 'pp-input pp-mono-input', value: model, onChange: (e) => setModel(e.target.value), spellCheck: false, autoComplete: 'off' }))),
          h(Field, { label: t('timezone') }, h('input', { className: 'pp-input pp-mono-input', value: timezone, onChange: (e) => setTimezone(e.target.value), spellCheck: false, autoComplete: 'off' })),
          h('p', { className: 'pp-note' }, t('configSaveNote')),
          h('p', { className: 'pp-note pp-warn-text' }, t('privacyNote'))),
        h('div', { className: 'pp-modal-footer' },
          h('span', { className: 'pp-spacer' }),
          h('button', { type: 'button', className: 'pp-btn', onClick: onClose }, t('close')),
          h('button', { type: 'button', className: 'pp-btn primary', style: PRIMARY_STYLE, disabled: Boolean(busy), onClick: saveConfig }, busy === 'config' ? t('saving') : t('saveConfig'))))
    }

    function EvidenceList({ t, evidence }) {
      if (!evidence || evidence.length === 0) return h('div', { className: 'pp-inline-note pp-warn-text', style: { marginTop: '8px' } }, t('noEvidence'))
      return h('div', { className: 'pp-evidence' },
        evidence.map((item, index) => h('div', { key: `${item.path}-${item.startLine}-${index}`, style: { marginTop: index ? '8px' : 0 } },
          h('div', { className: 'pp-evidence-path pp-code' }, `${item.path}:${item.startLine}${item.endLine && item.endLine !== item.startLine ? `–${item.endLine}` : ''}${item.quoteVerified ? ' ✓' : ''}`),
          item.quote ? h('pre', { className: 'pp-quote' }, item.quote) : null,
          !item.quoteVerified ? h('div', { className: 'pp-inline-note pp-warn-text', style: { marginTop: '3px' } }, t('quoteUnverified')) : null)))
    }

    function ObservationCard({ t, observation, priority }) {
      const statusLabel = observation.kind === 'fake_api'
        ? { direct_stub: t('obsFakeStub'), partial: t('obsFakePartial'), unverified: t('obsUnverified') }[observation.status] || observation.status
        : observation.kind === 'feature'
          ? { closed: t('obsFeatureClosed'), partial: t('obsFeaturePartial'), missing: t('obsFeatureMissing'), unverified: t('obsUnverified') }[observation.status] || observation.status
          : observation.kind === 'fix'
            ? { fixed: t('obsFixFixed'), partial: t('obsFixPartial'), unverified: t('obsUnverified') }[observation.status] || observation.status
            : observation.kind === 'test'
              ? { present: t('obsTestPresent'), missing: t('obsTestMissing'), unverified: t('obsUnverified') }[observation.status] || observation.status
              : { high: t('obsHigh'), medium: t('obsMedium'), low: t('obsLow') }[observation.status] || observation.status
      const tone = statusTone(observation.status)
      return h('article', { className: 'pp-obs' },
        h('div', { className: 'pp-obs-head' },
          h('h4', { className: 'pp-obs-title' }, observation.title),
          h('div', { className: 'pp-badges' },
            priority ? h(Badge, { tone: 'info' }, t('priority')) : null,
            h(Badge, { tone }, statusLabel),
            h(Badge, { tone: observation.confidence < 0.5 || observation.unverified ? 'warn' : 'neutral' }, `${t('confidence')} ${Math.round((observation.confidence || 0) * 100)}%`))),
        h('p', { className: 'pp-obs-summary' }, observation.summary),
        h(EvidenceList, { t, evidence: observation.evidence }),
        observation.gaps?.length ? h('ul', { className: 'pp-gaps' }, observation.gaps.map((gap, i) => h('li', { key: i }, gap))) : null)
    }

    const GROUPS = [
      ['feature', 'feature'],
      ['fix', 'fix'],
      ['fake_api', 'fake'],
      ['risk', 'risk'],
      ['management', 'management'],
      ['test', 'test'],
    ]

    function AnalysisView({ t, analysis, locale, stale }) {
      if (!analysis) return null
      const priorities = new Set(analysis.priorityObservationIds || [])
      const observations = analysis.observations || []
      const grouped = (kind) => observations.filter((item) => item.kind === kind)
      return h('div', { className: 'pp-analysis' },
        stale ? h('div', { className: 'pp-alert pp-alert-warn', style: { marginTop: 0 } }, t('staleTitle')) : null,
        h('div', { className: 'pp-badges' },
          h(Badge, { tone: analysis.status === 'limited' ? 'warn' : 'ok' },
            analysis.status === 'limited' ? t('statusLimited') : analysis.status === 'no_reviewable_code' ? t('factsOnly') : t('analysisCompleted')),
          analysis.model ? h(Badge, null, `${t('model')} ${analysis.model}`) : null,
          analysis.calls ? h(Badge, null, `${t('calls')} ${analysis.calls}`) : null),
        analysis.summary ? h('div', null, h('h4', null, t('summary')), h('p', null, analysis.summary)) : null,
        analysis.bottomLine ? h('div', null, h('h4', null, t('bottomLine')), h('p', null, analysis.bottomLine)) : null,
        analysis.managementSummary ? h('div', null, h('h4', null, t('managementSummary')), h('p', null, analysis.managementSummary)) : null,
        observations.length === 0 ? h('p', { className: 'pp-note' }, t('noObservations')) : null,
        GROUPS.map(([kind, label]) => {
          const items = grouped(kind)
          if (items.length === 0) return null
          return h('div', { key: kind },
            h('h4', null, t(label)),
            kind === 'fake_api' ? h('p', { className: 'pp-inline-note' }, t('fromModel')) : null,
            items.map((item) => h(ObservationCard, { key: item.id, t, observation: item, priority: priorities.has(item.id) })))
        }),
        analysis.openQuestions?.length ? h('div', null,
          h('h4', null, t('openQuestions')),
          h('ul', { className: 'pp-gaps', style: { color: 'var(--dsw-alias-label-secondary)' } }, analysis.openQuestions.map((q, i) => h('li', { key: i }, q)))) : null,
        analysis.limitations?.length ? h('p', { className: 'pp-note pp-warn-text' }, analysis.limitations.join('；')) : null)
    }

    function verdictLabel(t, verdict) {
      return {
        normal: t('verdictNormal'),
        slow: t('verdictSlow'),
        ahead: t('verdictAhead'),
        unknown: t('verdictUnknown'),
      }[verdict] || t('verdictUnknown')
    }

    function verdictTone(verdict) {
      return verdict === 'slow' ? 'warn' : verdict === 'ahead' || verdict === 'normal' ? 'ok' : 'neutral'
    }

    function aggregateProjectVerdict(reports) {
      const verdicts = reports.map((report) => report?.analysis?.verdict).filter((value) => value && value !== 'unknown')
      if (verdicts.length === 0) return 'unknown'
      if (verdicts.includes('slow')) return 'slow'
      if (verdicts.every((value) => value === 'ahead')) return 'ahead'
      return 'normal'
    }

    function EvidenceInline({ t, evidence }) {
      if (!Array.isArray(evidence) || evidence.length === 0) return null
      const seen = new Set()
      const labels = []
      for (const item of evidence) {
        const label = `${item.path}:${item.startLine}${item.endLine && item.endLine !== item.startLine ? `–${item.endLine}` : ''}`
        if (seen.has(label)) continue
        seen.add(label)
        labels.push(label)
        if (labels.length >= 3) break
      }
      return h('div', { className: 'pp-evidence-inline' }, `${t('evidenceShort')}：${labels.join(' · ')}`)
    }

    function BriefSection({ title, items, empty, children }) {
      return h('section', { className: 'pp-brief-section' },
        h('h4', null, `${title}${items.length ? ` (${items.length})` : ''}`),
        items.length === 0 ? h('p', { className: 'pp-note' }, empty) : h('ul', { className: 'pp-brief-list' }, items.map(children)))
    }

    function BriefView({ t, analysis, showVerdict = true }) {
      if (!analysis || !Array.isArray(analysis.interfaces) || !Array.isArray(analysis.fixes) || !Array.isArray(analysis.risks)) {
        return h('div', { className: 'pp-alert pp-alert-warn', style: { marginTop: 0 } }, t('oldReportNeedRefresh'))
      }
      const severity = (value) => value === 'high' ? t('severityHigh') : value === 'medium' ? t('severityMedium') : t('severityLow')
      const change = (value) => value === 'added' ? t('changeAdded') : value === 'removed' ? t('changeRemoved') : t('changeModified')
      return h('div', { className: 'pp-brief' },
        showVerdict ? h('div', { className: 'pp-brief-verdict' },
          h(Badge, { tone: verdictTone(analysis.verdict) }, verdictLabel(t, analysis.verdict)),
          h('div', { className: 'pp-brief-verdict-text' }, analysis.verdictSummary || '')) : null,
        h(BriefSection, {
          title: t('interfacesTitle'), items: analysis.interfaces, empty: t('noInterfaces'),
        }, (item, index) => h('li', { className: 'pp-brief-item', key: index },
          h('div', { className: 'pp-brief-item-head' },
            h(Badge, { tone: item.change === 'removed' ? 'warn' : 'info' }, change(item.change)),
            h('span', { className: 'pp-brief-interface' }, item.name),
            h('span', { className: 'pp-brief-feature' }, item.feature)),
          h(EvidenceInline, { t, evidence: item.evidence }))),
        h(BriefSection, {
          title: t('fixesTitle'), items: analysis.fixes, empty: t('noFixes'),
        }, (item, index) => h('li', { className: 'pp-brief-item', key: index },
          h('div', null,
            h('span', null, item.problem),
            h('span', { className: 'pp-brief-arrow' }, '→'),
            h('span', { className: 'pp-brief-muted' }, item.resolution)),
          h(EvidenceInline, { t, evidence: item.evidence }))),
        h(BriefSection, {
          title: t('risksTitle'), items: analysis.risks, empty: t('noRisks'),
        }, (item, index) => h('li', { className: 'pp-brief-item', key: index },
          h('div', { className: 'pp-brief-item-head' },
            h(Badge, { tone: item.severity === 'high' ? 'danger' : item.severity === 'medium' ? 'warn' : 'neutral' }, severity(item.severity)),
            h('span', { className: 'pp-brief-feature' }, item.issue),
            item.impact ? h('span', { className: 'pp-brief-muted' }, item.impact) : null),
          h(EvidenceInline, { t, evidence: item.evidence }))),
      )
    }

    function CoverageBlock({ t, report }) {
      const coverage = report.coverage || {}
      const notSent = coverage.notSentByChunkLimit || []
      const hasLimits = Boolean(coverage.limited?.length || coverage.omitted?.length || notSent.length || (coverage.sentFiles ?? 0) < (coverage.totalFiles ?? 0))
      const allRead = (coverage.sentFiles ?? 0) >= (coverage.totalFiles ?? 0) && !hasLimits
      return h('div', { className: 'pp-section' },
        h('div', { className: 'pp-badges' },
          allRead
            ? h(Badge, { tone: 'ok' }, t('allFilesRead', { n: coverage.totalFiles ?? 0 }))
            : h(React.Fragment, null,
                h(Badge, { tone: 'warn' }, t('coverageLimited')),
                h(Badge, null, `${t('sentFiles')} ${coverage.sentFiles ?? 0}/${coverage.totalFiles ?? 0}`))),
        !allRead ? h('details', null,
          h('summary', null, t('coverageDetails')),
          h('div', { className: 'pp-coverage-grid' },
            coverage.omitted?.length ? h('div', null,
              h('div', { className: 'pp-fact-label' }, `${t('omittedFiles')} (${coverage.omitted.length})`),
              h('ul', { className: 'pp-small-list' }, coverage.omitted.slice(0, 60).map((item, i) => h('li', { key: i }, `${item.path} — ${item.reason}`)))) : null,
            coverage.limited?.length ? h('div', null,
              h('div', { className: 'pp-fact-label' }, `${t('limitedFiles')} (${coverage.limited.length})`),
              h('ul', { className: 'pp-small-list' }, coverage.limited.slice(0, 60).map((item, i) => h('li', { key: i }, `${item.path} — ${item.reasons.join('；')}`)))) : null,
            notSent.length ? h('div', null,
              h('div', { className: 'pp-fact-label' }, `${t('notSentFiles')} (${notSent.length})`),
              h('ul', { className: 'pp-small-list' }, notSent.slice(0, 60).map((item, i) => h('li', { key: i }, item)))) : null),
          h('p', { className: 'pp-note' }, t('limitNote'))) : null)
    }

    function runStatusLabel(t, status) {
      return {
        running: t('statusRunning'), queued: t('statusQueued'), done: t('statusDone'),
        no_changes: t('statusNoChanges'), limited: t('statusLimited'), needs_key: t('statusNeedsKey'),
        failed: t('statusFailed'), completed: t('statusComplete'), partial: t('statusPartial'),
      }[status] || status || ''
    }

    function stageLabel(t, stage) {
      const key = `stage_${stage || 'queued'}`
      const value = t(key)
      return value === key ? (stage || '') : value
    }

    function repoStatus(t, repo, runEntry) {
      const report = repo.report
      if (runEntry && ['queued', 'running'].includes(runEntry.status)) {
        return { label: runStatusLabel(t, runEntry.status), tone: 'info' }
      }
      if (runEntry?.status === 'failed') return { label: t('statusFailed'), tone: 'danger' }
      if (runEntry?.status === 'needs_key') return { label: t('statusNeedsKey'), tone: 'warn' }
      if (runEntry?.status === 'no_changes') return { label: t('statusNoChanges'), tone: 'ok' }
      if (runEntry?.status === 'limited') return { label: t('statusLimited'), tone: 'warn' }
      if (runEntry?.status === 'done') return { label: t('statusDone'), tone: 'ok' }
      if (!report) return { label: t('noReportYet'), tone: 'neutral' }
      if (report.analysisStatus === 'failed') return { label: t('statusFailed'), tone: 'danger' }
      if (report.analysisStatus === 'needs_key') return { label: t('statusNeedsKey'), tone: 'warn' }
      if (report.analysisStatus === 'no_changes') return { label: t('statusNoChanges'), tone: 'ok' }
      if (report.analysisStatus === 'limited') return { label: t('statusLimited'), tone: 'warn' }
      if (report.analysisStatus === 'pending') return { label: t('factsOnly'), tone: 'warn' }
      return { label: t('statusDone'), tone: 'ok' }
    }

    function RepoCard({ repo, run, t, locale, onRetry, retryDisabled, showVerdict }) {
      const report = repo.report
      const stale = repo.staleAnalysis
      const runEntry = run?.repos?.[repo.id]
      const active = Boolean(run && run.status === 'running' && runEntry && ['queued', 'running'].includes(runEntry.status))
      const status = repoStatus(t, repo, runEntry)
      const [filter, setFilter] = React.useState('all')
      const commits = report?.commits || []
      const categoryCounts = React.useMemo(() => {
        const counts = {}
        for (const commit of commits) counts[declaredTypeLabel(commit.declaredType)] = (counts[declaredTypeLabel(commit.declaredType)] || 0) + 1
        return counts
      }, [commits])
      React.useEffect(() => {
        if (filter !== 'all' && !categoryCounts[filter]) setFilter('all')
      }, [filter, categoryCounts])
      const visibleCommits = filter === 'all' ? commits : commits.filter((commit) => declaredTypeLabel(commit.declaredType) === filter)
      const local = report?.local
      const location = repo.location?.kind === 'ssh'
        ? `${repo.location.host}${repo.location.port ? `:${repo.location.port}` : ''} · ${repo.location.path}`
        : repo.location?.path
      const insecureHttp = /^http:\/\//i.test(repo.remoteUrl)
        && !/^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::|\/|$)/i.test(repo.remoteUrl)
      const commitPane = report && (commits.length > 0 || report.commitTotal > 0)
        ? h('div', { className: 'pp-section' },
            h('h4', { className: 'pp-section-title' }, `${t('commits')} · ${report.commitTotal ?? report.commits.length}`),
            report.commitTotal > report.commits.length
              ? h('p', { className: 'pp-note pp-warn-text' }, `${t('commitTotal')}: ${report.commitTotal}; ${t('commitClipped', { n: report.commits.length })}`)
              : null,
            h('div', { className: 'pp-chips', role: 'group', 'aria-label': t('commits') },
              h('button', { type: 'button', className: 'pp-chip', 'aria-pressed': filter === 'all', onClick: () => setFilter('all') }, `${t('all')} ${commits.length}`),
              Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]).map(([type, count]) => h('button', {
                key: type, type: 'button', className: 'pp-chip', 'aria-pressed': filter === type, onClick: () => setFilter(type),
              }, `${type === 'other' ? t('other') : type} ${count}`))),
            visibleCommits.length === 0
              ? h('p', { className: 'pp-note' }, t('noCommitsFilter'))
              : h('ul', { className: 'pp-commits' },
                  visibleCommits.map((commit) => h('li', { key: commit.sha, className: 'pp-commit' },
                    h('div', { className: 'pp-commit-row' },
                      h('span', { title: `${t('declaredType')}: ${commit.declaredType || t('other')}` },
                        h(Badge, { tone: commit.declaredType ? 'info' : 'neutral' }, commit.declaredType ? declaredTypeLabel(commit.declaredType) : t('other'))),
                      h('div', { className: 'pp-commit-subject' },
                        h('div', null, commit.subject),
                        h('div', { className: 'pp-commit-meta' },
                          `${commit.author} · ${formatDateTime(commit.committedAt || commit.authoredAt, locale)} · `,
                          h('code', { className: 'pp-code', title: commit.sha }, commit.shortSha),
                          commit.merge ? ` · ${t('merge')}` : ''),
                        commit.body ? h('details', null, h('summary', null, t('details')), h('p', { className: 'pp-commit-body' }, commit.body)) : null)))))
          )
        : null
      return h('section', { className: 'pp-card', 'aria-label': repo.name },
        h('div', { className: 'pp-repo-head' },
          h('div', { style: { minWidth: 0, flex: '1 1 450px' } },
            h('h3', { className: 'pp-repo-title' }, repo.name),
            h('div', { className: 'pp-repo-meta' },
              h('span', null, h('span', { className: 'pp-label' }, `${t('locationLabel')}：`), h('span', { className: 'pp-code' }, location)),
              h('span', null, h('span', { className: 'pp-label' }, `${t('branch')}：`), h('code', { className: 'pp-code' }, repo.branch))),
            h('div', { className: 'pp-repo-meta' },
              h('span', null, h('span', { className: 'pp-label' }, `${t('remoteUrl')}：`), h('span', { className: 'pp-code', title: repo.remoteUrl }, repo.remoteUrl)))),
          h('div', { className: 'pp-badges' },
            h(Badge, { tone: status.tone }, status.label),
            insecureHttp ? h(Badge, { tone: 'warn' }, t('httpWarning')) : null,
            !active && runEntry && ['failed', 'needs_key'].includes(runEntry.status)
              ? h('button', { type: 'button', className: 'pp-btn small', disabled: retryDisabled, onClick: () => onRetry?.(repo.id) }, t('retryRepo'))
              : null)),
        active ? h('div', { className: 'pp-run' },
          h('div', { className: 'pp-run-head' },
            h('span', null, stageLabel(t, runEntry.stage)),
            h('span', { className: 'pp-label' }, `${runEntry.progress ?? 0}%${runEntry.chunk && runEntry.chunkTotal ? ` · ${t('chunk', { n: runEntry.chunk, total: runEntry.chunkTotal })}` : ''}`)),
          h(Progress, { value: runEntry.progress })) : null,
        runEntry?.error ? h('div', { className: `pp-alert ${runEntry.status === 'needs_key' ? 'pp-alert-warn' : 'pp-alert-danger'}` },
          h('span', null, runEntry.error)) : null,
        !report ? h('p', { className: 'pp-note' }, t('awaitingRefresh')) : h(React.Fragment, null,
          h('div', { className: 'pp-section' },
            h('div', { className: 'pp-facts' },
              h('div', null, h('div', { className: 'pp-fact-label' }, t('base')), h('div', { className: 'pp-fact-value pp-code' }, shortSha(report.baseSha))),
              h('div', null, h('div', { className: 'pp-fact-label' }, t('head')), h('div', { className: 'pp-fact-value pp-code', title: report.headSha }, shortSha(report.headSha))),
              h('div', null, h('div', { className: 'pp-fact-label' }, t('fetched')), h('div', { className: 'pp-fact-value' }, formatDateTime(report.fetchedAt, locale))),
              h('div', null, h('div', { className: 'pp-fact-label' }, t('weekStart')), h('div', { className: 'pp-fact-value' }, formatFullDate(report.weekStart, locale)))),
            h('p', { className: 'pp-note' }, `${t('weekNote')} ${t('factsNote')}`),
            report.historyRewritten ? h('div', { className: 'pp-alert pp-alert-warn' }, report.historyRewritten ? t('historyRewritten') : '') : null,
            local ? h('div', { className: 'pp-alert pp-alert-info' },
              h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
                local.ahead > 0 ? h(Badge, { tone: 'warn' }, t('localAhead', { n: local.ahead })) : null,
                local.behind > 0 ? h(Badge, { tone: 'warn' }, t('localBehind', { n: local.behind })) : null,
                local.dirtyCount > 0 ? h(Badge, { tone: 'warn' }, t('localDirty', { n: local.dirtyCount })) : null,
                !local.localSha ? h(Badge, { tone: 'neutral' }, t('localNoBranch')) : null),
              h('span', { className: 'pp-inline-note' }, t('localNote'))) : null),
          commitPane,
          h('div', { className: 'pp-section' },
            h('h4', { className: 'pp-section-title' }, t('analysis')),
            report.analysisStatus === 'no_changes'
              ? h('div', null,
                  h('div', { className: 'pp-alert pp-alert-info', style: { marginTop: 0 } }, t('noChanges')),
                  h('p', { className: 'pp-note' }, t('noChangesHint')))
              : report.analysisStatus === 'needs_key'
                ? h('div', { className: 'pp-alert pp-alert-warn', style: { marginTop: 0 } }, t('needsKey'))
                : report.analysisStatus === 'failed'
                  ? h('div', null,
                      h('div', { className: 'pp-alert pp-alert-danger', style: { marginTop: 0 } }, `${t('failed')}${report.analysisError ? ` ${report.analysisError}` : ''}`),
                      stale ? h('div', null,
                        h('div', { className: 'pp-alert pp-alert-warn' }, t('staleTitle')),
                        h(BriefView, { t, analysis: stale.analysis, showVerdict })) : null)
                  : report.analysisStatus === 'pending' && active
                    ? h('p', { className: 'pp-note' }, t('analysisPending'))
                    : report.analysis
                      ? h(BriefView, { t, analysis: report.analysis, showVerdict })
                      : stale
                        ? h('div', null,
                            h('div', { className: 'pp-alert pp-alert-warn' }, t('staleTitle')),
                            h(BriefView, { t, analysis: stale.analysis, showVerdict }))
                        : h('p', { className: 'pp-note' }, t('factsOnly')),
            report.analysis && (report.analyzedAt || report.requestedModel) ? h('p', { className: 'pp-note' },
              `${t('analyzedAt')} ${formatFullDate(report.analyzedAt, locale)}${report.requestedModel ? ` · ${t('model')} ${report.requestedModel}` : ''}${report.analysis?.usage ? ` · ${t('usage')} ${report.analysis.usage.promptTokens || 0}+${report.analysis.usage.completionTokens || 0}` : ''}`) : null),
          h(CoverageBlock, { t, report })),
      )
    }

    function ProjectProgressPanel(props) {
      const context = props.context
      const { t, locale } = useLocale(context)
      const [data, setData] = React.useState(null)
      const [selectedId, setSelectedId] = React.useState(null)
      const [loading, setLoading] = React.useState(true)
      const [error, setError] = React.useState(null)
      const [notice, setNotice] = React.useState(null)
      const [modal, setModal] = React.useState(null)
      const [actionBusy, setActionBusy] = React.useState(false)
      const selectedRef = React.useRef(null)
      const sequenceRef = React.useRef(0)
      const mountedRef = React.useRef(true)

      React.useEffect(() => () => { mountedRef.current = false }, [])

      const load = React.useCallback(async (projectId, quiet) => {
        const seq = ++sequenceRef.current
        if (!quiet) setLoading(true)
        try {
          const payload = await requestState(projectId)
          if (!mountedRef.current || seq !== sequenceRef.current) return
          setData(payload)
          setError(null)
          if (payload.project?.id) {
            selectedRef.current = payload.project.id
            setSelectedId(payload.project.id)
          }
        } catch (cause) {
          if (!mountedRef.current || seq !== sequenceRef.current) return
          if (cause?.message === 'AUTH') setError(t('auth'))
          else if (!quiet) setError(cause?.message || t('loadFailed'))
          else setError(cause?.message || t('loadFailed'))
        } finally {
          if (mountedRef.current && seq === sequenceRef.current) setLoading(false)
        }
      }, [t])

      React.useEffect(() => {
        mountedRef.current = true
        void load(null, false)
        return () => { mountedRef.current = false }
      }, [])

      const activeRunId = data?.project?.activeRun?.id || null
      React.useEffect(() => {
        if (!activeRunId) return undefined
        const timer = setInterval(() => {
          if (document.visibilityState !== 'hidden') void load(selectedRef.current, true)
        }, 1000)
        return () => clearInterval(timer)
      }, [activeRunId, load])

      const perform = async (action, fields) => {
        const payload = await requestAction(action, fields)
        if (mountedRef.current) {
          setData(payload)
          if (payload.project?.id) {
            selectedRef.current = payload.project.id
            setSelectedId(payload.project.id)
          }
          setError(null)
        }
        return payload
      }

      const changeProject = (id) => {
        selectedRef.current = id
        setSelectedId(id)
        setNotice(null)
        void load(id, false)
      }

      const refresh = async () => {
        if (!data?.project || actionBusy) return
        setActionBusy(true)
        setNotice(null)
        try {
          const payload = await perform('refresh.start', { projectId: data.project.id })
          setNotice({ tone: 'info', text: payload.result?.existing ? t('refreshExisting') : t('refreshStarted') })
        } catch (cause) {
          setNotice({ tone: 'danger', text: cause?.message === 'AUTH' ? t('auth') : cause?.message || t('actionFailed') })
        } finally {
          setActionBusy(false)
        }
      }

      const retryRepo = async (repoId) => {
        if (!project || actionBusy) return
        setActionBusy(true)
        setNotice(null)
        try {
          const payload = await perform('refresh.start', { projectId: project.id, repoIds: [repoId] })
          setNotice({ tone: 'info', text: payload.result?.existing ? t('refreshExisting') : t('refreshStarted') })
        } catch (cause) {
          setNotice({ tone: 'danger', text: cause?.message === 'AUTH' ? t('auth') : cause?.message || t('actionFailed') })
        } finally {
          setActionBusy(false)
        }
      }

      const reconnect = () => {
        for (const delay of [500, 1400, 3200, 6500]) {
          setTimeout(() => { if (mountedRef.current) void load(selectedRef.current, true) }, delay)
        }
      }

      const project = data?.project || null
      const run = project?.latestRun || null
      const active = project?.activeRun || null
      const reports = project ? project.repositories.map((repo) => repo.report).filter(Boolean) : []
      const analyzedCount = reports.filter((report) => ['complete', 'limited', 'no_reviewable_code'].includes(report.analysisStatus)).length
      const highRiskCount = reports.reduce((sum, report) => sum + (report.analysis?.risks?.filter((item) => item.severity === 'high').length || 0), 0)
      const verdictCounts = { normal: 0, slow: 0, ahead: 0 }
      for (const report of reports) {
        const verdict = report.analysis?.verdict
        if (verdictCounts[verdict] !== undefined) verdictCounts[verdict] += 1
      }
      const reportsWithVerdict = reports.filter((report) => report.analysis?.verdict)
      const projectVerdict = aggregateProjectVerdict(reports)
      const projectVerdictText = reportsWithVerdict.length === 0
        ? t('noVerdictYet')
        : reportsWithVerdict.length === 1
          ? reportsWithVerdict[0].analysis.verdictSummary
          : `${t('verdictCounts', verdictCounts)}。${t('verdictNoBaseline')}`
      const commitTotal = project ? project.repositories.reduce((sum, repo) => sum + (repo.report?.commitTotal || 0), 0) : 0
      const unsharedRepos = project ? project.repositories.filter((repo) => repo.report?.local && (repo.report.local.ahead > 0 || repo.report.local.dirtyCount > 0)).length : 0
      const runEntries = run ? Object.values(run.repos || {}) : []
      const runProgress = runEntries.length ? Math.round(runEntries.reduce((sum, entry) => sum + (entry.progress || 0), 0) / runEntries.length) : 0
      const failedRun = run && ['failed', 'partial'].includes(run.status) && !active

      const rootStyle = h('style', null, CSS)

      if (loading && !data) {
        return h('div', { className: 'pp-root' }, rootStyle, h('div', { className: 'pp-loading' }, t('loading')))
      }

      if (!data) {
        return h('div', { className: 'pp-root' }, rootStyle,
          h('div', { className: 'pp-wrap' },
            h('div', { className: 'pp-empty' },
              h('h3', null, t('loadFailed')),
              h('p', { role: 'alert' }, error || t('loadFailed')),
              h('div', { className: 'pp-actions' },
                h('button', { type: 'button', className: 'pp-btn primary', style: PRIMARY_STYLE, onClick: () => void load(null, false) }, t('retry'))))))
      }

      return h('div', { className: 'pp-root' }, rootStyle,
        h('div', { className: 'pp-wrap' },
          h('div', { className: 'pp-top' },
            h('div', null,
              h('h1', { className: 'pp-title' }, t('title')),
              h('p', { className: 'pp-sub' }, t('intro'))),
            h('div', { className: 'pp-actions' },
              h('button', { type: 'button', className: 'pp-btn primary', style: PRIMARY_STYLE, onClick: () => setModal({ type: 'project', project: null }) }, `+ ${t('newProject')}`),
              h('button', { type: 'button', className: 'pp-btn', onClick: () => setModal({ type: 'settings' }) }, t('settings')))),
          data.storageError ? h('div', { className: 'pp-alert pp-alert-danger', role: 'alert' }, data.storageError) : null,
          error && data ? h('div', { className: 'pp-alert pp-alert-danger', role: 'alert' },
            h('span', null, error),
            h('button', { type: 'button', className: 'pp-btn small', onClick: () => void load(selectedRef.current, false) }, t('retry'))) : null,
          notice ? h('div', { className: `pp-alert pp-alert-${notice.tone || 'info'}`, role: notice.tone === 'danger' ? 'alert' : 'status' },
            h('span', null, notice.text),
            h('button', { type: 'button', className: 'pp-btn ghost small', onClick: () => setNotice(null), 'aria-label': t('close') }, '×')) : null,
          !data.keyConfigured ? h('div', { className: 'pp-alert pp-alert-warn', role: 'status' },
            h('div', null,
              h('strong', null, t('noKey')),
              h('span', { style: { marginLeft: '8px' } }, t('noKeyBody'))),
            h('button', { type: 'button', className: 'pp-btn small', onClick: () => setModal({ type: 'settings' }) }, t('openSettings'))) : null,
          h('div', { className: 'pp-topbar' },
            h('div', { className: 'pp-topbar-left' },
              h('label', { className: 'pp-label', htmlFor: 'pp-project-select' }, t('selectProject')),
              h('select', {
                id: 'pp-project-select', className: 'pp-select', value: selectedId || '', disabled: data.projects.length === 0,
                onChange: (event) => changeProject(event.target.value),
              }, data.projects.length === 0
                ? h('option', { value: '' }, t('noProjects'))
                : data.projects.map((item) => h('option', { key: item.id, value: item.id }, `${item.name} · ${item.repoCount}`)))),
            project ? h('div', { className: 'pp-topbar-right' },
              h('button', { type: 'button', className: 'pp-btn small', disabled: Boolean(active) || actionBusy, onClick: () => setModal({ type: 'project', project }) }, t('editProject')),
              h('button', {
                type: 'button', className: 'pp-btn primary', style: PRIMARY_STYLE, disabled: Boolean(active) || actionBusy, onClick: refresh,
              }, active || actionBusy ? t('refreshing') : t('refreshAll'))) : null),
          !project ? h('div', { className: 'pp-empty' },
            h('h3', null, t('noProjects')),
            h('p', null, t('noProjectsBody')),
            h('div', { className: 'pp-actions' },
              h('button', { type: 'button', className: 'pp-btn primary', style: PRIMARY_STYLE, onClick: () => setModal({ type: 'project', project: null }) }, `+ ${t('newProject')}`))) : h(React.Fragment, null,
            h('p', { className: 'pp-note' }, `${t('weekNote')} ${t('costNote')}`),
            active ? h('div', { className: 'pp-card pp-run', role: 'status' },
              h('div', { className: 'pp-run-head' },
                h('strong', null, `${t('runProgress')} · ${runProgress}%`),
                h('span', { className: 'pp-label' }, `${t('runStarted')} ${formatDateTime(active.startedAt, locale)}`)),
              h(Progress, { value: runProgress }),
              h('p', { className: 'pp-note' }, t('factsNote'))) : null,
            failedRun ? h('div', { className: `pp-alert ${run.status === 'failed' ? 'pp-alert-danger' : 'pp-alert-warn'}`, role: 'status' },
              h('span', null, `${t('lastRefresh')}：${runStatusLabel(t, run.status)} · ${formatDateTime(run.finishedAt || run.startedAt, locale)}`)) : null,
            unsharedRepos > 0 ? h('div', { className: 'pp-alert pp-alert-warn' },
              h('span', null, `${t('unsharedRepos')}：${unsharedRepos}`)) : null,
            h('div', { className: 'pp-stats' },
              h('div', { className: 'pp-stat' }, h('div', { className: 'pp-stat-value' }, project.repositories.length), h('div', { className: 'pp-stat-label' }, t('totalRepos'))),
              h('div', { className: 'pp-stat' }, h('div', { className: 'pp-stat-value' }, commitTotal), h('div', { className: 'pp-stat-label' }, t('commits'))),
              h('div', { className: 'pp-stat' }, h('div', { className: 'pp-stat-value' }, `${analyzedCount}/${project.repositories.length}`), h('div', { className: 'pp-stat-label' }, t('analysisRepos'))),
              h('div', { className: 'pp-stat' }, h('div', { className: 'pp-stat-value' }, highRiskCount), h('div', { className: 'pp-stat-label' }, t('highRisk')))),
            h('div', { className: 'pp-project-verdict' },
              h('div', { className: 'pp-project-verdict-main' },
                h('strong', null, t('projectVerdict')),
                h(Badge, { tone: verdictTone(projectVerdict) }, verdictLabel(t, projectVerdict))),
              h('div', { className: 'pp-project-verdict-text' },
                projectVerdictText,
                h('div', { className: 'pp-inline-note', style: { marginTop: '4px' } }, t('verdictNoBaseline')))),
            h('p', { className: 'pp-note' }, `${t('factsNote')} · ${t('fromModel')}`),
            project.repositories.map((repo) => h(RepoCard, {
              key: repo.id, repo, run, t, locale, onRetry: retryRepo, retryDisabled: actionBusy,
              showVerdict: project.repositories.length > 1,
            })))),
        modal?.type === 'project' ? h(ProjectDialog, {
          t, initialProject: modal.project, perform, onClose: () => setModal(null),
          onDeleted: () => {
            if (modal.project?.id === selectedRef.current) {
              selectedRef.current = null
              setSelectedId(null)
            }
            setTimeout(() => void load(null, false), 0)
          },
        }) : null,
        modal?.type === 'settings' ? h(SettingsDialog, {
          t, config: data.config, keyConfigured: data.keyConfigured, keySource: data.keySource,
          perform, onClose: () => setModal(null), onReconnect: reconnect,
        }) : null,
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'project-progress: dictionaries')
        const translate = ctx.locale.bind(NS)
        ctx.effect(
          () => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
            name: 'sidebar.panellist', id: PANEL_ID, order: 23, locale: NS,
            label: () => translate('panel'),
          }, ProjectIcon)),
          'project-progress: sidebar entry',
        )
        ctx.effect(
          () => ctx.slots.inject('main', () => ctx.slots.register({
            name: 'main', key: PANEL_ID, locale: NS,
            inject: () => ({ context: ctx }),
          }, ProjectProgressPanel)),
          'project-progress: main panel',
        )
      },
    }
  },
})

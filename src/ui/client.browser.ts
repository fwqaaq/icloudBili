;(function () {
  interface HighlightItem {
    title: string
    subtitle: string
    badge?: string
    tone?: string
  }

  interface InitialPageConfig {
    name?: string
    badgePrefix?: string
    version?: string
    build?: number
    updatedAt?: string
    subtitle?: string
    icloudUrl?: string
    apiBaseUrl?: string
    helpGuideUrl?: string
    highlights?: HighlightItem[]
    notes?: string[]
    editable?: boolean
    requiresApiToken?: boolean
    stripePaywall?: boolean
    checkoutUrl?: string
    portalUrl?: string
    dash4k?: boolean
    origin?: string
  }

  interface LicenseStatusResponse {
    ok?: boolean
    valid?: boolean
    error?: string
    activations?: { used?: number; max?: number }
  }

  interface DownloadPageItem {
    page: number
    part?: string
  }

  interface DownloadApiResponse {
    ok?: boolean
    error?: string
    checkoutUrl?: string
    bvid?: string
    title?: string
    qualityLabel?: string
    qn?: number | string
    page?: number
    totalPages?: number
    proxyUrl?: string
    fileName?: string
    pages?: DownloadPageItem[]
  }

  function byId<T extends HTMLElement>(id: string): T | null {
    return document.getElementById(id) as T | null
  }

  function formatErrorMessage(err: unknown): string {
    return err instanceof Error ? err.message : String(err)
  }

  const initialConfigEl = byId<HTMLElement>('initialConfig')
  const cfg: InitialPageConfig = JSON.parse(initialConfigEl?.textContent || '{}') as InitialPageConfig

  /* Tab switching (+ #shortcut / ?tab=shortcut support) */
  const tabWeb = byId<HTMLButtonElement>('tabWeb')
  const tabShortcut = byId<HTMLButtonElement>('tabShortcut')
  const panelWeb = byId<HTMLElement>('panelWeb')
  const panelShortcut = byId<HTMLElement>('panelShortcut')

  function activateTab(which: 'web' | 'shortcut'): void {
    const isShortcut = which === 'shortcut'
    if (tabWeb) {
      tabWeb.classList.toggle('active', !isShortcut)
      tabWeb.setAttribute('aria-selected', isShortcut ? 'false' : 'true')
    }
    if (tabShortcut) {
      tabShortcut.classList.toggle('active', isShortcut)
      tabShortcut.setAttribute('aria-selected', isShortcut ? 'true' : 'false')
    }
    if (panelWeb) panelWeb.hidden = isShortcut
    if (panelShortcut) panelShortcut.hidden = !isShortcut
  }

  tabWeb?.addEventListener('click', () => activateTab('web'))
  tabShortcut?.addEventListener('click', () => activateTab('shortcut'))
  try {
    const initParams = new URLSearchParams(window.location.search)
    if (window.location.hash === '#shortcut' || initParams.get('tab') === 'shortcut') {
      activateTab('shortcut')
    }
  } catch {
    // Ignore malformed query strings
  }

  /* Clipboard helper */
  function copyText(text: string, btn: HTMLElement): void {
    function markDone(): void {
      const prev = btn.textContent
      btn.textContent = '已复制'
      btn.classList.add('ok')
      window.setTimeout(() => {
        btn.textContent = prev || '复制'
        btn.classList.remove('ok')
      }, 1800)
    }

    function fallback(): void {
      const t = document.createElement('textarea')
      t.value = text
      t.setAttribute('readonly', '')
      t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
      document.body.appendChild(t)
      t.select()
      t.setSelectionRange(0, text.length)
      try {
        document.execCommand('copy')
        markDone()
      } catch {
        window.prompt('请手动复制：', text)
      }
      document.body.removeChild(t)
    }

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(markDone, fallback)
    } else {
      fallback()
    }
  }

  document.querySelectorAll<HTMLElement>('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-copy-target')
      const target = targetId ? document.getElementById(targetId) : null
      if (target?.textContent) copyText(target.textContent.trim(), btn)
    })
  })

  /* Browser device ID + License Key persistence */
  const DEVICE_ID_KEY = 'bdownloader_device_id'
  const LICENSE_KEY_STORE = 'bdownloader_license_key'
  const licInput = byId<HTMLInputElement>('testLicenseKey')
  const licDot = byId<HTMLElement>('licDot')
  const licSummary = byId<HTMLElement>('licSummary')
  const licDrawer = byId<HTMLElement>('licDrawer')
  const licDrawerStatus = byId<HTMLElement>('licDrawerStatus')
  const toggleLicBtn = byId<HTMLButtonElement>('toggleLicDrawerBtn')
  const headerPortalLink = byId<HTMLAnchorElement>('headerPortalLink')

  function getOrCreateDeviceId(): string {
    try {
      const existing = localStorage.getItem(DEVICE_ID_KEY)
      if (existing && existing.trim()) return existing.trim()
      const rand =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `web-${crypto.randomUUID().slice(0, 12)}`
          : `web-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`
      localStorage.setItem(DEVICE_ID_KEY, rand)
      return rand
    } catch {
      return `web-${Date.now().toString(36)}`
    }
  }
  const deviceId = getOrCreateDeviceId()

  function readSavedLicense(): string {
    try {
      return (localStorage.getItem(LICENSE_KEY_STORE) || '').trim()
    } catch {
      return ''
    }
  }

  function writeSavedLicense(key: string): void {
    try {
      if (key) localStorage.setItem(LICENSE_KEY_STORE, key)
      else localStorage.removeItem(LICENSE_KEY_STORE)
    } catch {
      // Ignore storage quota / private mode failures
    }
    if (licInput) licInput.value = key || ''
    const pwInput = byId<HTMLInputElement>('paywallKeyInput')
    if (pwInput && key) pwInput.value = key
  }

  function updateLicenseBanner(state: 'idle' | 'wait' | 'ok', text: string): void {
    if (!licDot || !licSummary) return
    licDot.className = `lic-dot${state === 'ok' ? ' ok' : state === 'wait' ? ' wait' : ''}`
    licSummary.textContent = text
    if (toggleLicBtn) toggleLicBtn.textContent = state === 'ok' ? '更换授权码' : '激活授权码'
    if (headerPortalLink) headerPortalLink.hidden = state !== 'ok'
  }

  function formatProBanner(key: string, data: LicenseStatusResponse): string {
    const actText = data.activations?.max
      ? ` · 设备 ${data.activations.used ?? 0}/${data.activations.max}`
      : ''
    const masked = key.length > 9 ? `${key.slice(0, 5)}••••${key.slice(-4)}` : key
    return `Pro 已激活（${masked}${actText}）`
  }

  function authHeaders(extra?: Record<string, string>): Record<string, string> {
    const h: Record<string, string> = Object.assign({}, extra || {})
    const tok = byId<HTMLInputElement>('testToken')?.value.trim() || ''
    if (tok) h.Authorization = `Bearer ${tok}`
    return h
  }

  async function callLicenseEndpoint(path: string, key: string): Promise<LicenseStatusResponse> {
    const cleanKey = (key || '').trim()
    if (!cleanKey) throw new Error('请输入有效的授权码')
    const res = await fetch(path, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        licenseKey: cleanKey,
        instanceId: deviceId,
        instanceName: (navigator.platform || 'Web Browser').slice(0, 60),
      }),
    })
    let payload: LicenseStatusResponse | null = null
    try {
      payload = (await res.json()) as LicenseStatusResponse
    } catch {
      payload = null
    }
    if (!res.ok) {
      throw new Error(payload?.error || `HTTP ${res.status} 请求失败`)
    }
    if (!payload) {
      throw new Error('Stripe 授权接口返回非 JSON 响应')
    }
    return payload
  }

  async function activateAndPersistLicense(
    rawKey: string,
    statusTarget: HTMLElement | null,
  ): Promise<LicenseStatusResponse> {
    const key = (rawKey || '').trim().toUpperCase()
    if (statusTarget) {
      statusTarget.classList.remove('err')
      statusTarget.textContent = '正在向 Stripe 验证并激活本设备...'
    }
    const data = await callLicenseEndpoint('/api/license/activate', key)
    if (!data.ok && !data.valid) {
      throw new Error(data.error || '授权码激活失败')
    }
    writeSavedLicense(key)
    updateLicenseBanner('ok', formatProBanner(key, data))
    if (statusTarget) statusTarget.textContent = '已成功激活并保存授权码'
    return data
  }

  async function refreshInitialLicenseStatus(): Promise<void> {
    if (!cfg.stripePaywall) return
    let urlKey = ''
    try {
      const p = new URLSearchParams(window.location.search)
      urlKey = (p.get('licenseKey') || p.get('license') || '').trim()
    } catch {
      // Ignore query parsing error
    }

    if (urlKey) {
      try {
        await activateAndPersistLicense(urlKey, licDrawerStatus)
        if (licDrawer) licDrawer.hidden = false
        return
      } catch (err) {
        const msg = formatErrorMessage(err)
        updateLicenseBanner('wait', `授权激活失败：${msg}`)
        if (licDrawer) licDrawer.hidden = false
        if (licDrawerStatus) {
          licDrawerStatus.classList.add('err')
          licDrawerStatus.textContent = msg
        }
        return
      }
    }

    const saved = readSavedLicense()
    if (saved && licInput) licInput.value = saved
    if (!saved) {
      updateLicenseBanner('idle', '未激活会员 · 1080P 及以下免费直下')
      return
    }
    updateLicenseBanner('wait', '正在校验本地授权码...')
    try {
      const verify = await callLicenseEndpoint('/api/license/verify', saved)
      if (verify.ok || verify.valid) {
        updateLicenseBanner('ok', formatProBanner(saved, verify))
      } else {
        updateLicenseBanner('wait', verify.error || '当前浏览器授权未生效')
      }
    } catch {
      updateLicenseBanner('idle', '已保存授权码（待使用时校验）')
    }
  }

  if (toggleLicBtn && licDrawer) {
    toggleLicBtn.addEventListener('click', () => {
      licDrawer.hidden = !licDrawer.hidden
    })
  }

  byId<HTMLButtonElement>('btnActivateLic')?.addEventListener('click', async () => {
    try {
      await activateAndPersistLicense(licInput ? licInput.value : '', licDrawerStatus)
    } catch (err) {
      if (licDrawerStatus) {
        licDrawerStatus.classList.add('err')
        licDrawerStatus.textContent = formatErrorMessage(err)
      }
    }
  })

  byId<HTMLButtonElement>('btnClearLic')?.addEventListener('click', () => {
    writeSavedLicense('')
    updateLicenseBanner('idle', '未激活会员 · 1080P 及以下免费直下')
    if (licDrawerStatus) {
      licDrawerStatus.classList.remove('err')
      licDrawerStatus.textContent = '已清除本地保存的授权码'
    }
  })

  /* Quality grid <-> hidden select sync */
  const testQnSelect = byId<HTMLSelectElement>('testQn')
  const qualityBtns = document.querySelectorAll<HTMLButtonElement>('.q-pill[data-qn]')

  function setSelectedQn(qn: string): void {
    if (testQnSelect) testQnSelect.value = qn
    qualityBtns.forEach((btn) => {
      const active = btn.getAttribute('data-qn') === qn
      btn.classList.toggle('active', active)
      btn.setAttribute('aria-pressed', active ? 'true' : 'false')
    })
  }

  qualityBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const qn = btn.getAttribute('data-qn')
      if (qn) setSelectedQn(qn)
    })
  })
  testQnSelect?.addEventListener('change', () => setSelectedQn(testQnSelect.value))

  /* Input helper buttons */
  const testInput = byId<HTMLTextAreaElement>('testInput')
  byId<HTMLButtonElement>('btnPasteInput')?.addEventListener('click', async () => {
    if (!testInput) return
    if (navigator.clipboard && navigator.clipboard.readText) {
      try {
        const txt = await navigator.clipboard.readText()
        if (txt) testInput.value = txt
        return
      } catch {
        // Fallback to focusing the input
      }
    }
    testInput.focus()
  })
  byId<HTMLButtonElement>('btnSampleInput')?.addEventListener('click', () => {
    if (testInput) testInput.value = 'https://www.bilibili.com/video/BV1q3yyzUEiD/'
  })
  byId<HTMLButtonElement>('btnClearInput')?.addEventListener('click', () => {
    if (!testInput) return
    testInput.value = ''
    testInput.focus()
  })

  /* Downloader logic (same API contract as Apple Shortcut!) */
  const statusEl = byId<HTMLElement>('testStatus')
  const paywallBox = byId<HTMLElement>('paywallBox')
  const paywallTitle = byId<HTMLElement>('paywallTitle')
  const paywallDesc = byId<HTMLElement>('paywallDesc')
  const paywallCheckoutBtn = byId<HTMLAnchorElement>('paywallCheckoutBtn')
  const paywallKeyInput = byId<HTMLInputElement>('paywallKeyInput')
  const resultCard = byId<HTMLElement>('resultCard')
  const resTitle = byId<HTMLElement>('resTitle')
  const resTags = byId<HTMLElement>('resTags')
  const downloadAnchor = byId<HTMLAnchorElement>('downloadAnchor')
  const pagePickerWrap = byId<HTMLElement>('pagePickerWrap')
  const pagePicker = byId<HTMLSelectElement>('pagePicker')
  const previewPlayer = byId<HTMLVideoElement>('previewPlayer')
  const resultCode = byId<HTMLElement>('proxyResultCode')
  let lastDownloadMode = false

  function triggerBrowserDownload(proxyUrl: string, fileName?: string): void {
    const a = document.createElement('a')
    a.href = proxyUrl
    a.download = `${fileName || 'bilibili-video'}.mp4`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  function renderResolvedResult(data: DownloadApiResponse): void {
    if (!resultCard || !resTitle || !resTags || !downloadAnchor || !previewPlayer || !resultCode) return
    if (paywallBox) paywallBox.hidden = true
    resultCard.hidden = false
    resTitle.textContent = data.title || data.bvid || 'B 站视频'

    resTags.innerHTML = ''
    ;[
      data.bvid || '',
      data.qualityLabel || `qn ${data.qn ?? ''}`,
      data.totalPages && data.totalPages > 1 ? `第 ${data.page}/${data.totalPages} P` : '',
    ]
      .filter(Boolean)
      .forEach((label) => {
        const sp = document.createElement('span')
        sp.className = 'res-tag'
        sp.textContent = label
        resTags.appendChild(sp)
      })

    const proxyUrl = data.proxyUrl || '#'
    downloadAnchor.href = proxyUrl
    downloadAnchor.setAttribute('download', `${data.fileName || 'bilibili-video'}.mp4`)
    resultCode.textContent = proxyUrl

    const previewUrl = `${proxyUrl}${proxyUrl.includes('?') ? '&' : '?'}inline=1`
    if (previewPlayer.getAttribute('src') !== previewUrl) {
      previewPlayer.setAttribute('src', previewUrl)
    }

    if (pagePicker && pagePickerWrap && Array.isArray(data.pages) && data.pages.length > 1) {
      pagePicker.innerHTML = ''
      data.pages.forEach((item) => {
        const opt = document.createElement('option')
        opt.value = String(item.page)
        opt.textContent = `P${item.page} · ${item.part || `分 P ${item.page}`}`
        if (Number(item.page) === Number(data.page)) opt.selected = true
        pagePicker.appendChild(opt)
      })
      pagePickerWrap.hidden = false
    } else if (pagePickerWrap) {
      pagePickerWrap.hidden = true
    }
  }

  function showPaywallPrompt(data: DownloadApiResponse): void {
    if (resultCard) resultCard.hidden = true
    if (!paywallBox || !paywallTitle || !paywallDesc || !paywallCheckoutBtn) return
    paywallBox.hidden = false
    paywallTitle.textContent = '需要会员授权以解锁该清晰度'
    paywallDesc.textContent = data.error || '当前清晰度属于 Stripe 会员权益，请开通或输入授权码继续。'
    if (data.checkoutUrl && /^https?:\/\//i.test(data.checkoutUrl)) {
      paywallCheckoutBtn.href = data.checkoutUrl
    }
    const curKey = (licInput ? licInput.value : '') || readSavedLicense()
    if (curKey && paywallKeyInput) paywallKeyInput.value = curKey
  }

  async function executeDownloadRequest(autoDownload: boolean): Promise<void> {
    if (!statusEl || !testInput || !testQnSelect) return
    lastDownloadMode = Boolean(autoDownload)
    statusEl.classList.remove('err')
    if (paywallBox) paywallBox.hidden = true

    const rawInput = testInput.value.trim()
    if (!rawInput) {
      statusEl.classList.add('err')
      statusEl.textContent = '请先输入 B 站视频链接、分享文案或 BV 号'
      return
    }

    const pageVal = byId<HTMLInputElement>('testPage')?.value.trim() || ''
    const qnVal = testQnSelect.value || '80'
    const licVal = (licInput ? licInput.value.trim() : '') || readSavedLicense()

    const busyBtns = [byId<HTMLButtonElement>('btnResolve'), byId<HTMLButtonElement>('btnDirectDl')].filter(
      (b): b is HTMLButtonElement => b !== null,
    )
    busyBtns.forEach((b) => {
      b.disabled = true
    })
    statusEl.textContent =
      Number(qnVal) >= 112
        ? '正在向服务端请求高画质与混流地址，若为 4K 视频可能需要几秒...'
        : '正在解析视频下载地址...'

    try {
      const res = await fetch('/api/download', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          bilibili: rawInput,
          qn: qnVal,
          ...(pageVal ? { p: pageVal } : {}),
          ...(licVal ? { licenseKey: licVal } : {}),
          instanceId: deviceId,
        }),
      })
      const data = (await res.json()) as DownloadApiResponse

      if (!res.ok || !data.ok) {
        if (data && data.checkoutUrl) {
          showPaywallPrompt(data)
          statusEl.classList.add('err')
          statusEl.textContent = data.error || '需要 Pro 会员授权'
          return
        }
        throw new Error((data && data.error) || `HTTP ${res.status}`)
      }

      renderResolvedResult(data)
      if (autoDownload && data.proxyUrl) {
        statusEl.textContent = `已开始下载：${data.title || ''}${data.qualityLabel ? `（${data.qualityLabel}）` : ''}`
        triggerBrowserDownload(data.proxyUrl, data.fileName)
      } else {
        statusEl.textContent = `解析成功：${data.title || ''}${data.qualityLabel ? `（${data.qualityLabel}），可直接点击播放或保存 MP4` : ''}`
      }
    } catch (err) {
      statusEl.classList.add('err')
      statusEl.textContent = formatErrorMessage(err)
    } finally {
      busyBtns.forEach((b) => {
        b.disabled = false
      })
    }
  }

  byId<HTMLButtonElement>('btnResolve')?.addEventListener('click', () => {
    void executeDownloadRequest(false)
  })
  byId<HTMLButtonElement>('btnDirectDl')?.addEventListener('click', () => {
    void executeDownloadRequest(true)
  })
  pagePicker?.addEventListener('change', () => {
    const testPage = byId<HTMLInputElement>('testPage')
    if (testPage) testPage.value = pagePicker.value
    void executeDownloadRequest(false)
  })

  byId<HTMLButtonElement>('btnPaywallActivate')?.addEventListener('click', async () => {
    try {
      await activateAndPersistLicense(paywallKeyInput?.value || '', statusEl)
      await executeDownloadRequest(lastDownloadMode)
    } catch (err) {
      if (statusEl) {
        statusEl.classList.add('err')
        statusEl.textContent = formatErrorMessage(err)
      }
    }
  })
  byId<HTMLButtonElement>('btnFallbackFree')?.addEventListener('click', () => {
    setSelectedQn('80')
    void executeDownloadRequest(lastDownloadMode)
  })

  /* Shortcut update admin modal */
  const modal = byId<HTMLDialogElement>('adminModal')
  const form = byId<HTMLFormElement>('adminForm')
  const adminHint = byId<HTMLElement>('adminHint')
  const adminStatus = byId<HTMLElement>('adminStatus')

  function formField(name: string): HTMLInputElement | HTMLTextAreaElement {
    if (!form) throw new Error('Missing adminForm')
    return form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement
  }

  function fillForm(): void {
    if (!form || !adminHint) return
    formField('name').value = cfg.name || ''
    formField('updatedAt').value = cfg.updatedAt || ''
    formField('version').value = cfg.version || ''
    formField('build').value = String(cfg.build || 1)
    formField('icloudUrl').value = cfg.icloudUrl || ''
    formField('subtitle').value = cfg.subtitle || ''
    formField('notes').value = (cfg.notes || []).join('\n')
    for (let i = 0; i < 3; i += 1) {
      const h = (cfg.highlights && cfg.highlights[i]) || { title: '', subtitle: '', badge: '' }
      formField(`h${i}t`).value = h.title || ''
      formField(`h${i}s`).value = h.subtitle || ''
      formField(`h${i}b`).value = h.badge || ''
    }
    adminHint.textContent = cfg.editable
      ? '修改后点击保存将实时写入 shortcut.json，Apple Shortcut 调用 /api/shortcut 时立即生效。'
      : '提示：当前未配置 ADMIN_TOKEN（或处于只读环境）。若要启用网页端保存，请在服务器 .env 中添加 ADMIN_TOKEN 并重启服务；也可直接编辑 NAS 上的 shortcut.json。'
  }

  byId<HTMLButtonElement>('openAdminBtn')?.addEventListener('click', () => {
    if (adminStatus) {
      adminStatus.textContent = ''
      adminStatus.classList.remove('err')
    }
    fillForm()
    if (modal && typeof modal.showModal === 'function') modal.showModal()
  })
  byId<HTMLButtonElement>('closeAdminBtn')?.addEventListener('click', () => {
    modal?.close()
  })

  form?.addEventListener('submit', async (e: SubmitEvent) => {
    e.preventDefault()
    if (!adminStatus) return
    adminStatus.classList.remove('err')
    adminStatus.textContent = '正在保存配置...'

    const tones = ['pink', 'blue', 'amber']
    const highlights: HighlightItem[] = []
    for (let i = 0; i < 3; i += 1) {
      const t = formField(`h${i}t`).value.trim()
      const s = formField(`h${i}s`).value.trim()
      const b = formField(`h${i}b`).value.trim()
      if (t && s) {
        highlights.push({
          title: t,
          subtitle: s,
          badge: b,
          tone: (cfg.highlights && cfg.highlights[i] && cfg.highlights[i].tone) || tones[i],
        })
      }
    }

    const payload = {
      name: formField('name').value.trim(),
      badgePrefix: cfg.badgePrefix || '新版本',
      version: formField('version').value.trim(),
      build: Number(formField('build').value),
      updatedAt: formField('updatedAt').value.trim(),
      subtitle: formField('subtitle').value.trim(),
      icloudUrl: formField('icloudUrl').value.trim(),
      apiBaseUrl: cfg.apiBaseUrl || '',
      highlights,
      notes: formField('notes')
        .value.split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean),
      helpGuideUrl: cfg.helpGuideUrl || '',
    }

    try {
      const res = await fetch('/api/shortcut', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Token': formField('adminToken').value.trim(),
        },
        body: JSON.stringify(payload),
      })
      const text = await res.text()
      if (!res.ok) throw new Error(text || `HTTP ${res.status}`)
      adminStatus.textContent = '保存成功，正在刷新页面...'
      window.setTimeout(() => {
        window.location.reload()
      }, 400)
    } catch (err) {
      adminStatus.classList.add('err')
      adminStatus.textContent = formatErrorMessage(err)
    }
  })

  void refreshInitialLicenseStatus()
})()

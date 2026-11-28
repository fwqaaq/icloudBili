export const QUALITY_OPTIONS = [
  { value: '80', title: '自动最高', meta: '免费 1080P / 720P', vip: false },
  { value: '64', title: '720P 高清', meta: '免费 MP4 直下', vip: false },
  { value: '32', title: '480P 清晰', meta: '省流单流 MP4', vip: false },
  { value: '120', title: '4K 超清', meta: '会员 DASH 混流', vip: true },
  { value: '116', title: '1080P60', meta: '会员高帧率', vip: true },
  { value: '112', title: '1080P+', meta: '会员高码率', vip: true },
] as const

export interface WebDownloaderPanelProps {
  requiresApiToken: boolean
  stripePaywall: boolean
  checkoutUrl: string
  portalUrl: string
  dash4k: boolean
}

export function WebDownloaderPanel({
  requiresApiToken,
  stripePaywall,
  checkoutUrl,
  portalUrl,
  dash4k,
}: WebDownloaderPanelProps) {
  return (
    <section class="panel" id="panelWeb" role="tabpanel" aria-labelledby="tabWeb">
      <div class="card">
        <div class="card-h">
          <h2>网页解析与直接下载</h2>
          <span class="card-sub">与快捷指令共用同一接口与会员授权</span>
        </div>

        {stripePaywall ? (
          <>
            <div class="lic-bar" id="licBar">
              <div class="lic-info">
                <span class="lic-dot" id="licDot" />
                <span id="licSummary">未激活会员 · 1080P 及以下免费直下</span>
              </div>
              <div class="lic-actions">
                {checkoutUrl ? (
                  <a
                    class="btn btn-sm btn-ghost"
                    id="headerCheckoutLink"
                    href={checkoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    开通会员
                  </a>
                ) : null}
                {portalUrl ? (
                  <a
                    class="btn btn-sm btn-ghost"
                    id="headerPortalLink"
                    href={portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    hidden
                  >
                    管理订阅
                  </a>
                ) : null}
                <button type="button" class="btn btn-sm btn-secondary" id="toggleLicDrawerBtn">
                  激活授权码
                </button>
              </div>
            </div>

            <div class="lic-drawer" id="licDrawer" hidden>
              <div class="paywall-row">
                <input
                  class="input"
                  id="testLicenseKey"
                  type="text"
                  placeholder="输入或粘贴授权码（如 BILI-XXXX-XXXX-XXXX-XXXX）"
                />
                <button type="button" class="btn btn-sm btn-primary" id="btnActivateLic">
                  激活本浏览器
                </button>
                <button type="button" class="btn btn-sm btn-ghost" id="btnClearLic">
                  清除
                </button>
              </div>
              <div class="status-line" id="licDrawerStatus" style="margin-top:0" />
            </div>
          </>
        ) : (
          <input id="testLicenseKey" type="hidden" value="" />
        )}

        <div class="input-wrap">
          <div class="input-head">
            <label for="testInput">B 站视频链接、分享文案或 BV / av 号</label>
            <div class="mini-links">
              <button type="button" class="chip-btn" id="btnPasteInput">
                粘贴
              </button>
              <button type="button" class="chip-btn" id="btnSampleInput">
                示例 BV
              </button>
              <button type="button" class="chip-btn" id="btnClearInput">
                清空
              </button>
            </div>
          </div>
          <textarea
            id="testInput"
            placeholder="粘贴 B 站视频链接、b23.tv 短链、App 分享文案或 BV 号（例如 https://www.bilibili.com/video/BV1q3yyzUEiD/）"
          />
        </div>

        <div class="q-section-label">
          <span>选择清晰度</span>
          <span class="card-sub">
            {stripePaywall ? '80/64/32 免费 · 112/116/120 需 Pro 授权' : '当前节点未开启付费限制'}
          </span>
        </div>
        <div class="q-grid" id="qualityGrid">
          {QUALITY_OPTIONS.map((q) => {
            const disabledSuffix = q.vip && !dash4k ? '（无 ffmpeg）' : ''
            const isDefault = q.value === '80'
            return (
              <button
                type="button"
                class={`q-pill${q.vip ? ' is-vip' : ''}${isDefault ? ' active' : ''}`}
                data-qn={q.value}
                aria-pressed={isDefault ? 'true' : 'false'}
              >
                <div class="q-top">
                  <b>{q.title}</b>
                  {q.vip ? <span class="q-badge">PRO</span> : null}
                </div>
                <small>{q.meta + disabledSuffix}</small>
              </button>
            )
          })}
        </div>
        <select id="testQn" class="sr-select" aria-hidden="true" tabindex={-1}>
          {QUALITY_OPTIONS.map((q) => {
            const note = q.vip && !dash4k ? ' [当前节点未启用 ffmpeg]' : ''
            return (
              <option value={q.value}>
                {q.title} · {q.meta}
                {note}
              </option>
            )
          })}
        </select>

        <div class="meta-inputs">
          <input class="input" id="testPage" type="number" min={1} placeholder="分 P（默认 1）" />
          <input
            class="input"
            id="testToken"
            type="password"
            placeholder="API_TOKEN（访问令牌）"
            style={requiresApiToken ? undefined : 'display:none'}
          />
        </div>

        <div class="actions">
          <button type="button" class="btn btn-secondary" id="btnResolve">
            解析并试播
          </button>
          <button type="button" class="btn btn-primary" id="btnDirectDl">
            直接下载 MP4
          </button>
        </div>

        <div class="status-line" id="testStatus" role="status" aria-live="polite" />

        <div class="paywall" id="paywallBox" hidden>
          <div class="paywall-title" id="paywallTitle">
            当前清晰度需要 Pro 会员授权
          </div>
          <div class="paywall-desc" id="paywallDesc" />
          <div class="paywall-row">
            <a
              class="btn btn-sm btn-primary"
              id="paywallCheckoutBtn"
              href={checkoutUrl || '#'}
              target="_blank"
              rel="noopener noreferrer"
            >
              前往 Stripe 开通 / 购买 Pro →
            </a>
            <button type="button" class="btn btn-sm btn-ghost" id="btnFallbackFree">
              改用免费最高画质 (1080P/720P)
            </button>
          </div>
          <div class="paywall-row">
            <input
              class="input"
              id="paywallKeyInput"
              type="text"
              placeholder="付款完成后复制授权码（BILI-...）粘贴到此处"
            />
            <button type="button" class="btn btn-sm btn-blue" id="btnPaywallActivate">
              激活并继续下载
            </button>
          </div>
        </div>

        <div class="result-card" id="resultCard" hidden>
          <div class="res-head">
            <div>
              <div class="res-title" id="resTitle" />
              <div class="res-tags" id="resTags" />
            </div>
            <a class="btn btn-sm btn-primary" id="downloadAnchor" href="#" download>
              保存 MP4
            </a>
          </div>
          <div class="page-picker" id="pagePickerWrap" hidden>
            <label for="pagePicker" style="font-size:12.5px;font-weight:650">
              切换分 P 视频
            </label>
            <select id="pagePicker" />
          </div>
          <div class="video-frame">
            <video class="res-video" id="previewPlayer" controls playsinline preload="metadata" />
          </div>
          <div class="copy" id="proxyResultBox">
            <code id="proxyResultCode" />
            <button type="button" data-copy-target="proxyResultCode">
              复制直链
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

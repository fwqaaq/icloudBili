import type { HighlightTone, ShortcutConfig } from '../shortcut.ts'
import { DownloadIcon, HighlightIcon, LinkIcon, RefreshIcon, ShieldAlertIcon } from './Icons.tsx'

function toneClass(tone?: HighlightTone, idx = 0): string {
  if (tone === 'pink') return 'c1'
  if (tone === 'blue') return 'c2'
  if (tone === 'amber') return 'c3'
  return `c${(idx % 3) + 1}`
}

export interface ShortcutTabPanelProps {
  config: ShortcutConfig
  origin: string
}

export function ShortcutTabPanel({ config, origin }: ShortcutTabPanelProps) {
  const apiCheckUrl = `${origin}/api/shortcut`

  return (
    <section class="panel" id="panelShortcut" role="tabpanel" aria-labelledby="tabShortcut" hidden>
      <div class="card">
        <a class="cta" id="ctaLink" href={config.icloudUrl}>
          <DownloadIcon />
          立即获取快捷指令
        </a>
        <p class="meta-center">适用于 iPhone / iPad · 需在 Safari 中打开（{config.updatedAt} 更新）</p>
      </div>

      <div class="card">
        <div class="card-h">
          <h2>本次更新</h2>
          <time dateTime={config.updatedAt}>
            v{config.version} · {config.updatedAt}
          </time>
        </div>
        <div class="features">
          {config.highlights.map((item, idx) => (
            <div class="feat">
              <div class={`ic ${toneClass(item.tone, idx)}`}>
                <HighlightIcon index={idx} />
              </div>
              <b>
                {item.title}
                {item.badge ? <span class="tag">{item.badge}</span> : null}
              </b>
              <small>{item.subtitle}</small>
            </div>
          ))}
        </div>
        <ul class="notes">
          {config.notes.map((note) => (
            <li>{note}</li>
          ))}
        </ul>
      </div>

      <div class="card">
        <div class="card-h">
          <h2>已安装旧版本？</h2>
        </div>
        <p class="guide-tip">
          点击上方「获取」后，在系统弹窗中选择 <em>替换</em>，即可用新版覆盖旧版。
        </p>
        <div class="alert" aria-hidden="true">
          <div class="alert-body">
            <b>您已经有名为“{config.name}”的快捷指令。</b>
            <p>您要替换快捷指令吗？</p>
          </div>
          <div class="alert-btn danger">替换</div>
          <div class="alert-btn">保留两者</div>
          <div class="alert-btn">取消</div>
        </div>
        <p class="finger">↑ 请点击「替换」</p>
      </div>

      <div class="card">
        <div class="card-h">
          <h2>遇到问题 & 自动更新</h2>
        </div>
        {config.helpGuideUrl ? (
          <a class="help" target="_blank" rel="noopener noreferrer" href={config.helpGuideUrl}>
            <span class="hi">
              <ShieldAlertIcon />
            </span>
            <div>
              <b>
                提示「无法打开，<em>未受信任</em>」？
              </b>
              <p>
                首次导入快捷指令需要简单授权，<span class="link">查看帮助教程 →</span>
              </p>
            </div>
          </a>
        ) : (
          <details class="help-details">
            <summary class="help">
              <span class="hi">
                <ShieldAlertIcon />
              </span>
              <div>
                <b>提示「无法打开 / 权限拒绝」？</b>
                <p>
                  首次运行需允许访问网络与照片权限 <span class="link">展开查看 →</span>
                </p>
              </div>
            </summary>
            <div class="help-answer">
              1. 在弹窗中允许快捷指令访问当前服务器与 <b>相册（照片）</b> 权限；
              <br />
              2. 若系统提示安全限制，请前往 <b>设置 → 快捷指令 → 高级</b> 检查共享与访问权限；
              <br />
              3. 如需手动编辑地址，接口端点为：<code>{origin}/api/download</code>。
            </div>
          </details>
        )}

        <div class="help help-sep">
          <span class="hi">
            <LinkIcon />
          </span>
          <div style="flex:1;min-width:0">
            <b>点击获取没反应？</b>
            <p>复制下方链接，粘贴到 Safari 浏览器中打开</p>
            <div class="copy">
              <code id="icloudUrlCode">{config.icloudUrl}</code>
              <button type="button" data-copy-target="icloudUrlCode">
                复制
              </button>
            </div>
          </div>
        </div>

        <div class="help help-sep">
          <span class="hi">
            <RefreshIcon />
          </span>
          <div style="flex:1;min-width:0">
            <b>Apple Shortcut 自动检查更新接口</b>
            <p>
              在快捷指令内请求下方 JSON，对比 <code>build &gt; {config.build}</code> 时打开本页面
            </p>
            <div class="copy">
              <code id="apiCheckCode">{apiCheckUrl}</code>
              <button type="button" data-copy-target="apiCheckCode">
                复制
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

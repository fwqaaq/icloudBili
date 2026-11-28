import { raw } from 'hono/html'
import type { ShortcutConfig } from '../shortcut.ts'
import { AdminModal } from './AdminModal.tsx'
import { CLIENT_JS, PAGE_CSS } from './assets.generated.ts'
import { Hero } from './Hero.tsx'
import { APP_ICON_DATA_URI } from './Icons.tsx'
import { ShortcutTabPanel } from './ShortcutTabPanel.tsx'
import { WebDownloaderPanel } from './WebDownloaderPanel.tsx'

export type RenderShortcutPageOptions = {
  origin: string
  editable: boolean
  requiresApiToken: boolean
  stripePaywall?: boolean
  checkoutUrl?: string
  portalUrl?: string
  productId?: string
  dash4k?: boolean
}

function escapeJsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

/** Render the Web Bilibili downloader + Apple Shortcut distribution page using Hono JSX. */
export function renderShortcutPage(
  config: ShortcutConfig,
  options: RenderShortcutPageOptions,
): string {
  const dash4k = options.dash4k !== false
  const stripePaywall = Boolean(options.stripePaywall)
  const initialPayload = {
    ...config,
    editable: options.editable,
    requiresApiToken: options.requiresApiToken,
    stripePaywall,
    checkoutUrl: options.checkoutUrl || '',
    portalUrl: options.portalUrl || '',
    dash4k,
    origin: options.origin,
  }

  const page = (
    <html lang="zh-CN">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#fb7299" />
        <meta name="description" content={`${config.name} · ${config.subtitle}`} />
        <link rel="icon" type="image/svg+xml" href={APP_ICON_DATA_URI} />
        <link rel="apple-touch-icon" href={APP_ICON_DATA_URI} />
        <title>{config.name} · 网页版下载与快捷指令</title>
        <style>{raw(PAGE_CSS)}</style>
      </head>
      <body>
        <div class="glow" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>

        <main class="wrap">
          <Hero
            name={config.name}
            badgePrefix={config.badgePrefix}
            version={config.version}
            subtitle={config.subtitle}
            dash4k={dash4k}
          />

          <nav class="tabs" role="tablist" aria-label="功能切换">
            <button
              type="button"
              class="tab-btn active"
              id="tabWeb"
              role="tab"
              aria-selected="true"
              aria-controls="panelWeb"
            >
              网页在线下载
            </button>
            <button
              type="button"
              class="tab-btn"
              id="tabShortcut"
              role="tab"
              aria-selected="false"
              aria-controls="panelShortcut"
            >
              Apple 快捷指令
            </button>
          </nav>

          <WebDownloaderPanel
            requiresApiToken={options.requiresApiToken}
            stripePaywall={stripePaywall}
            checkoutUrl={options.checkoutUrl || ''}
            portalUrl={options.portalUrl || ''}
            dash4k={dash4k}
          />

          <ShortcutTabPanel config={config} origin={options.origin} />

          <footer>
            <span>
              {config.name} · v{config.version} (build {config.build}) · 最后更新 {config.updatedAt}
            </span>
            <a class="foot-btn" href="/api/shortcut" target="_blank" rel="noopener">
              更新 JSON
            </a>
            <button type="button" class="foot-btn" id="openAdminBtn">
              管理更新
            </button>
          </footer>
        </main>

        <AdminModal />

        <script id="initialConfig" type="application/json">
          {raw(escapeJsonForScript(initialPayload))}
        </script>
        <script>{raw(CLIENT_JS)}</script>
      </body>
    </html>
  )

  return `<!DOCTYPE html>${page.toString()}`
}

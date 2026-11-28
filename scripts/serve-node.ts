import {
  existsSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs'
import { resolve } from 'node:path'
import { serve } from '@hono/node-server'
import type { createNodeDashMuxer } from '../src/dash-muxer.ts'
import type { createApp } from '../src/index.ts'
import type {
  parseShortcutConfigJson,
  ShortcutConfig,
  ShortcutStore,
} from '../src/shortcut.ts'
import { parseDotEnv, RUNTIME_ENV_KEYS } from './env-parser.ts'
import { resolveCompiledSrcBase } from './runtime-loader.ts'

function loadLocalEnv(): Record<string, string> {
  const env: Record<string, string> = {}
  for (const file of ['.env', '.dev.vars']) {
    const fullPath = resolve(process.cwd(), file)
    if (existsSync(fullPath)) {
      Object.assign(env, parseDotEnv(readFileSync(fullPath, 'utf8')))
    }
  }
  for (const key of RUNTIME_ENV_KEYS) {
    const val = process.env[key]
    if (val) env[key] = val
  }
  return env
}

const srcBase = resolveCompiledSrcBase(import.meta.url)
const [dashMuxerMod, appMod, shortcutMod] = (await Promise.all([
  import(new URL('dash-muxer.js', srcBase).href),
  import(new URL('index.js', srcBase).href),
  import(new URL('shortcut.js', srcBase).href),
])) as [
  { createNodeDashMuxer: typeof createNodeDashMuxer },
  { createApp: typeof createApp },
  {
    DEFAULT_SHORTCUT_CONFIG: ShortcutConfig
    parseShortcutConfigJson: typeof parseShortcutConfigJson
  },
]

const shortcutFilePath = resolve(process.cwd(), 'shortcut.json')

const shortcutStore: ShortcutStore = {
  load(): ShortcutConfig {
    if (!existsSync(shortcutFilePath)) {
      return shortcutMod.DEFAULT_SHORTCUT_CONFIG
    }
    return shortcutMod.parseShortcutConfigJson(readFileSync(shortcutFilePath, 'utf8'))
  },
  save(config: ShortcutConfig) {
    const tmpPath = `${shortcutFilePath}.tmp`
    writeFileSync(tmpPath, JSON.stringify(config, null, 2) + '\n', 'utf8')
    renameSync(tmpPath, shortcutFilePath)
  },
}

const localEnv = loadLocalEnv()
const dashMuxer = dashMuxerMod.createNodeDashMuxer({
  ffmpegPath: localEnv.FFMPEG_PATH,
})
const app = appMod.createApp({ shortcutStore, dashMuxer })
const port = Number(process.env.PORT ?? '8787')
const hostname = process.env.HOST ?? '0.0.0.0'

serve(
  {
    port,
    hostname,
    fetch: (request) => app.fetch(request, localEnv),
  },
  (info) => {
    console.log(
      `bdownloader (Node) listening on http://${hostname}:${info.port}`,
    )
  },
)

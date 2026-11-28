import { existsSync } from 'node:fs'

/**
 * Resolve the compiled dist/src/ directory regardless of whether a script
 * runs directly via `node scripts/*.ts` or from `dist/scripts/*.js`.
 */
export function resolveCompiledSrcBase(scriptMetaUrl: string): URL {
  const distFromSource = new URL('../dist/src/index.js', scriptMetaUrl)
  if (existsSync(distFromSource)) {
    return new URL('../dist/src/', scriptMetaUrl)
  }
  const siblingSrc = new URL('../src/index.js', scriptMetaUrl)
  if (existsSync(siblingSrc)) {
    return new URL('../src/', scriptMetaUrl)
  }
  throw new Error(
    'Missing compiled dist/ build output. Run "pnpm run build" (or "node scripts/build.ts") first.',
  )
}

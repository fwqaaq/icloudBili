import { BrandIconBox } from './Icons.tsx'

export interface HeroProps {
  name: string
  badgePrefix: string
  version: string
  subtitle: string
  dash4k: boolean
}

export function Hero({ name, badgePrefix, version, subtitle, dash4k }: HeroProps) {
  const titleSegments = name.split(' ')

  return (
    <header class="hero">
      <BrandIconBox />
      <div class="hero-main">
        <div class="hero-top">
          <span class="badge">{badgePrefix} · v{version}</span>
          <span class={`cap-pill${dash4k ? '' : ' warn'}`}>
            {dash4k ? '4K DASH + ffmpeg 就绪' : '单流 1080P 模式'}
          </span>
        </div>
        <h1>
          {titleSegments.length > 1 ? (
            <>
              <span>{titleSegments[0]}</span> {titleSegments.slice(1).join(' ')}
            </>
          ) : (
            <span>{name}</span>
          )}
        </h1>
        <p class="sub">{subtitle}</p>
      </div>
    </header>
  )
}

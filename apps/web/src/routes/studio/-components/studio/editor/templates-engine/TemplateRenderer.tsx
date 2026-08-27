import { Suspense, lazy } from 'react'
import type { TemplateProps } from './types'

// 6 Dedicated Lazy-Loaded Templates
const ShuffleOne = lazy(() => import('./catalog/ShuffleOneTemplate'))
const Floating3D = lazy(() => import('./catalog/Floating3DTemplate'))
const Lookbook = lazy(() => import('./catalog/LookbookTemplate'))
const TikTokHook = lazy(() => import('./catalog/TikTokHookTemplate'))
const Typography = lazy(() => import('./catalog/TypographyTemplate'))
const Cinematic = lazy(() => import('./catalog/CinematicTemplate'))

export function TemplateRenderer({
  templateId,
  aspectRatio,
  products,
  layoutConfig,
  backgroundStyle,
  currentTimeSec,
  durationSec,
  isPlaying,
}: TemplateProps & { templateId: string }) {
  const renderTemplateContent = () => {
    switch (templateId) {
      case 'shuffle-one':
        return (
          <ShuffleOne
            aspectRatio={aspectRatio}
            products={products}
            layoutConfig={layoutConfig}
            backgroundStyle={backgroundStyle}
            currentTimeSec={currentTimeSec}
            durationSec={durationSec}
            isPlaying={isPlaying}
          />
        )
      case 'floating-product':
        return (
          <Floating3D
            aspectRatio={aspectRatio}
            products={products}
            layoutConfig={layoutConfig}
            backgroundStyle={backgroundStyle}
            currentTimeSec={currentTimeSec}
            durationSec={durationSec}
            isPlaying={isPlaying}
          />
        )
      case 'editorial-lookbook':
        return (
          <Lookbook
            aspectRatio={aspectRatio}
            products={products}
            layoutConfig={layoutConfig}
            backgroundStyle={backgroundStyle}
            currentTimeSec={currentTimeSec}
            durationSec={durationSec}
            isPlaying={isPlaying}
          />
        )
      case 'tiktok-hook-fast':
        return (
          <TikTokHook
            aspectRatio={aspectRatio}
            products={products}
            layoutConfig={layoutConfig}
            backgroundStyle={backgroundStyle}
            currentTimeSec={currentTimeSec}
            durationSec={durationSec}
            isPlaying={isPlaying}
          />
        )
      case 'typography-focus':
        return (
          <Typography
            aspectRatio={aspectRatio}
            products={products}
            layoutConfig={layoutConfig}
            backgroundStyle={backgroundStyle}
            currentTimeSec={currentTimeSec}
            durationSec={durationSec}
            isPlaying={isPlaying}
          />
        )
      case 'cinematic-zoom':
        return (
          <Cinematic
            aspectRatio={aspectRatio}
            products={products}
            layoutConfig={layoutConfig}
            backgroundStyle={backgroundStyle}
            currentTimeSec={currentTimeSec}
            durationSec={durationSec}
            isPlaying={isPlaying}
          />
        )
      default:
        return (
          <ShuffleOne
            aspectRatio={aspectRatio}
            products={products}
            layoutConfig={layoutConfig}
            backgroundStyle={backgroundStyle}
            currentTimeSec={currentTimeSec}
            durationSec={durationSec}
            isPlaying={isPlaying}
          />
        )
    }
  }

  return (
    <Suspense
      fallback={
        <div className="flex size-full items-center justify-center text-white/50">
          <div className="size-6 animate-spin rounded-full border-2 border-white/20 border-t-white" />
        </div>
      }
    >
      {renderTemplateContent()}
    </Suspense>
  )
}

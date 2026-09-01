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
  highlightedCopyId,
  onUpdateLayout,
  onUpdateProduct,
  onSelect,
}: TemplateProps & { templateId: string }) {
  const contentScale = layoutConfig?.contentScale ?? 1
  const shared = {
    aspectRatio,
    products,
    layoutConfig,
    backgroundStyle,
    currentTimeSec,
    durationSec,
    isPlaying,
    highlightedCopyId,
    onUpdateLayout,
    onUpdateProduct,
    onSelect,
  }
  const renderTemplateContent = () => {
    switch (templateId) {
      case 'shuffle-one':
        return <ShuffleOne {...shared} />
      case 'floating-product':
        return <Floating3D {...shared} />
      case 'editorial-lookbook':
        return <Lookbook {...shared} />
      case 'tiktok-hook-fast':
        return <TikTokHook {...shared} />
      case 'typography-focus':
        return <Typography {...shared} />
      case 'cinematic-zoom':
        return <Cinematic {...shared} />
      default:
        return <ShuffleOne {...shared} />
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
      <div
        className="size-full"
        style={
          contentScale === 1
            ? undefined
            : { transform: `scale(${contentScale})`, transformOrigin: 'center center' }
        }
      >
        {renderTemplateContent()}
      </div>
    </Suspense>
  )
}

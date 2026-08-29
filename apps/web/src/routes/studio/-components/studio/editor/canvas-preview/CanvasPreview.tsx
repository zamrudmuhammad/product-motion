import { useRef, useEffect, useState } from 'react'
import { TemplateRenderer, type AspectRatioType, type CopyItemId, type ProductItemData, type TemplateElementLayout } from '../templates-engine'

export interface CanvasPreviewProps {
  aspectRatio?: AspectRatioType
  activeTemplateId?: string
  backgroundStyle?: React.CSSProperties
  products?: ProductItemData[]
  layoutConfig?: TemplateElementLayout
  currentTimeSec?: number
  durationSec?: number
  isPlaying?: boolean
  highlightedCopyId?: CopyItemId | null
  onUpdateLayout?: (patch: Partial<TemplateElementLayout>) => void
  onUpdateProduct?: (id: string, patch: Partial<ProductItemData>) => void
}

const RATIO_MAP: Record<AspectRatioType, { w: number; h: number }> = {
  '16:9': { w: 16, h: 9 },
  '9:16': { w: 9, h: 16 },
  '1:1': { w: 1, h: 1 },
  '4:5': { w: 4, h: 5 },
  '21:9': { w: 21, h: 9 },
}

export function CanvasPreview({
  aspectRatio = '9:16',
  activeTemplateId = 'shuffle-one',
  backgroundStyle = { background: '#000000' },
  products,
  layoutConfig,
  currentTimeSec = 0,
  durationSec = 6,
  isPlaying = false,
  highlightedCopyId = null,
  onUpdateLayout,
  onUpdateProduct,
}: CanvasPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({ width: 0, height: 0 })

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const updateSize = () => {
      const padding = 32
      const availableWidth = Math.max(100, el.clientWidth - padding)
      const availableHeight = Math.max(100, el.clientHeight - padding)

      const targetRatio = RATIO_MAP[aspectRatio] || { w: 9, h: 16 }
      const ratioValue = targetRatio.w / targetRatio.h

      let calculatedWidth = availableWidth
      let calculatedHeight = calculatedWidth / ratioValue

      if (calculatedHeight > availableHeight) {
        calculatedHeight = availableHeight
        calculatedWidth = calculatedHeight * ratioValue
      }

      setDimensions({
        width: Math.round(calculatedWidth),
        height: Math.round(calculatedHeight),
      })
    }

    updateSize()

    const observer = new ResizeObserver(updateSize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [aspectRatio])

  return (
    <div ref={containerRef} className="relative flex flex-1 items-center justify-center p-4 overflow-hidden select-none">
      {dimensions.width > 0 && dimensions.height > 0 && (
        <div
          className="relative flex items-center justify-center overflow-hidden rounded-2xl border shadow-sm transition-all duration-200"
          style={{
            ...backgroundStyle,
            width: `${dimensions.width}px`,
            height: `${dimensions.height}px`,
          }}
        >
          <TemplateRenderer
            templateId={activeTemplateId}
            aspectRatio={aspectRatio}
            products={products}
            layoutConfig={layoutConfig}
            backgroundStyle={backgroundStyle}
            currentTimeSec={currentTimeSec}
            durationSec={durationSec}
            isPlaying={isPlaying}
            highlightedCopyId={highlightedCopyId}
            onUpdateLayout={onUpdateLayout}
            onUpdateProduct={onUpdateProduct}
          />
        </div>
      )}
    </div>
  )
}

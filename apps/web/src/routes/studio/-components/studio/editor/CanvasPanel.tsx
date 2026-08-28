import { useState } from 'react'
import { ArrowCounterClockwise } from '@phosphor-icons/react'
import { CanvasPreview } from './canvas-preview'
import type { CopyItemId, ProductItemData, TemplateElementLayout } from './templates-engine'

type AspectRatioOption = '16:9' | '9:16' | '1:1' | '4:5' | '21:9'

function RatioButton({
  w,
  h,
  label,
  active = false,
  onClick,
}: {
  w: number
  h: number
  label: AspectRatioOption
  active?: boolean
  onClick?: () => void
}) {
  const MAX_W = 28
  const MAX_H = 20
  const scale = Math.min(MAX_W / w, MAX_H / h)
  const iconW = Math.round(w * scale)
  const iconH = Math.round(h * scale)

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`relative flex h-10 w-10 flex-col items-center justify-center gap-1 rounded-md transition-colors ${
        active
          ? 'text-foreground'
          : 'text-muted-foreground/50 hover:bg-muted hover:text-foreground'
      }`}
    >
      {active && (
        <span className="absolute top-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary" />
      )}
      <div
        className={`rounded-[3px] border-2 ${active ? 'border-foreground' : 'border-current'}`}
        style={{ width: `${iconW}px`, height: `${iconH}px` }}
      />
      <span className="text-[10px] font-medium leading-none">{label}</span>
    </button>
  )
}

export interface CanvasPanelProps {
  activeTemplateId?: string
  backgroundStyle?: React.CSSProperties
  products?: ProductItemData[]
  layoutConfig?: TemplateElementLayout
  currentTimeSec?: number
  durationSec?: number
  isPlaying?: boolean
  highlightedCopyId?: CopyItemId | null
  onUpdateLayout?: (patch: Partial<TemplateElementLayout>) => void
}

export function CanvasPanel({
  activeTemplateId = 'shuffle-one',
  backgroundStyle = { background: '#000000' },
  products,
  layoutConfig,
  currentTimeSec = 0,
  durationSec = 6,
  isPlaying = false,
  highlightedCopyId = null,
  onUpdateLayout,
}: CanvasPanelProps) {
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('9:16')

  return (
    <section className="flex flex-1 flex-col rounded-lg bg-transparent">
      {/* Top Canvas Toolbar */}
      <div className="relative flex h-12 items-center px-4 pt-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Undo"
            title="Undo"
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowCounterClockwise className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Redo"
            title="Redo"
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowCounterClockwise className="size-4 -scale-x-100" />
          </button>
        </div>

        {/* Aspect Ratio Switchers */}
        <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-1">
          <RatioButton
            w={16}
            h={9}
            label="16:9"
            active={aspectRatio === '16:9'}
            onClick={() => setAspectRatio('16:9')}
          />
          <RatioButton
            w={9}
            h={16}
            label="9:16"
            active={aspectRatio === '9:16'}
            onClick={() => setAspectRatio('9:16')}
          />
          <RatioButton
            w={1}
            h={1}
            label="1:1"
            active={aspectRatio === '1:1'}
            onClick={() => setAspectRatio('1:1')}
          />
          <RatioButton
            w={4}
            h={5}
            label="4:5"
            active={aspectRatio === '4:5'}
            onClick={() => setAspectRatio('4:5')}
          />
          <RatioButton
            w={21}
            h={9}
            label="21:9"
            active={aspectRatio === '21:9'}
            onClick={() => setAspectRatio('21:9')}
          />
        </div>
      </div>

      {/* Modular Canvas Preview Viewport */}
      <CanvasPreview
        aspectRatio={aspectRatio}
        activeTemplateId={activeTemplateId}
        backgroundStyle={backgroundStyle}
        products={products}
        layoutConfig={layoutConfig}
        currentTimeSec={currentTimeSec}
        durationSec={durationSec}
        isPlaying={isPlaying}
        highlightedCopyId={highlightedCopyId}
        onUpdateLayout={onUpdateLayout}
      />
    </section>
  )
}

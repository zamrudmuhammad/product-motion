import { useEffect, useState } from 'react'
import { CaretDown, Pause, Play } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@product-show/ui/components/dropdown-menu'

export const PREVIEW_FPS_OPTIONS = [60, 30] as const
export type PreviewFps = (typeof PREVIEW_FPS_OPTIONS)[number]

export const MIN_DURATION_SEC = 3
export const MAX_DURATION_SEC = 60
export const DURATION_PRESETS_SEC = [10, 15, 20, 30, 60] as const

export function clampDurationSec(value: number): number {
  if (!Number.isFinite(value)) return MIN_DURATION_SEC
  return Math.min(MAX_DURATION_SEC, Math.max(MIN_DURATION_SEC, Math.round(value)))
}

export interface TimelinePanelProps {
  currentTimeSec: number
  durationSec: number
  isPlaying: boolean
  previewFps: PreviewFps
  onPreviewFpsChange: (fps: PreviewFps) => void
  onDurationChange: (durationSec: number) => void
  onTogglePlay: () => void
  onSeek: (timeSec: number) => void
}

export function TimelinePanel({
  currentTimeSec,
  durationSec,
  isPlaying,
  previewFps,
  onPreviewFpsChange,
  onDurationChange,
  onTogglePlay,
  onSeek,
}: TimelinePanelProps) {
  const progressPercent = Math.min(100, Math.max(0, (currentTimeSec / durationSec) * 100))
  const [durationDraft, setDurationDraft] = useState(String(durationSec))
  const [durationMenuOpen, setDurationMenuOpen] = useState(false)

  useEffect(() => {
    if (!durationMenuOpen) setDurationDraft(String(durationSec))
  }, [durationSec, durationMenuOpen])

  const commitDuration = (raw: string) => {
    const parsed = Number.parseInt(raw, 10)
    const next = clampDurationSec(parsed)
    onDurationChange(next)
    setDurationDraft(String(next))
  }

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const clickX = e.clientX - rect.left
    const percent = Math.max(0, Math.min(1, clickX / rect.width))
    onSeek(percent * durationSec)
  }

  return (
    <footer className="flex h-14 justify-center bg-card select-none">
      <div className="flex h-full w-full max-w-[800px] items-center justify-between px-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
          className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105"
        >
          {isPlaying ? (
            <Pause className="size-4 fill-current" />
          ) : (
            <Play className="size-4 fill-current ml-0.5" />
          )}
        </button>
        <span className="text-xs font-medium tabular-nums font-mono">
          {currentTimeSec.toFixed(1)}s / {durationSec.toFixed(1)}s
        </span>
      </div>

      {/* Interactive Timeline Bar */}
      <div className="flex flex-1 items-center px-8">
        <div
          onClick={handleTrackClick}
          className="relative h-2.5 w-full cursor-pointer overflow-hidden rounded-full bg-muted transition-all hover:h-3.5"
        >
          <div
            className={`h-full rounded-full bg-primary ${isPlaying ? '' : 'transition-all duration-75'}`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <DropdownMenu
          open={durationMenuOpen}
          onOpenChange={(open) => {
            setDurationMenuOpen(open)
            if (open) setDurationDraft(String(durationSec))
          }}
        >
          <DropdownMenuTrigger
            className="inline-flex h-[30px] items-center gap-1 rounded-md border border-border/60 bg-muted/50 px-2 text-[10px] font-semibold tabular-nums text-foreground outline-none hover:bg-muted"
            aria-label="Pilih durasi"
          >
            {durationSec}s
            <CaretDown className="size-3 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            side="top"
            sideOffset={8}
            className="w-28 min-w-28 p-1.5"
          >
            <p className="mb-1.5 px-1 text-[10px] font-medium text-muted-foreground">
              Durasi
            </p>
            <div className="flex flex-col gap-0.5">
              {DURATION_PRESETS_SEC.map((sec) => {
                const selected = durationSec === sec
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      onDurationChange(sec)
                      setDurationDraft(String(sec))
                      setDurationMenuOpen(false)
                    }}
                    className={`w-full rounded-md px-2 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                      selected
                        ? 'bg-primary text-primary-foreground'
                        : 'text-foreground hover:bg-muted'
                    }`}
                  >
                    {sec}s
                  </button>
                )
              })}
            </div>
            <div
              className="mt-1.5 border-t border-border/50 pt-1.5"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-1 rounded-md border border-border bg-background px-1.5">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  aria-label="Durasi custom (detik)"
                  value={durationDraft}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/[^\d]/g, '').slice(0, 2)
                    setDurationDraft(digits)
                    const parsed = Number.parseInt(digits, 10)
                    if (Number.isFinite(parsed) && parsed >= MIN_DURATION_SEC) {
                      onDurationChange(clampDurationSec(parsed))
                    }
                  }}
                  onBlur={() => commitDuration(durationDraft)}
                  onKeyDown={(e) => {
                    e.stopPropagation()
                    if (e.key === 'Enter') {
                      commitDuration(durationDraft)
                      setDurationMenuOpen(false)
                    }
                  }}
                  className="h-8 min-w-0 flex-1 bg-transparent text-center text-xs font-semibold tabular-nums outline-none"
                />
                <span className="text-[10px] font-semibold text-muted-foreground">s</span>
              </div>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="flex items-center gap-1 rounded-md bg-muted/50 p-0.5 border border-border/60">
          {PREVIEW_FPS_OPTIONS.map((fps) => (
            <button
              key={fps}
              type="button"
              onClick={() => onPreviewFpsChange(fps)}
              className={`rounded px-2 py-1 text-[10px] font-semibold tabular-nums transition-all ${
                previewFps === fps
                  ? 'bg-white text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {fps} FPS
            </button>
          ))}
        </div>
      </div>
      </div>
    </footer>
  )
}

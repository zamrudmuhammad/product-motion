import { Pause, Play } from '@phosphor-icons/react'

export interface TimelinePanelProps {
  currentTimeSec: number
  durationSec: number
  isPlaying: boolean
  onTogglePlay: () => void
  onSeek: (timeSec: number) => void
}

export function TimelinePanel({
  currentTimeSec,
  durationSec,
  isPlaying,
  onTogglePlay,
  onSeek,
}: TimelinePanelProps) {
  const progressPercent = Math.min(100, Math.max(0, (currentTimeSec / durationSec) * 100))

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const clickX = e.clientX - rect.left
    const percent = Math.max(0, Math.min(1, clickX / rect.width))
    onSeek(percent * durationSec)
  }

  return (
    <footer className="flex h-14 items-center justify-between border-t border-border bg-card px-4 select-none">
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
            className="h-full rounded-full bg-primary transition-all duration-75"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="text-xs text-muted-foreground font-medium">Timeline Sync</div>
    </footer>
  )
}

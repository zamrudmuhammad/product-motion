export const CONTENT_SCALE_OPTIONS = [0.75, 1, 1.25, 1.5] as const

export function CanvasScaleControl({
  value,
  onChange,
}: {
  value: number
  onChange: (next: number) => void
}) {
  const activeValue = value || 1
  return (
    <div className="flex shrink-0 rounded-lg border border-border/60 bg-muted/80 p-0.5">
      {CONTENT_SCALE_OPTIONS.map((scale) => {
        const isActive = activeValue === scale
        return (
          <button
            key={scale}
            type="button"
            onClick={() => onChange(scale)}
            className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-all ${
              isActive
                ? 'bg-white text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {scale}x
          </button>
        )
      })}
    </div>
  )
}

import type { AspectRatioType } from './templates-engine'

const RATIOS: { w: number; h: number; label: AspectRatioType }[] = [
  { w: 16, h: 9, label: '16:9' },
  { w: 9, h: 16, label: '9:16' },
  { w: 1, h: 1, label: '1:1' },
  { w: 4, h: 5, label: '4:5' },
  { w: 21, h: 9, label: '21:9' },
]

export function AspectRatioPicker({
  value,
  onChange,
}: {
  value: AspectRatioType
  onChange: (next: AspectRatioType) => void
}) {
  return (
    <div className="flex items-center justify-between gap-0.5">
      {RATIOS.map((ratio) => {
        const active = value === ratio.label
        const scale = Math.min(16 / ratio.w, 12 / ratio.h)
        return (
          <button
            key={ratio.label}
            type="button"
            aria-label={ratio.label}
            title={ratio.label}
            onClick={() => onChange(ratio.label)}
            aria-pressed={active}
            className={`flex h-8 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-md ${
              active ? 'text-foreground' : 'text-muted-foreground/50 hover:bg-muted hover:text-foreground'
            }`}
          >
            <div
              className={`rounded-[2px] border-2 ${active ? 'border-foreground' : 'border-current'}`}
              style={{ width: `${Math.round(ratio.w * scale)}px`, height: `${Math.round(ratio.h * scale)}px` }}
            />
            <span className="text-[9px] font-medium leading-none">{ratio.label}</span>
          </button>
        )
      })}
    </div>
  )
}

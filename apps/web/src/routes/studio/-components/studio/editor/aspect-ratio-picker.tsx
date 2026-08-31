import { CaretDown } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@product-show/ui/components/dropdown-menu'
import { cn } from '@product-show/ui/lib/utils'
import type { AspectRatioType } from './templates-engine'

const RATIOS: { w: number; h: number; label: AspectRatioType }[] = [
  { w: 16, h: 9, label: '16:9' },
  { w: 9, h: 16, label: '9:16' },
  { w: 1, h: 1, label: '1:1' },
  { w: 4, h: 5, label: '4:5' },
  { w: 21, h: 9, label: '21:9' },
]

function RatioPreview({ w, h }: { w: number; h: number }) {
  const scale = Math.min(16 / w, 12 / h)
  return (
    <span
      className="inline-block shrink-0 rounded-[2px] border-2 border-current"
      style={{ width: `${Math.round(w * scale)}px`, height: `${Math.round(h * scale)}px` }}
    />
  )
}

export function AspectRatioPicker({
  value,
  onChange,
  className,
  showCaret = true,
}: {
  value: AspectRatioType
  onChange: (next: AspectRatioType) => void
  className?: string
  showCaret?: boolean
}) {
  const active = RATIOS.find((ratio) => ratio.label === value) ?? RATIOS[1]
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Aspect ratio"
          title="Aspect ratio"
          className={cn(
            "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-[min(var(--radius-md),12px)] border border-border/60 bg-white/70 px-2 text-xs font-medium text-foreground outline-none transition-colors hover:bg-white focus-visible:ring-3 focus-visible:ring-ring/50",
            className
          )}
        >
          <RatioPreview w={active.w} h={active.h} />
          <span>{value}</span>
          {showCaret && <CaretDown className="size-3 text-muted-foreground" />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(next as AspectRatioType)}>
          {RATIOS.map((ratio) => (
            <DropdownMenuRadioItem key={ratio.label} value={ratio.label}>
              <RatioPreview w={ratio.w} h={ratio.h} />
              <span>{ratio.label}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

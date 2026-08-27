import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  AlignBottom,
  AlignCenterVertical,
  AlignLeft,
  AlignRight,
  AlignTop,
  TextAlignCenter,
  TextAlignJustify,
  TextStrikethrough,
  TextUnderline,
} from '@phosphor-icons/react'
import {
  COPY_FONT_OPTIONS,
  COPY_WEIGHT_OPTIONS,
  resolveCopyStyle,
  type CopyAlign,
  type CopyCase,
  type CopyDecoration,
  type CopyDisplay,
  type CopyItemId,
  type CopyStyle,
  type CopyVAlign,
  type TemplateElementLayout,
} from '../templates-engine'

const POPOVER_WIDTH = 256

function SegButton({
  active,
  onClick,
  children,
  className = '',
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-6 min-w-6 flex-1 items-center justify-center rounded-md text-[10px] font-semibold transition-colors ${
        active ? 'bg-white text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
      } ${className}`}
    >
      {children}
    </button>
  )
}

export function CopyStylePopover({
  itemId,
  layoutConfig,
  onUpdateLayout,
  anchor,
  onClose,
}: {
  itemId: CopyItemId
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
  anchor: HTMLElement
  onClose: () => void
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const style = resolveCopyStyle(itemId, layoutConfig)
  const showDisplay = itemId !== 'clipart_badge'

  const patchStyle = (next: Partial<CopyStyle>) => {
    onUpdateLayout({
      copyStyles: {
        ...layoutConfig.copyStyles,
        [itemId]: { ...layoutConfig.copyStyles?.[itemId], ...next },
      },
    })
  }

  useLayoutEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const rect = anchor.getBoundingClientRect()
    const height = panel.offsetHeight
    const top = Math.max(8, Math.min(rect.top, window.innerHeight - height - 8))
    const left = rect.left - POPOVER_WIDTH - 10
    panel.style.top = `${top}px`
    panel.style.left = `${Math.max(8, left)}px`
  }, [anchor, itemId])

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (panelRef.current?.contains(target) || anchor.contains(target)) return
      onClose()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [anchor, onClose])

  const label = itemId === 'title' ? 'Title' : itemId === 'cta' ? 'CTA' : 'Badge'

  return createPortal(
    <div
      ref={panelRef}
      className="fixed z-50 rounded-xl border border-border/60 bg-white p-2.5 shadow-lg"
      style={{ width: POPOVER_WIDTH }}
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[12px] font-semibold text-foreground">Typography</span>
        <span className="text-[10px] font-medium text-muted-foreground">{label}</span>
      </div>

      <div className="space-y-1.5">
        <select
          value={style.fontFamily}
          onChange={(e) => patchStyle({ fontFamily: e.target.value })}
          className="h-7 w-full rounded-md border border-border/70 bg-white px-2 text-[11px] outline-none"
        >
          {COPY_FONT_OPTIONS.map((font) => (
            <option key={font.id} value={font.id}>
              {font.label}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-[1fr_52px] gap-1">
          <select
            value={style.fontWeight}
            onChange={(e) => patchStyle({ fontWeight: Number(e.target.value) })}
            className="h-7 w-full rounded-md border border-border/70 bg-white px-2 text-[11px] outline-none"
          >
            {COPY_WEIGHT_OPTIONS.map((weight) => (
              <option key={weight.id} value={weight.id}>
                {weight.label}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={8}
            max={72}
            value={style.fontSize}
            onChange={(e) => patchStyle({ fontSize: Number(e.target.value) || 12 })}
            className="h-7 w-full rounded-md border border-border/70 bg-white px-1.5 text-[11px] outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() =>
              patchStyle({ lineHeight: style.lineHeight === 'auto' ? 1.2 : 'auto' })
            }
            className="h-7 rounded-md border border-border/70 bg-white px-2 text-left text-[10px] text-muted-foreground"
          >
            LH {style.lineHeight === 'auto' ? 'Auto' : style.lineHeight}
          </button>
          <input
            type="number"
            value={style.letterSpacingPct}
            onChange={(e) => patchStyle({ letterSpacingPct: Number(e.target.value) || 0 })}
            className="h-7 rounded-md border border-border/70 bg-white px-2 text-[10px] outline-none"
            placeholder="LS %"
            aria-label="Letter spacing"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="w-14 shrink-0 text-[10px] text-muted-foreground">Align</span>
          <div className="flex min-w-0 flex-1 rounded-md bg-muted p-0.5">
            {(
              [
                ['left', <AlignLeft key="l" className="size-3.5" />],
                ['center', <TextAlignCenter key="c" className="size-3.5" />],
                ['right', <AlignRight key="r" className="size-3.5" />],
                ['justify', <TextAlignJustify key="j" className="size-3.5" />],
              ] as const
            ).map(([id, icon]) => (
              <SegButton
                key={id}
                active={style.align === id}
                onClick={() => patchStyle({ align: id as CopyAlign })}
              >
                {icon}
              </SegButton>
            ))}
          </div>
          <div className="flex rounded-md bg-muted p-0.5">
            {(
              [
                ['top', <AlignTop key="t" className="size-3.5" />],
                ['middle', <AlignCenterVertical key="m" className="size-3.5" />],
                ['bottom', <AlignBottom key="b" className="size-3.5" />],
              ] as const
            ).map(([id, icon]) => (
              <SegButton
                key={id}
                active={style.valign === id}
                onClick={() => patchStyle({ valign: id as CopyVAlign })}
                className="flex-none px-1"
              >
                {icon}
              </SegButton>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-14 shrink-0 text-[10px] text-muted-foreground">Decor</span>
          <div className="flex min-w-0 flex-1 rounded-md bg-muted p-0.5">
            <SegButton
              active={style.decoration === 'none'}
              onClick={() => patchStyle({ decoration: 'none' })}
            >
              —
            </SegButton>
            <SegButton
              active={style.decoration === 'underline'}
              onClick={() => patchStyle({ decoration: 'underline' as CopyDecoration })}
            >
              <TextUnderline className="size-3.5" />
            </SegButton>
            <SegButton
              active={style.decoration === 'line-through'}
              onClick={() => patchStyle({ decoration: 'line-through' })}
            >
              <TextStrikethrough className="size-3.5" />
            </SegButton>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-14 shrink-0 text-[10px] text-muted-foreground">Case</span>
          <div className="flex min-w-0 flex-1 rounded-md bg-muted p-0.5">
            {(
              [
                ['none', '—'],
                ['uppercase', 'AG'],
                ['lowercase', 'ag'],
                ['capitalize', 'Ag'],
                ['small-caps', 'ᴀɢ'],
              ] as const
            ).map(([id, caseLabel]) => (
              <SegButton
                key={id}
                active={style.textCase === id}
                onClick={() => patchStyle({ textCase: id as CopyCase })}
              >
                {caseLabel}
              </SegButton>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-14 shrink-0 text-[10px] text-muted-foreground">Color</span>
          <div className="flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded-md border border-border/70 px-1.5">
            <input
              type="color"
              value={style.color}
              onChange={(e) => patchStyle({ color: e.target.value })}
              className="size-4 cursor-pointer rounded-sm border-0 bg-transparent p-0"
            />
            <span className="truncate text-[10px] font-medium uppercase text-foreground">
              {style.color}
            </span>
          </div>
          {showDisplay && (
            <div className="flex rounded-md bg-muted p-0.5">
              <SegButton
                active={style.display === 'text'}
                onClick={() => patchStyle({ display: 'text' as CopyDisplay })}
                className="px-1.5"
              >
                Text
              </SegButton>
              <SegButton
                active={style.display === 'button'}
                onClick={() => patchStyle({ display: 'button' })}
                className="px-1.5"
              >
                Btn
              </SegButton>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

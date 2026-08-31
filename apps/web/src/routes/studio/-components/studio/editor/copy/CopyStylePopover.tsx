import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  AlignCenterHorizontal,
  AlignLeft,
  AlignRight,
  Gear,
  TextAlignCenter,
  TextAlignJustify,
  TextStrikethrough,
  TextUnderline,
} from '@phosphor-icons/react'
import {
  COPY_FONT_OPTIONS,
  COPY_LINE_HEIGHT_OPTIONS,
  COPY_SIZE_OPTIONS,
  COPY_WEIGHT_OPTIONS,
  resolveButtonFill,
  resolveCopyStyle,
  type CopyCase,
  type CopyDecoration,
  type CopyDisplay,
  type CopyItemId,
  type CopyStyle,
  type TemplateElementLayout,
} from '../templates-engine'

const POPOVER_WIDTH = 256

function SegButton({
  active,
  onClick,
  children,
  className = '',
  label,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
  className?: string
  label?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`inline-flex h-[22px] py-0 min-w-6 flex-1 items-center justify-center rounded-md text-[10px] font-semibold transition-colors ${
        active ? 'bg-white text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
      } ${className}`}
    >
      {children}
    </button>
  )
}

function PlaceBtn({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean
  onClick: () => void
  label: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`inline-flex h-[22px] py-0 flex-1 items-center justify-center rounded-lg bg-[#E0F1FF] text-[#309DFE] ${
        active ? 'outline outline-1 outline-[#309DFE]' : ''
      }`}
    >
      {children}
    </button>
  )
}

function spanFill(place: 'left' | 'center' | 'right', span: 1 | 2 | 3) {
  if (span === 3) return [true, true, true]
  if (place === 'left') return [true, span === 2, false]
  if (place === 'right') return [false, span === 2, true]
  return span === 2 ? [true, true, false] : [false, true, false]
}

function spanFromCell(place: 'left' | 'center' | 'right', cell: 0 | 1 | 2): 1 | 2 | 3 {
  if (place === 'left') return (cell + 1) as 1 | 2 | 3
  if (place === 'right') return (3 - cell) as 1 | 2 | 3
  if (cell === 1) return 1
  if (cell === 0) return 2
  return 3
}

export function CopyItemPosition({
  itemId,
  layoutConfig,
  onUpdateLayout,
}: {
  itemId: CopyItemId
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
}) {
  const styleId = itemId === 'product_info' ? 'product_headline' : itemId
  const style = resolveCopyStyle(styleId, layoutConfig)
  const placement = style.placement === 'right' || style.placement === 'center' ? style.placement : 'left'
  const colSpan = style.colSpan === 1 || style.colSpan === 3 ? style.colSpan : 2
  const fill = spanFill(placement, colSpan)
  const patch = (next: Partial<CopyStyle>) => {
    onUpdateLayout({
      copyStyles: {
        ...layoutConfig.copyStyles,
        [styleId]: { ...layoutConfig.copyStyles?.[styleId], ...next },
      },
    })
  }
  return (
    <div onPointerDown={(event) => event.stopPropagation()} className="grid grid-cols-2 gap-2">
      <div className="space-y-0.5">
        <div className="text-[10px] font-medium text-muted-foreground">Position</div>
        <div className="flex gap-0.5">
          {(
            [
              ['left', <AlignLeft key="l" className="size-3.5" />, 'Align left'],
              ['center', <AlignCenterHorizontal key="c" className="size-3.5" />, 'Align center'],
              ['right', <AlignRight key="r" className="size-3.5" />, 'Align right'],
            ] as const
          ).map(([id, icon, label]) => (
            <PlaceBtn key={id} active={placement === id} onClick={() => patch({ placement: id })} label={label}>
              {icon}
            </PlaceBtn>
          ))}
        </div>
      </div>
      <div className="space-y-0.5">
        <div className="text-[10px] font-medium text-muted-foreground">Width</div>
        <div className="flex h-[22px] gap-0.5 rounded-lg bg-[#E0F1FF] p-0.5">
          {([0, 1, 2] as const).map((cell) => {
            const span = spanFromCell(placement, cell)
            return (
              <button
                key={cell}
                type="button"
                aria-label={span === 3 ? 'Full width' : `${span} columns`}
                title={span === 3 ? '3 columns' : `${span} columns`}
                onClick={() => patch({ colSpan: span })}
                className={`min-w-0 flex-1 rounded-md ${fill[cell] ? 'bg-[#309DFE]' : 'bg-[#309DFE]/20'} ${
                  colSpan === span ? 'outline outline-1 outline-[#309DFE]' : ''
                }`}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function CopyStylePopover({
  itemId,
  layoutConfig,
  onUpdateLayout,
  anchor,
  onClose,
  preferRight = false,
  panel = false,
}: {
  itemId: CopyItemId
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
  anchor?: HTMLElement | null
  onClose?: () => void
  preferRight?: boolean
  panel?: boolean
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const style = resolveCopyStyle(itemId, layoutConfig)
  const showDisplay = itemId !== 'clipart_badge' && itemId !== 'product_headline' && itemId !== 'product_desc'

  const patchStyle = (next: Partial<CopyStyle>) => {
    onUpdateLayout({
      copyStyles: {
        ...layoutConfig.copyStyles,
        [itemId]: { ...layoutConfig.copyStyles?.[itemId], ...next },
      },
    })
  }

  useLayoutEffect(() => {
    const el = panelRef.current
    if (panel || !el || !anchor) return
    const rect = anchor.getBoundingClientRect()
    const height = el.offsetHeight
    const top = Math.max(8, Math.min(rect.top, window.innerHeight - height - 8))
    const left = preferRight
      ? Math.min(rect.right + 10, window.innerWidth - POPOVER_WIDTH - 8)
      : rect.left - POPOVER_WIDTH - 10
    el.style.top = `${top}px`
    el.style.left = `${Math.max(8, left)}px`
  }, [anchor, panel, preferRight])

  useEffect(() => {
    if (panel || !anchor || !onClose) return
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
  }, [anchor, onClose, panel])

  const label = itemId === 'title' ? 'Headline' : itemId === 'cta' ? 'CTA' : 'Badge'
  const sizeOptions = (COPY_SIZE_OPTIONS as readonly number[]).includes(style.fontSize)
    ? [...COPY_SIZE_OPTIONS]
    : [...COPY_SIZE_OPTIONS, style.fontSize].sort((a, b) => a - b)
  const lineHeightValue = String(style.lineHeight)
  const lineHeightOptions = COPY_LINE_HEIGHT_OPTIONS.some(
    (option) => String(option.id) === lineHeightValue,
  )
    ? COPY_LINE_HEIGHT_OPTIONS
    : [
        ...COPY_LINE_HEIGHT_OPTIONS,
        {
          id: style.lineHeight,
          label: style.lineHeight === 'auto' ? 'Auto' : `${style.lineHeight}×`,
        },
      ]

  const content = (
    <div
      ref={panelRef}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      className={`${panel ? '' : 'fixed z-50 rounded-xl bg-white p-2 shadow-lg'}`}
      style={{ width: panel ? '100%' : POPOVER_WIDTH }}
    >
      <div className="mb-3">
        <CopyItemPosition
          itemId={itemId}
          layoutConfig={layoutConfig}
          onUpdateLayout={onUpdateLayout}
        />
      </div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold text-foreground">Typography</span>
        {showDisplay ? (
          <div className="flex rounded-md bg-muted p-0.5">
            <SegButton
              active={style.display === 'text'}
              onClick={() => patchStyle({ display: 'text' as CopyDisplay })}
              className="px-2"
            >
              Text
            </SegButton>
            <SegButton
              active={style.display === 'button'}
              onClick={() => patchStyle({ display: 'button' })}
              className="px-2"
            >
              Btn
            </SegButton>
          </div>
        ) : (
          <span className="text-[10px] font-medium text-muted-foreground">{label}</span>
        )}
      </div>

      <div className="space-y-1">
        <select
          value={style.fontFamily}
          onChange={(e) => patchStyle({ fontFamily: e.target.value })}
          className="h-[22px] py-0 w-full rounded-md border border-border/70 bg-white px-2 text-[11px] outline-none"
        >
          {COPY_FONT_OPTIONS.map((font) => (
            <option key={font.id} value={font.id}>
              {font.label}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-[1fr_64px] gap-1">
          <select
            value={style.fontWeight}
            onChange={(e) => patchStyle({ fontWeight: Number(e.target.value) })}
            className="h-[22px] py-0 w-full rounded-md border border-border/70 bg-white px-2 text-[11px] outline-none"
          >
            {COPY_WEIGHT_OPTIONS.map((weight) => (
              <option key={weight.id} value={weight.id}>
                {weight.label}
              </option>
            ))}
          </select>
          <select
            value={style.fontSize}
            onChange={(e) => patchStyle({ fontSize: Number(e.target.value) })}
            className="h-[22px] py-0 w-full rounded-md border border-border/70 bg-white px-1.5 text-[11px] outline-none"
            aria-label="Font size"
          >
            {sizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-1">
          <select
            value={lineHeightValue}
            onChange={(e) => {
              const value = e.target.value
              patchStyle({ lineHeight: value === 'auto' ? 'auto' : Number(value) })
            }}
            className="h-[22px] py-0 rounded-md border border-border/70 bg-white px-2 text-[11px] outline-none"
            aria-label="Line height"
          >
            {lineHeightOptions.map((option) => (
              <option key={String(option.id)} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={style.letterSpacingPct}
            onChange={(e) => patchStyle({ letterSpacingPct: Number(e.target.value) || 0 })}
            className="h-[22px] py-0 rounded-md border border-border/70 bg-white px-2 text-[10px] outline-none"
            placeholder="LS %"
            aria-label="Letter spacing"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="w-14 shrink-0 text-[10px] text-muted-foreground">Align</span>
          <div className="flex min-w-0 flex-1 rounded-md bg-muted p-0.5">
            {(
              [
                ['auto', 'Auto'],
                ['left', <AlignLeft key="l" className="size-3.5" />],
                ['center', <TextAlignCenter key="c" className="size-3.5" />],
                ['right', <AlignRight key="r" className="size-3.5" />],
                ['justify', <TextAlignJustify key="j" className="size-3.5" />],
              ] as const
            ).map(([id, icon]) => (
              <SegButton
                key={id}
                active={(layoutConfig.copyStyles?.[itemId]?.align ?? 'auto') === id}
                onClick={() => patchStyle({ align: id })}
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
          <div className="flex h-[22px] py-0 min-w-0 flex-1 items-center gap-1.5 rounded-md border border-border/70 px-1.5">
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
        </div>
        {style.display === 'button' && (
          <div className="flex items-center gap-2">
            <span className="w-14 shrink-0 text-[10px] text-muted-foreground">Fill</span>
            <div className="flex h-[22px] py-0 min-w-0 flex-1 items-center gap-1.5 rounded-md border border-border/70 px-1.5">
              <input
                type="color"
                value={resolveButtonFill(style)}
                onChange={(e) => patchStyle({ backgroundColor: e.target.value })}
                className="size-4 cursor-pointer rounded-sm border-0 bg-transparent p-0"
              />
              <span className="truncate text-[10px] font-medium uppercase text-foreground">
                {style.backgroundColor || `Auto ${resolveButtonFill(style)}`}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )

  return panel ? content : createPortal(content, document.body)
}

export function CopyStyleTrigger({
  itemId,
  openId,
  onToggle,
  layoutConfig,
  onUpdateLayout,
}: {
  itemId: CopyItemId
  openId: CopyItemId | null
  onToggle: (id: CopyItemId) => void
  layoutConfig: TemplateElementLayout
  onUpdateLayout: (patch: Partial<TemplateElementLayout>) => void
}) {
  const buttonRef = useRef<HTMLButtonElement>(null)

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation()
          onToggle(itemId)
        }}
        className={`inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground/70 transition-colors hover:bg-black/5 hover:text-foreground ${
          openId === itemId ? 'text-foreground' : ''
        }`}
        aria-label="Typography"
        title="Typography"
      >
        <Gear className="size-3.5" />
      </button>
      {openId === itemId && buttonRef.current && (
        <CopyStylePopover
          itemId={itemId}
          layoutConfig={layoutConfig}
          onUpdateLayout={onUpdateLayout}
          anchor={buttonRef.current}
          onClose={() => onToggle(itemId)}
          preferRight
        />
      )}
    </>
  )
}

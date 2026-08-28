import { useState } from 'react'
import { CaretRight } from '@phosphor-icons/react'

export function AccordionSection({
  title,
  icon,
  children,
  footer,
  defaultOpen = false,
  wrapperClassName = 'rounded-lg',
  contentClassName,
}: {
  title: string
  icon?: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  defaultOpen?: boolean
  wrapperClassName?: string
  contentClassName?: string
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className={`overflow-hidden ${wrapperClassName}`}>
      <div className="properties-accordion-frame rounded-lg bg-[#e8e8e8]">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-between rounded-t-lg bg-white p-3 text-[13px] font-medium transition-colors hover:text-foreground"
        >
          <span className="flex items-center gap-2">
            {icon}
            {title}
          </span>
          <CaretRight
            className={`size-3.5 text-muted-foreground transition-transform ${
              open ? 'rotate-90' : ''
            }`}
          />
        </button>
        {open && (
          <div className={`rounded-b-lg bg-white pb-3 pt-0 text-[11px] ${contentClassName ?? 'px-3'}`}>
            {children}
          </div>
        )}
        {footer}
      </div>
    </div>
  )
}

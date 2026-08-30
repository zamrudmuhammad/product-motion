import { useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  CaretDown,
  ChatTeardropText,
  ChartPieSlice,
  Folders,
  VideoCamera,
} from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@product-show/ui/components/dropdown-menu'

export type StudioTabId = 'overview' | 'projects' | 'editor' | 'feedback'

const NAV_ITEMS = [
  { id: 'overview' as const, label: 'Overview', icon: ChartPieSlice },
  { id: 'projects' as const, label: 'Projects', icon: Folders },
  { id: 'editor' as const, label: 'Editor', icon: VideoCamera },
  { id: 'feedback' as const, label: 'Feedback', icon: ChatTeardropText },
]

export function StudioSidebar({
  activeTab,
  onSelectTab,
}: {
  activeTab: StudioTabId
  onSelectTab: (tab: StudioTabId) => void
}) {
  const [host, setHost] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    setHost(document.getElementById('studio-header-nav'))
  }, [])

  const active = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[2]
  const ActiveIcon = active.icon

  if (!host) return null

  return createPortal(
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Studio menu"
        className="inline-flex h-8 items-center gap-1 rounded-md px-1.5 text-[12px] font-medium text-muted-foreground outline-none transition-colors hover:bg-black/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <ActiveIcon className="size-4 shrink-0" />
        <span>{active.label}</span>
        <CaretDown className="size-3 shrink-0" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={8} className="min-w-44">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          return (
            <DropdownMenuItem
              key={item.id}
              onSelect={() => onSelectTab(item.id)}
              onClick={() => onSelectTab(item.id)}
              className={isActive ? 'bg-black/8 font-medium text-foreground' : ''}
            >
              <Icon className="size-4" />
              {item.label}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>,
    host,
  )
}

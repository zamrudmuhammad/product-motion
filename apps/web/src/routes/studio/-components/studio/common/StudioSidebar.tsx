import {
  ChatTeardropText,
  ChartPieSlice,
  Folders,
  SidebarSimple,
  VideoCamera,
} from '@phosphor-icons/react'

export type StudioTabId = 'overview' | 'projects' | 'editor' | 'feedback'

interface StudioSidebarProps {
  activeTab: StudioTabId
  onSelectTab: (tab: StudioTabId) => void
  collapsed: boolean
  onToggleCollapse: () => void
}

export function StudioSidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
}: StudioSidebarProps) {
  const navItems = [
    { id: 'overview' as const, label: 'Overview', icon: ChartPieSlice },
    { id: 'projects' as const, label: 'Projects', icon: Folders },
    { id: 'editor' as const, label: 'Editor', icon: VideoCamera },
    { id: 'feedback' as const, label: 'Feedback', icon: ChatTeardropText },
  ]

  return (
    <aside
      className={`flex flex-col overflow-hidden bg-transparent py-0 px-0 transition-all duration-200 ${
        collapsed ? 'w-9' : 'w-44'
      }`}
    >
      {/* Collapse / Expand Header */}
      <div
        className={`flex items-center pb-2 border-b border-border/40 ${
          collapsed ? 'justify-center' : 'justify-between px-1'
        }`}
      >
        {!collapsed && (
          <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Studio
          </span>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-black/5 hover:text-foreground"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <SidebarSimple className={`size-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Nav list */}
      <nav className="mt-2 flex flex-1 flex-col gap-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              title={collapsed ? item.label : undefined}
              className={`flex items-center rounded-lg p-2 text-[12px] font-medium transition-colors ${
                collapsed ? 'justify-center w-9 h-9' : 'gap-2.5 px-2.5'
              } ${
                isActive
                  ? 'bg-black/10 text-foreground font-semibold shadow-sm'
                  : 'text-muted-foreground hover:bg-black/5 hover:text-foreground'
              }`}
            >
              <Icon className="size-4 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          )
        })}
      </nav>
    </aside>
  )
}

import {
  ChartLineUp,
  DownloadSimple,
  GlobeHemisphereWest,
  Lightning,
  Users,
  VideoCamera,
} from '@phosphor-icons/react'

export function OverviewView() {
  const globalStats = [
    {
      label: 'Your Video Exports',
      value: '24',
      sub: '+6 this week',
      icon: DownloadSimple,
      badge: 'Personal',
      badgeColor: 'bg-primary/10 text-primary',
    },
    {
      label: 'Global Rendered Videos',
      value: '184,920',
      sub: '+12.4k today worldwide',
      icon: GlobeHemisphereWest,
      badge: 'Worldwide',
      badgeColor: 'bg-emerald-500/10 text-emerald-600',
    },
    {
      label: 'Avg. Render Speed',
      value: '2.4s',
      sub: 'Cloud GPU Accelerated',
      icon: Lightning,
      badge: 'Turbo',
      badgeColor: 'bg-amber-500/10 text-amber-600',
    },
    {
      label: 'Active Creators Online',
      value: '1,428',
      sub: 'Across 48 countries',
      icon: Users,
      badge: 'Live',
      badgeColor: 'bg-blue-500/10 text-blue-600',
    },
  ]

  const topTemplatesWorldwide = [
    { name: 'Bento reveal', share: '38%', count: '70.2k renders' },
    { name: 'Floating product', share: '27%', count: '49.9k renders' },
    { name: 'Cinematic zoom', share: '18%', count: '33.2k renders' },
    { name: 'Typography focus', share: '11%', count: '20.3k renders' },
    { name: 'Quick loop', share: '6%', count: '11.1k renders' },
  ]

  const recentGlobalActivities = [
    { location: 'Tokyo, Japan', template: 'Bento reveal', time: 'Just now', format: '9:16' },
    { location: 'Berlin, Germany', template: 'Floating product', time: '1m ago', format: '16:9' },
    { location: 'Jakarta, Indonesia', template: 'Cinematic zoom', time: '3m ago', format: '9:16' },
    { location: 'San Francisco, USA', template: 'Bento reveal', time: '5m ago', format: '1:1' },
    { location: 'London, UK', template: 'Typography focus', time: '8m ago', format: '4:5' },
  ]

  return (
    <div className="flex flex-1 flex-col overflow-y-auto rounded-lg bg-white p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between border-b border-border/40 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-foreground">App Global Overview</h2>
            <span className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Network
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Aktivitas generasi video real-time dan analitik ekspor global di seluruh dunia
          </p>
        </div>
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <ChartLineUp className="size-5" />
        </div>
      </div>

      {/* Main KPI Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {globalStats.map((stat, i) => {
          const Icon = stat.icon
          return (
            <div
              key={i}
              className="flex flex-col justify-between rounded-xl border border-border/70 bg-card p-4 transition-all hover:border-foreground/20 hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">{stat.label}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${stat.badgeColor}`}>
                  {stat.badge}
                </span>
              </div>
              <div className="my-3">
                <p className="text-2xl font-bold text-foreground tabular-nums tracking-tight">
                  {stat.value}
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Icon className="size-3.5" />
                <span>{stat.sub}</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* 2-Column Section: Top Templates & Live Global Activity */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Popular Templates Worldwide */}
        <div className="rounded-xl border border-border/70 p-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Most Used Templates Worldwide
            </h3>
            <span className="text-[11px] text-muted-foreground">All time</span>
          </div>
          <div className="space-y-3">
            {topTemplatesWorldwide.map((tmpl, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{tmpl.name}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {tmpl.count} ({tmpl.share})
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: tmpl.share }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Real-time Export Stream */}
        <div className="rounded-xl border border-border/70 p-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Live Global Render Feed
            </h3>
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Real-time
            </span>
          </div>
          <div className="divide-y divide-border/30">
            {recentGlobalActivities.map((act, i) => (
              <div key={i} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-7 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <VideoCamera className="size-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-foreground">{act.template}</p>
                    <p className="text-[11px] text-muted-foreground">{act.location}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                    {act.format}
                  </span>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{act.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

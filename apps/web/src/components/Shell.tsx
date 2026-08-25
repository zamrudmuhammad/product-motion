import { Link } from '@tanstack/react-router'
import { DownloadSimple, FilmStrip, Globe } from '@phosphor-icons/react'

import { Button } from '@product-show/ui/components/button'

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-14 items-center justify-between border-b px-4 lg:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2">
            <FilmStrip className="size-5 text-primary" weight="fill" />
            <span className="text-base font-semibold tracking-tight">Product Show</span>
          </Link>

          <div className="hidden items-center gap-2 text-sm text-muted-foreground md:flex">
            <Globe className="size-4" />
            <span>Interface</span>
          </div>
        </div>

        <nav className="hidden items-center gap-1 text-sm font-medium md:flex">
          <HeaderLink to="/">Home</HeaderLink>
          <HeaderLink to="/studio">Studio</HeaderLink>
          <HeaderLink to="/blog">Blog</HeaderLink>
          <HeaderLink to="/account">Account</HeaderLink>
        </nav>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border bg-muted/50 px-2 py-1">
            <div className="size-6 rounded-full bg-gradient-to-br from-rose-300 via-orange-200 to-white" />
            <span className="text-sm font-medium">Ana</span>
          </div>

          <Button size="sm" variant="outline">
            <DownloadSimple className="size-4" data-icon="inline-start" />
            Export
          </Button>
        </div>
      </header>

      <main className="flex-1">{children}</main>
    </div>
  )
}

function HeaderLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      activeProps={{ className: 'text-foreground bg-muted' }}
    >
      {children}
    </Link>
  )
}

import { Link, useLocation } from '@tanstack/react-router'
import { DownloadSimple, FilmStrip, SignOut, UserCircle } from '@phosphor-icons/react'

import { Button } from '@product-show/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@product-show/ui/components/dropdown-menu'

export function Shell({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const isStudio = location.pathname.startsWith('/studio')

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-14 items-center justify-between border-b px-4 lg:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2">
            <FilmStrip className="size-5 text-primary" weight="fill" />
            <span className="text-base font-semibold tracking-tight">Product Show</span>
          </Link>

          {isStudio && (
            <nav className="hidden items-center gap-1 text-sm font-medium md:flex">
              <HeaderLink to="/">Home</HeaderLink>
              <HeaderLink to="/studio">Studio</HeaderLink>
              <HeaderLink to="/blog">Blog</HeaderLink>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-3">
          {isStudio && (
            <Button size="sm" variant="outline">
              <DownloadSimple className="size-4" data-icon="inline-start" />
              Export
            </Button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2 rounded-full border bg-muted/50 px-2 py-1 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <div className="size-6 rounded-full bg-gradient-to-br from-rose-300 via-orange-200 to-white" />
                <span className="text-sm font-medium">User</span>
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="flex items-center gap-3 py-2">
                <div className="size-9 rounded-full bg-gradient-to-br from-rose-300 via-orange-200 to-white" />
                <div className="flex flex-col">
                  <span className="text-sm font-medium">User</span>
                  <span className="text-xs text-muted-foreground">user@productshow.app</span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/account" className="flex items-center gap-2">
                  <UserCircle className="size-4" />
                  Account
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="flex items-center gap-2 text-destructive focus:text-destructive">
                <SignOut className="size-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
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

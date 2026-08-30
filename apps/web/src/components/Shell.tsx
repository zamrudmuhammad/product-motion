import { Link, useLocation } from '@tanstack/react-router'
import { DownloadSimple, Folder, Pencil, SignOut, UserCircle } from '@phosphor-icons/react'

import { Button } from '@product-show/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@product-show/ui/components/dropdown-menu'
import { BrandLogo } from './BrandLogo'

export function Shell({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const isStudio = location.pathname.startsWith('/studio')

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="relative flex h-14 items-center justify-between bg-[#eeeeee] px-4 lg:px-6">
        <div className="flex items-center gap-1.5">
          <Link to="/" className="flex items-center gap-2" aria-label="Home">
            <BrandLogo className="h-6 w-auto text-foreground" />
          </Link>
          {isStudio && <div id="studio-header-nav" className="flex items-center" />}
        </div>

        {isStudio && (
          <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-2">
            <div id="studio-header-undo" className="flex items-center gap-0.5" />
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold text-foreground">Untitled project</span>
              <button
                type="button"
                aria-label="Rename project"
                className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <Pencil className="size-3" />
              </button>
            </div>

            <span className="text-xs text-muted-foreground/50">/</span>

            {/* Folder link (grey badge) */}
            <Link
              to="/studio"
              className="inline-flex items-center gap-1.5 rounded-full bg-black/5 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-black/10 hover:text-foreground"
              title="Folder project"
            >
              <Folder className="size-3.5" />
              <span>Summer Campaign</span>
            </Link>
          </div>
        )}

        <div className="flex items-center gap-3">
          {isStudio && (
            <>
              <div id="studio-header-aspect-ratio" className="flex items-center" />
              <Button size="sm">
                <DownloadSimple className="size-4" data-icon="inline-start" />
                Export
              </Button>
            </>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Account menu"
                className="relative rounded-full outline-none transition-transform hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <div className="size-8 rounded-full bg-gradient-to-br from-rose-300 via-orange-200 to-white" />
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

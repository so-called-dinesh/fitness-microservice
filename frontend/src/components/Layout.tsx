import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Activity,
  Home,
  LogOut,
  Plus,
  Search,
  Sparkles,
  UserRound,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useAuth } from '@/auth/auth-context'
import { useEnsureUser } from '@/hooks/useEnsureUser'
import { Button } from '@/components/ui/button'
import { Logo, PulseMark } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { CommandPalette } from '@/components/CommandPalette'
import { cn } from '@/lib/utils'

interface NavItem {
  to: string
  label: string
  short: string
  icon: LucideIcon
  end?: boolean
}

const navItems: NavItem[] = [
  { to: '/', label: 'Dashboard', short: 'Home', icon: Home, end: true },
  { to: '/activities', label: 'Activities', short: 'Training', icon: Activity },
  { to: '/recommendations', label: 'Recommendations', short: 'Insights', icon: Sparkles },
  { to: '/profile', label: 'Profile', short: 'You', icon: UserRound },
]

function navLinkClass({ isActive }: { isActive: boolean }) {
  return cn(
    'relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-sidebar-accent text-foreground before:absolute before:top-1/2 before:left-0 before:h-4 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-primary'
      : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground',
  )
}

export function Layout() {
  const { username, logout } = useAuth()
  const navigate = useNavigate()
  const [paletteOpen, setPaletteOpen] = useState(false)
  useEnsureUser()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((current) => !current)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const initials = (username || 'PG').trim().slice(0, 2).toUpperCase()

  return (
    <>
      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar/95 p-4 backdrop-blur md:flex">
          <Link to="/" className="px-1.5 py-1" aria-label="PulseGrid home">
            <Logo />
          </Link>

          <div className="mt-6 mb-2 flex items-center justify-between px-1.5">
            <span className="eyebrow">Workspace</span>
            <span className="font-mono text-[10px] tracking-widest text-muted-foreground">PG-01</span>
          </div>

          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                <item.icon className="size-4" />
                <span className="flex-1">{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="mt-4">
            <button
              type="button"
              onClick={() => navigate('/activities?log=1')}
              className="flex w-full items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/15"
            >
              <Plus className="size-4" />
              Log activity
            </button>
          </div>

          <div className="mt-auto space-y-3">
            <div className="rounded-lg border border-sidebar-border bg-sidebar-accent/40 p-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary font-mono text-[11px] font-bold text-primary-foreground">
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{username}</p>
                  <p className="text-[11px] text-muted-foreground">Athlete</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <ThemeToggle />
                <Button
                  variant="ghost"
                  size="sm"
                  className="flex-1 justify-start text-muted-foreground"
                  onClick={logout}
                >
                  <LogOut className="size-3.5" />
                  Sign out
                </Button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex w-full items-center gap-2 rounded-lg border border-sidebar-border px-2.5 py-2 text-xs text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
            >
              <Search className="size-3.5" />
              <span className="flex-1 text-left">Quick actions</span>
              <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">⌘K</kbd>
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background/85 px-4 py-2.5 backdrop-blur md:hidden">
            <Link to="/" className="flex items-center gap-2" aria-label="PulseGrid home">
              <PulseMark className="size-8" />
              <span className="text-sm font-extrabold tracking-[-0.02em]">
                PULSE<span className="text-primary">GRID</span>
              </span>
            </Link>
            <div className="ml-auto flex items-center gap-1.5">
              <Button
                variant="outline"
                size="icon"
                aria-label="Open command palette"
                onClick={() => setPaletteOpen(true)}
              >
                <Search />
              </Button>
              <ThemeToggle />
            </div>
          </header>

          <header className="hidden items-center justify-between gap-4 border-b border-border px-8 py-3 md:flex">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
                <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
              </span>
              <span className="font-mono tracking-[0.18em] uppercase">Signal live</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="group flex h-8 w-60 items-center gap-2 rounded-lg border border-border bg-card/60 px-2.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                <Search className="size-3.5" />
                <span className="flex-1 text-left">Search or jump to…</span>
                <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">⌘K</kbd>
              </button>
              <Button size="sm" onClick={() => navigate('/activities?log=1')}>
                <Plus className="size-4" />
                Log activity
              </Button>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-8">
            <Outlet />
          </main>

          <footer className="hidden items-center justify-between border-t border-border px-8 py-3 text-[11px] text-muted-foreground md:flex">
            <span>PulseGrid · performance intelligence for everyday athletes</span>
            <span className="font-mono tracking-[0.22em] uppercase">Read the signal</span>
          </footer>
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-md items-stretch justify-between">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-1 flex-col items-center gap-1 rounded-md px-1 py-1.5 text-[10px] font-medium transition-colors',
                  isActive ? 'text-primary' : 'text-muted-foreground',
                )
              }
            >
              <item.icon className="size-5" />
              {item.short}
            </NavLink>
          ))}
        </div>
      </nav>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </>
  )
}

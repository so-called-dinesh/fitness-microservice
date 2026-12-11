import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  Command,
  Home,
  Moon,
  Plus,
  Sparkles,
  Sun,
  UserRound,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { usePreferences } from '@/preferences/preferences-context'
import { cn } from '@/lib/utils'

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface PaletteCommand {
  id: string
  label: string
  hint: string
  icon: LucideIcon
  run: () => void
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate()
  const { theme, toggleTheme } = usePreferences()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const commands = useMemo<PaletteCommand[]>(() => {
    const all: PaletteCommand[] = [
      {
        id: 'dashboard',
        label: 'Go to Dashboard',
        hint: 'Overview',
        icon: Home,
        run: () => navigate('/'),
      },
      {
        id: 'activities',
        label: 'Go to Activities',
        hint: 'Training log',
        icon: Activity,
        run: () => navigate('/activities'),
      },
      {
        id: 'recommendations',
        label: 'Go to Recommendations',
        hint: 'AI feedback',
        icon: Sparkles,
        run: () => navigate('/recommendations'),
      },
      {
        id: 'profile',
        label: 'Go to Profile',
        hint: 'Account & settings',
        icon: UserRound,
        run: () => navigate('/profile'),
      },
      {
        id: 'log',
        label: 'Log a new activity',
        hint: 'New workout',
        icon: Plus,
        run: () => navigate('/activities?log=1'),
      },
      {
        id: 'theme',
        label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`,
        hint: 'Appearance',
        icon: theme === 'dark' ? Sun : Moon,
        run: toggleTheme,
      },
    ]

    const needle = query.trim().toLowerCase()
    if (!needle) return all
    return all.filter((command) =>
      `${command.label} ${command.hint}`.toLowerCase().includes(needle),
    )
  }, [navigate, query, theme, toggleTheme])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  const close = () => {
    setQuery('')
    setActive(0)
    onOpenChange(false)
  }

  const run = (command: PaletteCommand | undefined) => {
    if (!command) return
    close()
    command.run()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setQuery('')
          setActive(0)
        }
        onOpenChange(next)
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="gap-0 overflow-hidden p-0 sm:max-w-lg"
        aria-label="Command palette"
      >
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <div className="flex items-center gap-2.5 border-b px-3">
          <Command className="size-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActive((current) => Math.min(current + 1, Math.max(commands.length - 1, 0)))
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActive((current) => Math.max(current - 1, 0))
              } else if (event.key === 'Enter') {
                event.preventDefault()
                run(commands[active])
              }
            }}
            placeholder="Search actions…"
            aria-label="Search commands"
            className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="hidden rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
            ESC
          </kbd>
        </div>
        <div className="max-h-80 overflow-y-auto p-1.5">
          {commands.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              No matching actions. Try “activity” or “theme”.
            </p>
          ) : (
            commands.map((command, index) => (
              <button
                key={command.id}
                type="button"
                onMouseEnter={() => setActive(index)}
                onClick={() => run(command)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-sm transition-colors',
                  index === active
                    ? 'bg-accent text-accent-foreground'
                    : 'text-foreground hover:bg-muted',
                )}
              >
                <command.icon className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1 truncate">{command.label}</span>
                <span className="text-xs text-muted-foreground">{command.hint}</span>
              </button>
            ))
          )}
        </div>
        <div className="flex items-center justify-between border-t px-3 py-2 text-[11px] text-muted-foreground">
          <span>↑↓ navigate · ↵ select</span>
          <span className="font-mono tracking-[0.18em] uppercase">PulseGrid</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}

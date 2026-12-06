import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePreferences } from '@/preferences/preferences-context'
import { cn } from '@/lib/utils'

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = usePreferences()
  const isDark = theme === 'dark'
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme'

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className={cn('text-muted-foreground hover:text-foreground', className)}
      onClick={toggleTheme}
      aria-label={label}
      title={label}
    >
      {isDark ? <Sun /> : <Moon />}
    </Button>
  )
}

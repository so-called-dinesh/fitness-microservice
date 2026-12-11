import { createContext, useContext } from 'react'
import type { Preferences, Theme } from '@/lib/preferences'

export interface PreferencesContextValue extends Preferences {
  update: (patch: Partial<Preferences>) => void
  toggleTheme: () => void
  setTheme: (theme: Theme) => void
  setWeeklyGoalMinutes: (minutes: number) => void
}

export const PreferencesContext = createContext<PreferencesContextValue | null>(null)

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext)
  if (!context) {
    throw new Error('usePreferences must be used within a PreferencesProvider')
  }
  return context
}

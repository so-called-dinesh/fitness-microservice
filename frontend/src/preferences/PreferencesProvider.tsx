import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  applyTheme,
  clampWeeklyGoal,
  loadPreferences,
  savePreferences,
} from '@/lib/preferences'
import type { Preferences, Theme } from '@/lib/preferences'
import { PreferencesContext } from '@/preferences/preferences-context'
import type { PreferencesContextValue } from '@/preferences/preferences-context'

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(loadPreferences)

  useEffect(() => {
    applyTheme(preferences.theme)
    savePreferences(preferences)
  }, [preferences])

  const update = useCallback((patch: Partial<Preferences>) => {
    setPreferences((current) => ({ ...current, ...patch }))
  }, [])

  const setTheme = useCallback((theme: Theme) => {
    setPreferences((current) => ({ ...current, theme }))
  }, [])

  const toggleTheme = useCallback(() => {
    setPreferences((current) => ({
      ...current,
      theme: current.theme === 'dark' ? 'light' : 'dark',
    }))
  }, [])

  const setWeeklyGoalMinutes = useCallback((minutes: number) => {
    setPreferences((current) => ({
      ...current,
      weeklyGoalMinutes: clampWeeklyGoal(minutes),
    }))
  }, [])

  const value = useMemo<PreferencesContextValue>(
    () => ({
      ...preferences,
      update,
      toggleTheme,
      setTheme,
      setWeeklyGoalMinutes,
    }),
    [preferences, update, toggleTheme, setTheme, setWeeklyGoalMinutes],
  )

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}

export type Theme = 'dark' | 'light'

export interface Preferences {
  theme: Theme
  weeklyGoalMinutes: number
}

export const MIN_WEEKLY_GOAL = 30
export const MAX_WEEKLY_GOAL = 2000

const THEME_KEY = 'pulsegrid.theme'
const GOAL_KEY = 'pulsegrid.weeklyGoalMinutes'

export const DEFAULT_PREFERENCES: Preferences = {
  theme: 'dark',
  weeklyGoalMinutes: 150,
}

function isTheme(value: string | null): value is Theme {
  return value === 'dark' || value === 'light'
}

export function loadPreferences(): Preferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES

  let theme = DEFAULT_PREFERENCES.theme
  let weeklyGoalMinutes = DEFAULT_PREFERENCES.weeklyGoalMinutes

  try {
    const storedTheme = window.localStorage.getItem(THEME_KEY)
    if (isTheme(storedTheme)) theme = storedTheme

    const storedGoal = Number(window.localStorage.getItem(GOAL_KEY))
    if (Number.isFinite(storedGoal) && storedGoal >= MIN_WEEKLY_GOAL && storedGoal <= MAX_WEEKLY_GOAL) {
      weeklyGoalMinutes = Math.round(storedGoal)
    }
  } catch {
    return DEFAULT_PREFERENCES
  }

  return { theme, weeklyGoalMinutes }
}

export function savePreferences(preferences: Preferences) {
  try {
    window.localStorage.setItem(THEME_KEY, preferences.theme)
    window.localStorage.setItem(GOAL_KEY, String(preferences.weeklyGoalMinutes))
  } catch {
    // Storage can be unavailable in private modes; preferences stay in memory.
  }
}

export function clampWeeklyGoal(minutes: number): number {
  if (!Number.isFinite(minutes)) return DEFAULT_PREFERENCES.weeklyGoalMinutes
  return Math.min(MAX_WEEKLY_GOAL, Math.max(MIN_WEEKLY_GOAL, Math.round(minutes)))
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme

  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#0f1115' : '#f7f5ef')
  }
}

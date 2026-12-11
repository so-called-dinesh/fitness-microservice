const STORAGE_PREFIX = 'pulsegrid.geminiApiKey'
const LEGACY_PREFIX = 'fitflow.geminiApiKey'

function scopedKey(sub?: string): string {
  return sub ? `${STORAGE_PREFIX}.${sub}` : STORAGE_PREFIX
}

function legacyScopedKey(sub?: string): string {
  return sub ? `${LEGACY_PREFIX}.${sub}` : LEGACY_PREFIX
}

export function getGeminiKey(sub?: string): string {
  if (typeof localStorage === 'undefined') return ''
  const scoped = sub ? localStorage.getItem(scopedKey(sub)) : null
  const legacyScoped = sub ? localStorage.getItem(legacyScopedKey(sub)) : null
  const value =
    scoped ??
    legacyScoped ??
    localStorage.getItem(STORAGE_PREFIX) ??
    localStorage.getItem(LEGACY_PREFIX) ??
    ''
  return value.trim()
}

export function setGeminiKey(key: string, sub?: string): void {
  if (typeof localStorage === 'undefined') return
  const trimmed = key.trim()
  if (!trimmed) {
    clearGeminiKey(sub)
    return
  }
  localStorage.setItem(scopedKey(sub), trimmed)
}

export function clearGeminiKey(sub?: string): void {
  if (typeof localStorage === 'undefined') return
  if (sub) {
    localStorage.removeItem(scopedKey(sub))
    localStorage.removeItem(legacyScopedKey(sub))
  }
  localStorage.removeItem(STORAGE_PREFIX)
  localStorage.removeItem(LEGACY_PREFIX)
}

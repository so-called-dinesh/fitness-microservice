import { beforeEach, describe, expect, it } from 'vitest'
import { clearGeminiKey, getGeminiKey, setGeminiKey } from '@/lib/gemini-key'

describe('gemini key storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('stores keys per user', () => {
    setGeminiKey('key-a', 'u1')

    expect(getGeminiKey('u1')).toBe('key-a')
    expect(getGeminiKey('u2')).toBe('')
  })

  it('trims keys before storing', () => {
    setGeminiKey('  spaced-key  ', 'u1')

    expect(getGeminiKey('u1')).toBe('spaced-key')
  })

  it('falls back to the unscoped key', () => {
    localStorage.setItem('pulsegrid.geminiApiKey', 'fallback-key')

    expect(getGeminiKey('u1')).toBe('fallback-key')
  })

  it('reads keys written under the legacy FitFlow prefix', () => {
    localStorage.setItem('fitflow.geminiApiKey.u1', 'legacy-key')

    expect(getGeminiKey('u1')).toBe('legacy-key')
  })

  it('clears both the scoped key and the fallback', () => {
    setGeminiKey('key-a', 'u1')
    localStorage.setItem('pulsegrid.geminiApiKey', 'fallback-key')
    localStorage.setItem('fitflow.geminiApiKey', 'legacy-fallback')

    clearGeminiKey('u1')

    expect(getGeminiKey('u1')).toBe('')
  })

  it('clears the key when saving a blank value', () => {
    setGeminiKey('key-a', 'u1')

    setGeminiKey('   ', 'u1')

    expect(getGeminiKey('u1')).toBe('')
  })
})

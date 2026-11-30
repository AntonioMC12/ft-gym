// @vitest-environment happy-dom
// Spanish is independent of server config and phone language; Settings still wins.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/api.js', () => ({ api: vi.fn() }))
vi.mock('./useUI.js', () => ({ useUI: { getState: () => ({ toast: vi.fn() }) } }))

import { api } from '../lib/api.js'
import { effectiveLang } from '../lib/default-lang.js'
import { useStore, freshState, DEF } from './useStore.js'

const clone = v => JSON.parse(JSON.stringify(v))
const nav = langs => Object.defineProperty(navigator, 'languages', { value: langs, configurable: true })
const shown = () => { const { S, config } = useStore.getState(); return effectiveLang(S, config) }
const puts = () => api.mock.calls.filter(([, o]) => o?.method === 'PUT')

beforeEach(() => { localStorage.clear(); api.mockReset(); nav(['en-US']); useStore.setState({ config: null }) })
afterEach(() => { localStorage.clear(); useStore.setState({ S: clone(DEF), user: null, ready: false, config: null }) })

describe('instance default language', () => {
  it('a fresh copy is marked as not having picked a language; DEF is not', () => {
    expect(freshState().langAuto).toBe(true)
    expect(DEF.langAuto).toBeUndefined()
  })

  it('a fresh copy stays Spanish when config loads without changing synced state', async () => {
    useStore.setState({ S: freshState() })
    expect(shown()).toBe('es')   // Spanish before config loads
    const before = clone(useStore.getState().S)

    api.mockResolvedValueOnce({ invite_only: false, allow_guest: true, default_lang: 'pt-BR' })
    await useStore.getState().refreshConfig()
    expect(shown()).toBe('es')
    expect(useStore.getState().S).toEqual(before)
  })

  it('cached server defaults cannot change Spanish on the next boot', async () => {
    nav(['de-DE'])
    api.mockResolvedValueOnce({ invite_only: false, default_lang: 'pt-BR' })
    await useStore.getState().refreshConfig()
    useStore.setState({ S: freshState(), config: null })
    expect(shown()).toBe('es')   // cached Portuguese is ignored
    // Missing server defaults also keep Spanish.
    api.mockResolvedValueOnce({ invite_only: false })
    await useStore.getState().refreshConfig()
    useStore.setState({ config: null })
    expect(shown()).toBe('es')
  })

  it('a fresh copy ignores the browser language', () => {
    nav(['de-DE', 'en'])
    useStore.setState({ S: freshState(), config: { invite_only: false, allow_guest: true } })
    expect(shown()).toBe('es')
  })

  it('an existing copy with lang "en" and no mark is left in English', () => {
    nav(['de-DE'])
    useStore.setState({ S: { ...clone(DEF), lang: 'en' }, config: { default_lang: 'pt-BR' } })
    expect(shown()).toBe('en')
  })

  it('a language picked in Settings wins over DEFAULT_LANG from then on', () => {
    useStore.setState({ S: freshState(), config: { default_lang: 'pt-BR' } })
    expect(shown()).toBe('es')
    // What the Settings picker does.
    useStore.getState().update(s => { s.lang = 'en'; s.langAuto = false })
    expect(shown()).toBe('en')
  })

  it('two devices with browsers in different languages do not push the profile back and forth', async () => {
    // Device B's browser is English; the server copy was last written from device A (German).
    nav(['en-US'])
    const server = { ...clone(DEF), _ts: 100, lang: 'de', langAuto: true, workouts: [{ id: 'w1', d: '2026-09-01', start: 1, entries: [] }] }
    useStore.setState({ S: clone(server), user: { id: 'u1' }, ready: true, config: { invite_only: false } })
    localStorage.setItem('gym_sync', JSON.stringify({ rev: 5, ts: 100 }))
    expect(shown()).toBe('es')
    expect(useStore.getState().S.lang).toBe('de')

    // The next poll: the server has not moved, and this device owes it nothing.
    api.mockResolvedValue({ state: { ...server, _rev: 5 }, rev: 5 })
    await useStore.getState().pullState()
    await useStore.getState().pullState()
    expect(puts()).toHaveLength(0)
    expect(useStore.getState().S.lang).toBe('de')
    expect(shown()).toBe('es')
  })
})

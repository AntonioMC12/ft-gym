// Spanish is the default; Settings choices remain synced and take priority.
import { LANGS } from './i18n-core.js'

const KEYS = Object.keys(LANGS)

/** A language tag ('pt-BR', 'pt_br', 'de-AT', 'en-US') as one of LANGS' keys, or null. */
export function matchLocale(tag) {
  if (typeof tag !== 'string') return null
  const want = tag.trim().replace(/_/g, '-').toLowerCase()
  if (!want) return null
  const exact = KEYS.find(k => k.toLowerCase() === want)
  if (exact) return exact
  const base = want.split('-')[0]
  // Traditional Chinese arrives as zh-Hant(-TW), zh-HK or zh-MO, never as the pack's own 'zh-TW';
  // the bare base would read it as Simplified.
  if (base === 'zh' && KEYS.includes('zh-TW') && /^zh-(hant|hk|mo)(-|$)/.test(want)) return 'zh-TW'
  return KEYS.includes(base) ? base : null
}

/** Profiles without an explicit choice always use Spanish. */
export function autoLang(S, config, navLangs = []) {
  return S?.langAuto === true ? 'es' : null
}

// Retained for compatibility with config refresh; language resolution ignores this cache.
const CACHE_KEY = 'gym_default_lang'
export function rememberDefaultLang(config) {
  try { localStorage.setItem(CACHE_KEY, typeof config?.default_lang === 'string' ? config.default_lang : '') } catch { /* ignore */ }
}
// Explicit Settings choices take priority on every device.
export function effectiveLang(S) {
  return S?.langAuto === true ? 'es' : (matchLocale(S?.lang) || 'es')
}

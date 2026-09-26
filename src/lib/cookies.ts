import { isLang, type Lang } from '@/i18n'

export const CONSENT_COOKIE = 'bh_consent'
export const LANG_COOKIE = 'bh_lang'

const YEAR_SECONDS = 60 * 60 * 24 * 365

function read(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined

  for (const part of document.cookie.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return undefined
}

function write(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${YEAR_SECONDS}; SameSite=Lax`
}

function remove(name: string) {
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`
}

export type Consent = 'accepted' | 'declined' | 'unset'

export function getConsent(): Consent {
  const value = read(CONSENT_COOKIE)
  if (value === '1') return 'accepted'
  if (value === '0') return 'declined'
  return 'unset'
}

const listeners = new Set<() => void>()

// document.cookie fires no events, so consent is exposed as a tiny external
// store: components read it through useSyncExternalStore, which gives a stable
// server snapshot for the prerender and re-renders them when the choice is made.
export const consentStore = {
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  getSnapshot: getConsent,
  /** The prerendered HTML must never contain a decision it cannot know. */
  getServerSnapshot: (): Consent => 'accepted',
}

// Declining is a decision, not an absence of one: it is recorded so the banner
// stops asking, and it clears any language cookie written earlier.

/** Records the reader's choice. Declining also drops the language cookie. */
export function setConsent(consent: 'accepted' | 'declined') {
  write(CONSENT_COOKIE, consent === 'accepted' ? '1' : '0')
  if (consent === 'declined') remove(LANG_COOKIE)
  else {
    const lang = getStoredLang()
    if (lang) write(LANG_COOKIE, lang)
  }
  for (const listener of listeners) listener()
}

// The language is the reader's setting now that addresses carry none. The
// cookie is what nginx reads to pick which prerendered file answers a bare
// address, so it is the real store, but only once consent is given. Without
// consent the choice still holds for the tab through sessionStorage, and the
// client reapplies it over whatever language nginx guessed.

const SESSION_LANG = 'bh-lang'

/** The language the reader chose: this tab's choice first, then the cookie. */
export function getStoredLang(): Lang | undefined {
  let session: string | undefined
  try {
    session = sessionStorage.getItem(SESSION_LANG) ?? undefined
  } catch {
    // Storage blocked: only the cookie is left.
  }
  if (isLang(session)) return session
  const value = read(LANG_COOKIE)
  return isLang(value) ? value : undefined
}

/** Remembers the chosen language for this tab, and in the cookie once consent is given. */
export function storeLang(lang: Lang) {
  try {
    sessionStorage.setItem(SESSION_LANG, lang)
  } catch {
    // Storage blocked: the choice lasts until the page is reloaded.
  }
  if (getConsent() === 'accepted') write(LANG_COOKIE, lang)
}

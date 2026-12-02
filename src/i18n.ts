import { createI18n } from 'vue-i18n'
import { useStorage } from '@vueuse/core'

import en from './locales/en.json'

const fallbackLocale = 'en'
const messages = import.meta.glob<typeof en>(['./locales/*.json', '!./locales/en.json'], {
  import: 'default'
})
const supportedLocales = [
  fallbackLocale,
  ...Object.keys(messages).map((path) => path.slice(10, -5))
]

const matchLocale = (tag: string) => {
  const lower = tag.toLowerCase()
  const exact = supportedLocales.find((code) => code.toLowerCase() === lower)
  if (exact) return exact
  const [language] = lower.split('-')
  if (language === 'zh') return /^zh-(hant|hk|mo|tw)(-|$)/.test(lower) ? 'zh-TW' : 'zh-CN'
  if (language === 'pt') return 'pt-BR'
  return supportedLocales.find((code) => code === language) ?? fallbackLocale
}

const savedLocale = useStorage('imago-locale', navigator.language || 'zh-CN', undefined, {
  writeDefaults: false
})
const initialMessages: Record<string, typeof en> = { en }
const i18n = createI18n({
  legacy: false,
  locale: fallbackLocale,
  fallbackLocale,
  messages: initialMessages
})

let latestRequest = 0

async function setAppLocale(tag: string) {
  const locale = matchLocale(tag)
  const request = ++latestRequest
  if (!i18n.global.availableLocales.includes(locale)) {
    const load = messages[`./locales/${locale}.json`]
    if (load) i18n.global.setLocaleMessage(locale, await load())
  }
  if (request !== latestRequest) return false
  i18n.global.locale.value = locale
  return true
}

export async function initializeLocale() {
  try {
    await setAppLocale(savedLocale.value)
  } catch (error) {
    console.warn('Failed to load the initial language', error)
  }
}

export async function selectLocale(code: string) {
  const applied = await setAppLocale(code)
  if (applied) savedLocale.value = i18n.global.locale.value
  return applied
}

export default i18n

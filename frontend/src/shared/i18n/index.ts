import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import enCommon from './locales/en/common.json'
import arCommon from './locales/ar/common.json'
import enMedia from './locales/en/media.json'
import arMedia from './locales/ar/media.json'

function applyDirection(lang: string) {
  const isRtl = lang === 'ar'
  document.documentElement.dir = isRtl ? 'rtl' : 'ltr'
  document.documentElement.lang = lang
}

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { common: enCommon, media: enMedia },
      ar: { common: arCommon, media: arMedia },
    },
    ns: ['common', 'media'],
    defaultNS: 'common',
    fallbackLng: 'en',
    supportedLngs: ['en', 'ar'],
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'i18nextLng',
    },
    interpolation: {
      escapeValue: false,
    },
  })

// Apply direction on init and on every language change
applyDirection(i18n.language)
i18n.on('languageChanged', applyDirection)

export default i18n

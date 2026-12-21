import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import Backend from 'i18next-http-backend'
import { initReactI18next } from 'react-i18next'

// Import direct des fichiers de traduction
import enMessages from '../src/translations/en/messages.json'
import frMessages from '../src/translations/fr/messages.json'

const supportedLngs = ['en', 'fr']

// Ressources de traduction
const resources = {
  en: {
    messages: enMessages,
  },
  fr: {
    messages: frMessages,
  },
}

i18n
  .use(initReactI18next)
  .use(LanguageDetector)
  .use(Backend)
  .init({
    lng: 'en',
    fallbackLng: 'en',
    ns: 'messages',
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
    supportedLngs,
    resources,
  })

export default i18n

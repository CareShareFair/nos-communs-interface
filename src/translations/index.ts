import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'

import frAdmin from './fr/admin.json'
import frGlobal from './fr/global.json'
import fr from './fr/messages.json'
import frNotifications from './fr/notifications.json'
import frToasts from './fr/toasts.json'

/**
 * Nos Communs (étude parcours, lot C1, 14 déc. 2026) : seul le français (langue par défaut et
 * de repli) est dans le code chargé par chaque page. L'anglais (environ 120 Ko compressés) est
 * téléchargé à part, seulement quand la langue choisie est l'anglais ; en attendant, les
 * textes s'affichent en français (langue de repli), puis passent en anglais.
 */
export const LANGUES = ['fr', 'en'] as const

export const resources = {
  fr: {
    translation: fr,
    admin: frAdmin,
    global: frGlobal,
    toasts: frToasts,
    notifications: frNotifications,
  },
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next) // passes i18n down to react-i18next
  .init({
    resources,
    // Nos Communs : l'anglais arrive après coup (chargerAnglais) ; re-afficher quand il arrive.
    partialBundledLanguages: true,
    react: { bindI18nStore: 'added' },
    fallbackLng: 'fr', // language to use, more information here: https://www.i18next.com/overview/configuration-options#languages-namespaces-resources
    load: 'languageOnly',
    supportedLngs: ['fr', 'en'],
    // you can use the i18n.changeLanguage function to change the language manually: https://www.i18next.com/overview/api#changelanguage
    detection: {
      order: [
        'localStorage',
        'cookie',
        'navigator',
        'htmlTag',
        'path',
        'subdomain',
      ],
      caches: ['localStorage', 'cookie'],
    },
    interpolation: {
      escapeValue: false, // react already safes from xss
    },
  })

let anglais: Promise<void> | null = null

/** Télécharge les textes anglais une fois (idempotent). */
export function chargerAnglais(): Promise<void> {
  anglais ??= Promise.all([
    import('./en/messages.json'),
    import('./en/admin.json'),
    import('./en/global.json'),
    import('./en/toasts.json'),
    import('./en/notifications.json'),
  ])
    .then(([translation, admin, global, toasts, notifications]) => {
      const espaces = { translation, admin, global, toasts, notifications }
      for (const [espace, module] of Object.entries(espaces)) {
        i18n.addResourceBundle('en', espace, module.default, true, true)
      }
    })
    .catch(() => {
      // Réseau coupé : on reste en français, on pourra réessayer.
      anglais = null
    })
  return anglais
}

const anglaisSiBesoin = (lng: string | undefined) => {
  if (lng?.startsWith('en')) void chargerAnglais()
}
anglaisSiBesoin(i18n.language)
i18n.on('languageChanged', anglaisSiBesoin)

export { default } from 'i18next'

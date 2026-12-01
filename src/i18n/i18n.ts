import type { i18n as I18n } from 'i18next'
import { createInstance } from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import es from './es.json'
import type { Language } from './language'
import { DEFAULT_LANGUAGE } from './language'

export function createI18n(language: Language): I18n {
  const instance = createInstance()
  // Los textos van dentro de la app, así que la inicialización es inmediata.
  void instance.use(initReactI18next).init({
    lng: language,
    fallbackLng: DEFAULT_LANGUAGE,
    resources: { es: { translation: es }, en: { translation: en } },
    initAsync: false,
    interpolation: { escapeValue: false }, // React ya escapa el texto.
  })
  return instance
}

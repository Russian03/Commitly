import type { i18n as I18n } from 'i18next'
import { createInstance } from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import es from './es.json'
import type { Language, LanguageChoice } from './language'
import { effectiveLanguage } from './language'

export function createI18n(language: Language): I18n {
  const instance = createInstance()
  // Los textos van dentro de la app, así que la inicialización es inmediata.
  void instance.use(initReactI18next).init({
    lng: language,
    fallbackLng: 'en',
    resources: { es: { translation: es }, en: { translation: en } },
    initAsync: false,
    interpolation: { escapeValue: false }, // React ya escapa el texto.
  })
  return instance
}

/** Aplica el idioma elegido; con «automático», sigue al móvil. Devuelve cómo dejar de hacerlo. */
export function followLanguage(i18n: I18n, choice: LanguageChoice): () => void {
  const apply = () => {
    const language = effectiveLanguage(choice, navigator.languages)
    document.documentElement.lang = language
    void i18n.changeLanguage(language)
  }

  apply()
  window.addEventListener('languagechange', apply)
  return () => {
    window.removeEventListener('languagechange', apply)
  }
}

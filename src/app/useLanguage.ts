import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { Language } from '../i18n/language'

/** Lleva el idioma elegido a los textos y al documento. */
export function useLanguage(language: Language): void {
  const { i18n } = useTranslation()

  useEffect(() => {
    document.documentElement.lang = language
    void i18n.changeLanguage(language)
  }, [i18n, language])
}

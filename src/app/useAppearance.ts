import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { Settings } from '../data/settings'
import { followLanguage } from '../i18n/i18n'

/** Lleva los ajustes a toda la app: el idioma y, para el CSS, si hay que reducir animaciones. */
export function useAppearance({ language, reduceMotion }: Settings): void {
  const { i18n } = useTranslation()

  useEffect(() => followLanguage(i18n, language), [i18n, language])

  useEffect(() => {
    const root = document.documentElement
    if (reduceMotion) root.dataset.motion = 'reduce'
    else delete root.dataset.motion
  }, [reduceMotion])
}

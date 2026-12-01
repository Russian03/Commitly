import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '../../i18n/language'
import { useSettings } from '../../state/context'
import styles from './LanguageSetting.module.css'

/** Cada idioma se escribe en el suyo, para reconocerlo aunque la app esté en otro. */
const NAMES = { es: 'Español', en: 'English' } as const

export function LanguageSetting() {
  const { t } = useTranslation()
  const chosen = useSettings((state) => state.settings.language)
  const update = useSettings((state) => state.update)
  const group = useId()

  return (
    <div className={styles.options} role="radiogroup" aria-label={t('settings.language.title')}>
      {LANGUAGES.map((language) => (
        <label key={language} className={styles.option}>
          <input
            type="radio"
            name={group}
            checked={language === chosen}
            onChange={() => {
              update({ language })
            }}
          />
          <span lang={language}>{NAMES[language]}</span>
        </label>
      ))}
    </div>
  )
}

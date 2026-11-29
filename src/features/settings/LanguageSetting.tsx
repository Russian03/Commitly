import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { LanguageChoice } from '../../i18n/language'
import { LANGUAGE_CHOICES } from '../../i18n/language'
import { useSettings } from '../../state/context'
import styles from './LanguageSetting.module.css'

/** Cada idioma se escribe en el suyo, para reconocerlo aunque la app esté en otro. */
const NAMES = { es: 'Español', en: 'English' } as const

export function LanguageSetting() {
  const { t } = useTranslation()
  const chosen = useSettings((state) => state.settings.language)
  const update = useSettings((state) => state.update)
  const group = useId()

  const name = (choice: LanguageChoice) =>
    choice === 'system' ? (
      <span>{t('settings.language.system')}</span>
    ) : (
      <span lang={choice}>{NAMES[choice]}</span>
    )

  return (
    <>
      <div className={styles.options} role="radiogroup" aria-label={t('settings.language.title')}>
        {LANGUAGE_CHOICES.map((choice) => (
          <label key={choice} className={styles.option}>
            <input
              type="radio"
              name={group}
              checked={choice === chosen}
              onChange={() => {
                update({ language: choice })
              }}
            />
            {name(choice)}
          </label>
        ))}
      </div>
      <p className={styles.hint}>{t('settings.language.hint')}</p>
    </>
  )
}

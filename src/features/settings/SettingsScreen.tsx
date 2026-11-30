import { useTranslation } from 'react-i18next'
import { useSettings } from '../../state/context'
import { Screen } from '../../ui/design/Screen'
import { ScreenTitle, Section } from '../../ui/design/Titles'
import { About } from './About'
import { EraseData } from './EraseData'
import { LanguageSetting } from './LanguageSetting'
import { MotionSetting } from './MotionSetting'
import styles from './SettingsScreen.module.css'

export function SettingsScreen() {
  const { t } = useTranslation()
  const saveFailed = useSettings((state) => state.saveFailed)

  return (
    <Screen>
      <ScreenTitle>{t('settings.title')}</ScreenTitle>
      {saveFailed ? (
        <p className={styles.error} role="alert">
          {t('settings.saveFailed')}
        </p>
      ) : null}
      <Section title={t('settings.language.title')}>
        <LanguageSetting />
      </Section>
      <Section title={t('settings.motion.title')}>
        <MotionSetting />
      </Section>
      <Section title={t('settings.data.title')}>
        <EraseData />
      </Section>
      <Section title={t('settings.about.title')}>
        <About />
      </Section>
    </Screen>
  )
}

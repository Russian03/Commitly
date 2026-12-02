import { useTranslation } from 'react-i18next'
import { useSettings } from '../../state/context'
import { usePermission } from '../../state/permission'
import { Screen } from '../../ui/design/Screen'
import { ScreenTitle, Section } from '../../ui/design/Titles'
import { About } from './About'
import { EraseData } from './EraseData'
import { LanguageSetting } from './LanguageSetting'
import { NotificationsSetting } from './NotificationsSetting'
import styles from './SettingsScreen.module.css'

export function SettingsScreen() {
  const { t } = useTranslation()
  const saveFailed = useSettings((state) => state.saveFailed)
  const permission = usePermission()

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
      {permission ? (
        <Section title={t('notifications.setting.title')}>
          <NotificationsSetting permission={permission} />
        </Section>
      ) : null}
      <Section title={t('settings.data.title')}>
        <EraseData />
      </Section>
      <Section title={t('settings.about.title')}>
        <About />
      </Section>
    </Screen>
  )
}

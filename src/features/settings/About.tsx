import { GithubLogoIcon } from '@phosphor-icons/react/GithubLogo'
import { ScrollIcon } from '@phosphor-icons/react/Scroll'
import { ShieldCheckIcon } from '@phosphor-icons/react/ShieldCheck'
import { useTranslation } from 'react-i18next'
import { useNavigator } from '../../app/navigator'
import { RowLink } from '../../ui/design/RowLink'
import styles from './SettingsScreen.module.css'

const SOURCE_URL = 'https://github.com/Russian03/Commitly'

export function About() {
  const { t } = useTranslation()
  const navigator = useNavigator()

  return (
    <div className={styles.group}>
      <RowLink
        icon={ShieldCheckIcon}
        title={t('privacy.title')}
        detail={t('settings.about.privacy')}
        onClick={() => {
          navigator.open({ kind: 'privacy' })
        }}
      />
      <RowLink
        icon={ScrollIcon}
        title={t('licenses.title')}
        detail={t('settings.about.licenses')}
        onClick={() => {
          navigator.open({ kind: 'licenses' })
        }}
      />
      <RowLink
        icon={GithubLogoIcon}
        title={t('settings.about.source')}
        detail={t('settings.about.sourceHint')}
        href={SOURCE_URL}
      />
      <p className={styles.version}>{t('settings.version', { version: __APP_VERSION__ })}</p>
    </div>
  )
}

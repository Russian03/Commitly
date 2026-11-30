import { useTranslation } from 'react-i18next'
import { PageScreen } from '../../app/PageScreen'
import styles from './PrivacyPage.module.css'

const TOPICS = ['storage', 'network', 'backup', 'erase', 'links'] as const

export function PrivacyPage() {
  const { t } = useTranslation()

  return (
    <PageScreen title={t('privacy.title')}>
      <div className={styles.topics}>
        {TOPICS.map((topic) => (
          <section key={topic}>
            <h2>{t(`privacy.${topic}.title`)}</h2>
            <p>{t(`privacy.${topic}.body`)}</p>
          </section>
        ))}
      </div>
    </PageScreen>
  )
}

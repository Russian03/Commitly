import { ScrollIcon } from '@phosphor-icons/react/Scroll'
import { useTranslation } from 'react-i18next'
import { LICENSES } from 'virtual:licenses'
import { PageScreen } from '../../app/PageScreen'
import { ExpandableStrip } from '../../ui/design/Strip'
import styles from './LicensesPage.module.css'
import { reflow } from './reflow'

export function LicensesPage() {
  const { t } = useTranslation()

  return (
    <PageScreen title={t('licenses.title')}>
      <p className={styles.intro}>{t('licenses.intro')}</p>
      {/* Lo exigen las condiciones de Kling AI: indicar que las ilustraciones son suyas. */}
      <p className={styles.intro}>{t('licenses.illustrations')}</p>
      <ul className={styles.list}>
        {LICENSES.map(({ name, version, license, text }) => (
          <li key={name}>
            <ExpandableStrip
              heading="h2"
              lead={<ScrollIcon weight="light" size={28} aria-hidden />}
              title={name}
              details={[version ? `${version} · ${license}` : license]}
            >
              {/* En su idioma original: es el texto legal. */}
              <p className={styles.text} lang="en">
                {reflow(text)}
              </p>
            </ExpandableStrip>
          </li>
        ))}
      </ul>
    </PageScreen>
  )
}

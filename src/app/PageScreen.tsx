import { ArrowLeftIcon } from '@phosphor-icons/react/ArrowLeft'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { IconButton } from '../ui/design/IconButton'
import { Screen } from '../ui/design/Screen'
import { ScreenTitle } from '../ui/design/Titles'
import { useNavigator } from './navigator'
import styles from './PageScreen.module.css'

interface Props {
  readonly title: string
  readonly children: ReactNode
}

/** Una página abierta sobre una sección, con la flecha para volver. */
export function PageScreen({ title, children }: Props) {
  const { t } = useTranslation()
  const navigator = useNavigator()

  return (
    <Screen>
      <div className={styles.heading}>
        <IconButton bare label={t('form.back')} icon={ArrowLeftIcon} onClick={navigator.back} />
        <ScreenTitle focusOnMount>{title}</ScreenTitle>
      </div>
      {children}
    </Screen>
  )
}

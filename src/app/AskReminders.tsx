import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Permission } from '../platform/notifications'
import { useApp, useSettings } from '../state/context'
import { usePermission } from '../state/permission'
import { Button } from '../ui/design/Button'
import { Sheet } from '../ui/design/Sheet'
import { useSheetClose } from '../ui/design/sheetClose'
import styles from './AskReminders.module.css'

/** Al añadir una meta, y solo una vez, pregunta si se quieren recordatorios. */
export function AskReminders() {
  const { t } = useTranslation()
  const permission = usePermission()
  const asked = useSettings((state) => state.settings.notifications !== null)
  const update = useSettings((state) => state.update)
  const next = useApp((state) => state.data.nextGoalNumber)
  const [initial] = useState(next)

  if (!permission || asked || next <= initial) return null

  return (
    <Sheet
      heading={t('notifications.ask.title')}
      onClose={() => {
        // Cerrarla sin elegir cuenta como que no.
        update({ notifications: false })
      }}
    >
      <Choice permission={permission} />
    </Sheet>
  )
}

function Choice({ permission }: { readonly permission: Permission }) {
  const { t } = useTranslation()
  const update = useSettings((state) => state.update)
  const close = useSheetClose()

  const accept = () => {
    permission.request().then(
      (granted) => {
        update({ notifications: granted })
      },
      () => {
        update({ notifications: false })
      },
    )
  }

  return (
    <div className={styles.choice}>
      <p>{t('notifications.ask.body')}</p>
      <Button onClick={accept}>{t('notifications.ask.yes')}</Button>
      <Button variant="quiet" onClick={close}>
        {t('notifications.ask.no')}
      </Button>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Permission } from '../../platform/notifications'
import { useSettings } from '../../state/context'
import styles from './NotificationsSetting.module.css'
import hints from './SettingsScreen.module.css'

export function NotificationsSetting({ permission }: { readonly permission: Permission }) {
  const { t } = useTranslation()
  const enabled = useSettings((state) => state.settings.notifications === true)
  const update = useSettings((state) => state.update)
  const [denied, setDenied] = useState(false)

  // El permiso se puede haber quitado desde los ajustes del móvil.
  useEffect(() => {
    if (!enabled) return
    permission.allowed().then(
      (allowed) => {
        setDenied(!allowed)
      },
      () => undefined,
    )
  }, [enabled, permission])

  const change = (wanted: boolean) => {
    setDenied(false)
    if (!wanted) {
      update({ notifications: false })
      return
    }
    permission.request().then(
      (granted) => {
        setDenied(!granted)
        update({ notifications: granted })
      },
      () => {
        setDenied(true)
      },
    )
  }

  return (
    <>
      <label className={styles.row}>
        <span>{t('notifications.setting.label')}</span>
        <input
          type="checkbox"
          role="switch"
          checked={enabled}
          onChange={(event) => {
            change(event.target.checked)
          }}
        />
      </label>
      <p className={hints.hint}>{t('notifications.setting.hint')}</p>
      {denied ? (
        <p className={hints.error} role="alert">
          {t('notifications.setting.denied')}
        </p>
      ) : null}
    </>
  )
}

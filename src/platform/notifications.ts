/** Mantiene programadas las notificaciones locales. */
import { LocalNotifications } from '@capacitor/local-notifications'
import type { TFunction } from 'i18next'
import { serialQueue } from '../data/serialQueue'
import type { Reminder } from '../domain/reminders'
import { reminders } from '../domain/reminders'
import { goalName } from '../features/tasks/goalText'
import { createI18n } from '../i18n/i18n'
import type { AppStore } from '../state/appStore'
import type { SettingsStore } from '../state/settingsStore'

export interface Notice {
  readonly id: number
  readonly title: string
  readonly body: string
  readonly at: Date
}

/** El permiso de Android para enseñar notificaciones. */
export interface Permission {
  readonly allowed: () => Promise<boolean>
  /** Lo pide si hace falta y dice si se ha concedido. */
  readonly request: () => Promise<boolean>
}

export interface Notifier extends Permission {
  /** Cambia todo lo programado por esta lista. */
  readonly replace: (notices: readonly Notice[]) => Promise<void>
}

export const systemNotifier: Notifier = {
  allowed: async () => (await LocalNotifications.checkPermissions()).display === 'granted',
  request: async () => (await LocalNotifications.requestPermissions()).display === 'granted',
  async replace(notices) {
    const { notifications } = await LocalNotifications.getPending()
    if (notifications.length > 0) await LocalNotifications.cancel({ notifications })
    if (notices.length === 0) return
    await LocalNotifications.schedule({
      notifications: notices.map(({ id, title, body, at }) => ({
        id,
        title,
        body,
        schedule: { at, allowWhileIdle: true },
        // Sin alarmas exactas: no merece pedir otro permiso por unos minutos.
        isExactNotification: false,
      })),
    })
  },
}

function noticeOf({ id, kind, at, count, goal, variant }: Reminder, t: TFunction): Notice {
  const name = goal ? goalName(goal.content, t) : ''
  const body =
    kind === 'nudge'
      ? t(variant === 0 ? 'notifications.nudge.first' : 'notifications.nudge.second', {
          goal: name,
        })
      : kind === 'streak'
        ? t('notifications.streak.body')
        : t(`notifications.${kind}.body`, { count })
  return { id, at, title: t(`notifications.${kind}.title`), body }
}

/** Vuelve a programar cada vez que cambian las metas, lo cumplido, el día o los ajustes. */
export function syncNotifications(
  app: AppStore,
  settings: SettingsStore,
  notifier: Pick<Notifier, 'replace'>,
  now: () => Date = () => new Date(),
): void {
  const i18n = createI18n(settings.getState().settings.language)
  const queue = serialQueue()
  let sent: string | null = null

  const push = () => {
    const { status, data, today } = app.getState()
    if (status !== 'ready') return
    const { notifications, language } = settings.getState().settings
    const t = i18n.getFixedT(language)
    const notices =
      notifications === true ? reminders(data, today, now()).map((item) => noticeOf(item, t)) : []
    const next = JSON.stringify(notices)
    if (next === sent) return
    sent = next
    // Los avisos son un extra: si fallan, la app sigue y se reintenta con el siguiente cambio.
    queue
      .run(() => notifier.replace(notices))
      .catch(() => {
        sent = null
      })
  }

  app.subscribe(push)
  settings.subscribe(push)
  push()
}

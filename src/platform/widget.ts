/** Mantiene al día el widget de la pantalla de inicio de Android. */
import { registerPlugin } from '@capacitor/core'
import { widgetSnapshot } from '../domain/widget'
import { createI18n } from '../i18n/i18n'
import type { AppStore } from '../state/appStore'
import type { SettingsStore } from '../state/settingsStore'

interface GoalsWidgetPlugin {
  update(options: { snapshot: string }): Promise<void>
}

const plugin = registerPlugin<GoalsWidgetPlugin>('GoalsWidget')

/** Envía un resumen cada vez que cambian los datos, el día o el idioma. */
export function syncWidget(
  app: AppStore,
  settings: SettingsStore,
  send: GoalsWidgetPlugin['update'] = (options) => plugin.update(options),
): void {
  const i18n = createI18n(settings.getState().settings.language)
  let sent = ''

  const push = () => {
    const { status, data, today } = app.getState()
    if (status !== 'ready') return
    const t = i18n.getFixedT(settings.getState().settings.language)
    const snapshot = JSON.stringify({
      ...widgetSnapshot(data, today),
      labels: { rest: t('today.state.rest'), empty: t('today.state.no-goals') },
    })
    if (snapshot === sent) return
    sent = snapshot
    // El widget es un extra: si falla, la app sigue y se reintenta con el siguiente cambio.
    send({ snapshot }).catch(() => {
      sent = ''
    })
  }

  app.subscribe(push)
  settings.subscribe(push)
  push()
}

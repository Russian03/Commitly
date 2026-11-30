import '@fontsource-variable/inter-tight/wght.css'
import '@fontsource-variable/inter-tight/wght-italic.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nextProvider } from 'react-i18next'
import { App } from './App'
import { preferencesStorage } from './data/preferencesStorage'
import { createRepository } from './data/repository'
import { createSettingsRepository } from './data/settings'
import { createI18n } from './i18n/i18n'
import { effectiveLanguage } from './i18n/language'
import { createAppStore } from './state/appStore'
import { AppStoreContext, SettingsStoreContext } from './state/context'
import { createSettingsStore } from './state/settingsStore'
import './ui/design/tokens.css'
import './ui/design/base.css'

const container = document.getElementById('root')
if (!container) throw new Error('Falta el elemento #root en index.html')

const settings = createSettingsStore(createSettingsRepository(preferencesStorage))
const store = createAppStore(createRepository(preferencesStorage))
void store.getState().load()

// Los ajustes se leen antes de pintar: así nunca se ve la app en otro idioma.
void settings
  .getState()
  .load()
  .then(() => {
    const { language } = settings.getState().settings
    const i18n = createI18n(effectiveLanguage(language, navigator.languages))

    createRoot(container).render(
      <StrictMode>
        <I18nextProvider i18n={i18n}>
          <SettingsStoreContext value={settings}>
            <AppStoreContext value={store}>
              <App />
            </AppStoreContext>
          </SettingsStoreContext>
        </I18nextProvider>
      </StrictMode>,
    )
  })

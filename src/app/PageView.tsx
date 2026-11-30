import { CatalogPage } from '../features/tasks/CatalogPage'
import { CreateGoalPage } from '../features/tasks/CreateGoalPage'
import { EditGoalPage } from '../features/tasks/EditGoalPage'
import { LicensesPage } from '../features/settings/LicensesPage'
import { PrivacyPage } from '../features/settings/PrivacyPage'
import type { Page } from './navigation'

/** La pantalla de cada página que se abre sobre una sección. */
export function PageView({ page }: { readonly page: Page }) {
  switch (page.kind) {
    case 'catalog':
      return <CatalogPage />
    case 'create':
      return <CreateGoalPage preset={page.preset} />
    case 'edit':
      return <EditGoalPage id={page.id} />
    case 'privacy':
      return <PrivacyPage />
    case 'licenses':
      return <LicensesPage />
  }
}

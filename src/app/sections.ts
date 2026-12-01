import type { ComponentType } from 'react'
import { EditScreen } from '../features/edit/EditScreen'
import { SettingsScreen } from '../features/settings/SettingsScreen'
import { TasksScreen } from '../features/tasks/TasksScreen'
import { TodayScreen } from '../features/today/TodayScreen'
import { YearScreen } from '../features/year/YearScreen'
import type { GlyphProps } from '../ui/design/icons'
import { AwardGlyph, EditGlyph, SettingsGlyph, TasksGlyph, YearGlyph } from '../ui/design/icons'
import type { SectionId } from './navigation'

interface Section {
  readonly id: SectionId
  readonly icon: ComponentType<GlyphProps>
  readonly Screen: ComponentType
}

/** En el orden de la barra inferior. */
export const SECTIONS: readonly Section[] = [
  { id: 'tasks', icon: TasksGlyph, Screen: TasksScreen },
  { id: 'edit', icon: EditGlyph, Screen: EditScreen },
  { id: 'today', icon: AwardGlyph, Screen: TodayScreen },
  { id: 'year', icon: YearGlyph, Screen: YearScreen },
  { id: 'settings', icon: SettingsGlyph, Screen: SettingsScreen },
]

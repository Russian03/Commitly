/** Registro de ilustraciones: se generan con `scripts/illustrations.ts`. */
import art from '../../../design/illustrations/art.webp'
import bike from '../../../design/illustrations/bike.webp'
import chores from '../../../design/illustrations/chores.webp'
import cooking from '../../../design/illustrations/cooking.webp'
import custom from '../../../design/illustrations/custom.webp'
import diet from '../../../design/illustrations/diet.webp'
import exercise from '../../../design/illustrations/exercise.webp'
import fruit from '../../../design/illustrations/fruit.webp'
import inbox from '../../../design/illustrations/inbox.webp'
import journal from '../../../design/illustrations/journal.webp'
import meditate from '../../../design/illustrations/meditate.webp'
import music from '../../../design/illustrations/music.webp'
import noSmoking from '../../../design/illustrations/noSmoking.webp'
import pet from '../../../design/illustrations/pet.webp'
import plants from '../../../design/illustrations/plants.webp'
import read from '../../../design/illustrations/read.webp'
import run from '../../../design/illustrations/run.webp'
import savings from '../../../design/illustrations/savings.webp'
import skincare from '../../../design/illustrations/skincare.webp'
import sleep from '../../../design/illustrations/sleep.webp'
import social from '../../../design/illustrations/social.webp'
import study from '../../../design/illustrations/study.webp'
import wakeUp from '../../../design/illustrations/wakeUp.webp'
import water from '../../../design/illustrations/water.webp'
import type { GoalContent, IllustrationId } from '../../domain/goal'

const ILLUSTRATIONS: Readonly<Record<IllustrationId, string>> = {
  read,
  study,
  exercise,
  run,
  bike,
  water,
  fruit,
  diet,
  meditate,
  journal,
  sleep,
  wakeUp,
  noSmoking,
  skincare,
  chores,
  inbox,
  social,
  custom,
  music,
  pet,
  plants,
  art,
  cooking,
  savings,
}

export const CUSTOM_ILLUSTRATION = custom

export const illustration = (id: IllustrationId): string => ILLUSTRATIONS[id]

export function illustrationFor(content: GoalContent): string {
  return illustration(content.kind === 'preset' ? content.preset : (content.image ?? 'custom'))
}

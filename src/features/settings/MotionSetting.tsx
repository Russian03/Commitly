import { useTranslation } from 'react-i18next'
import { useSettings } from '../../state/context'
import { systemPrefersReducedMotion } from '../../ui/motion'
import { Switch } from '../../ui/design/Switch'

export function MotionSetting() {
  const { t } = useTranslation()
  const reduced = useSettings((state) => state.settings.reduceMotion)
  const update = useSettings((state) => state.update)

  return (
    <Switch
      label={t('settings.motion.label')}
      description={t(
        systemPrefersReducedMotion() ? 'settings.motion.system' : 'settings.motion.hint',
      )}
      checked={reduced}
      onChange={(reduceMotion) => {
        update({ reduceMotion })
      }}
    />
  )
}

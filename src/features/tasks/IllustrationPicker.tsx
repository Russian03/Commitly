import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { IllustrationId, PresetId } from '../../domain/goal'
import { ILLUSTRATION_IDS, PRESET_IDS } from '../../domain/goal'
import styles from './IllustrationPicker.module.css'
import { illustration } from './illustrations'

const isPreset = (id: IllustrationId): id is PresetId =>
  (PRESET_IDS as readonly IllustrationId[]).includes(id)

interface Props {
  readonly selected: IllustrationId
  readonly onChange: (selected: IllustrationId) => void
}

/** El dibujo de una meta propia, a elegir entre miniaturas. */
export function IllustrationPicker({ selected, onChange }: Props) {
  const { t } = useTranslation()
  const name = useId()

  return (
    <fieldset className={styles.picker}>
      <legend>{t('form.image')}</legend>
      <div className={styles.options}>
        {ILLUSTRATION_IDS.map((id) => (
          <label key={id} className={styles.option}>
            <input
              type="radio"
              name={name}
              checked={selected === id}
              aria-label={isPreset(id) ? t(`goals.presets.${id}`) : t(`goals.illustrations.${id}`)}
              onChange={() => {
                onChange(id)
              }}
            />
            <span>
              <img src={illustration(id)} alt="" draggable={false} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

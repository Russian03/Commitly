import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '../../state/context'
import { Button } from '../../ui/design/Button'
import { Confirm } from '../../ui/design/Confirm'
import styles from './SettingsScreen.module.css'

/** Borrar metas e historial, confirmándolo dos veces. */
export function EraseData() {
  const { t } = useTranslation()
  const eraseData = useApp((state) => state.eraseData)
  const [step, setStep] = useState<0 | 1 | 2>(0)
  const [result, setResult] = useState<'done' | 'failed' | null>(null)
  // Tras cerrar la confirmación, el foco vuelve al botón que la abrió.
  const [returning, setReturning] = useState(false)

  const close = () => {
    setStep(0)
    setReturning(true)
  }
  const erase = async () => {
    close()
    setResult((await eraseData()) ? 'done' : 'failed')
  }

  return (
    <div className={styles.group}>
      <p className={styles.hint}>{t('settings.data.hint')}</p>
      {step === 0 ? (
        <Button
          variant="soft"
          autoFocus={returning}
          onClick={() => {
            setResult(null)
            setStep(1)
          }}
        >
          {t('settings.data.erase')}
        </Button>
      ) : null}
      {step === 1 ? (
        <Confirm
          key="first"
          question={t('settings.data.first')}
          confirmLabel={t('settings.data.continue')}
          cancelLabel={t('form.cancel')}
          onConfirm={() => {
            setStep(2)
          }}
          onCancel={close}
        />
      ) : null}
      {step === 2 ? (
        <Confirm
          key="second"
          swapped
          question={t('settings.data.second')}
          confirmLabel={t('settings.data.confirm')}
          cancelLabel={t('form.cancel')}
          onConfirm={() => void erase()}
          onCancel={close}
        />
      ) : null}
      {/* Está siempre, para que el lector de pantalla anuncie lo que aparezca dentro. */}
      <p className={styles.result} role="status">
        {result === 'done' ? t('settings.data.done') : null}
      </p>
      {result === 'failed' ? (
        <p className={styles.error} role="alert">
          {t('settings.data.failed')}
        </p>
      ) : null}
    </div>
  )
}

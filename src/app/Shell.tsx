import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BottomNav } from '../ui/design/BottomNav'
import { SlidePage } from '../ui/design/SlidePage'
import { AskReminders } from './AskReminders'
import type { Navigation, Page, SectionId } from './navigation'
import { closePages, goBack, goTo, openPage, START } from './navigation'
import type { Navigator } from './navigator'
import { NavigatorContext } from './navigator'
import { PageView } from './PageView'
import { SaveBanner } from './SaveBanner'
import { SECTIONS } from './sections'
import styles from './Shell.module.css'
import { useBackNavigation } from './useBackNavigation'

/** La app ya cargada: la sección o la página abierta y la barra inferior. */
export function Shell() {
  const { t } = useTranslation()
  const [{ navigation, intro }, setState] = useState({ navigation: START, intro: true })

  const move = useCallback((next: (current: Navigation) => Navigation) => {
    setState((state) => ({ navigation: next(state.navigation), intro: false }))
  }, [])
  const navigate = useCallback(
    (next: Navigation) => {
      move(() => next)
    },
    [move],
  )
  useBackNavigation(navigation, navigate)

  const navigator = useMemo<Navigator>(
    () => ({
      intro,
      open: (page) => {
        move((current) => openPage(current, page))
      },
      back: () => {
        move((current) => goBack(current) ?? current)
      },
      close: () => {
        move(closePages)
      },
    }),
    [intro, move],
  )

  const page = navigation.pages[navigation.pages.length - 1]
  // La ficha de una meta se desliza por encima de la pantalla, que sigue debajo.
  const sheet = page?.kind === 'edit' ? page : null
  const replacing = sheet ? undefined : page

  // La que se ve deslizándose: la abierta o la que se está yendo.
  const [shown, setShown] = useState<Page | null>(sheet)
  const [entered, setEntered] = useState(false)
  if (sheet && sheet !== shown) {
    setShown(sheet)
    setEntered(false)
  }
  // Tapada del todo, la pantalla de debajo ni se ve ni se puede alcanzar.
  const under = sheet && entered ? ({ visibility: 'hidden' } as const) : undefined
  const items = SECTIONS.map(({ id, icon }) => ({ id, icon, label: t(`nav.${id}`) }))
  const select = (id: SectionId) => {
    navigate(goTo(id))
  }

  return (
    <NavigatorContext value={navigator}>
      <div className={styles.under} style={under}>
        {replacing ? (
          // La clave hace que cada página empiece arriba del todo y sin datos de la anterior.
          <main key={JSON.stringify(replacing)} className={styles.page}>
            <PageView page={replacing} />
          </main>
        ) : (
          SECTIONS.filter(({ id }) => id === navigation.section).map(({ id, Screen }) => (
            <main key={id} className={styles.main}>
              <Screen />
            </main>
          ))
        )}
      </div>
      <SaveBanner />
      <div className={styles.under} style={under}>
        {replacing ? null : (
          <BottomNav
            label={t('nav.label')}
            items={items}
            active={navigation.section}
            onSelect={select}
          />
        )}
      </div>
      {shown ? (
        <SlidePage
          key={JSON.stringify(shown)}
          leaving={!sheet}
          onEntered={() => {
            setEntered(true)
          }}
          onGone={() => {
            setShown(null)
          }}
        >
          <main className={styles.page}>
            <PageView page={shown} />
          </main>
        </SlidePage>
      ) : null}
      <AskReminders />
    </NavigatorContext>
  )
}

# Commitly

[🇬🇧 English](README.md) · 🇪🇸 Español

**Cada día que cumples tus metas, tu año se vuelve más verde.**

Commitly es una app de seguimiento diario. Elige tus metas, márcalas y mira cómo cada
día del año se pinta de un verde más intenso.

> **Estado:** en desarrollo. Todavía no hay versión descargable.

## Funciones

- **Tareas:** metas diarias en los días que elijas, de ejemplo o propias. Se marcan o se anota
  una cantidad (páginas, minutos, mililitros, km o millas).
- **Galardones:** la medalla del día, rachas, nivel y puntos.
- **Año:** todos los días del año de un vistazo, y qué hiciste cada uno.
- **Widget:** las últimas semanas y lo que falta hoy, en la pantalla de inicio.
- **Recordatorios:** notificaciones locales opcionales.
- **Ajustes:** idioma (español e inglés), recordatorios y tus datos.

Primero Android, distribuida como APK en las Releases de GitHub.

## Desarrollo

Requisitos: Node 24, pnpm (la versión de `package.json`), JDK 21 y Android SDK 36.

```bash
pnpm install       # dependencias y hooks de git
pnpm dev           # la app en el navegador
pnpm check         # formato, lint, tipos, tests y compilación
pnpm test:e2e      # pruebas de extremo a extremo (antes: pnpm exec playwright install chromium)
pnpm android:apk   # APK de depuración en android/app/build/outputs/apk/debug/
```

La app no tiene acceso a Internet; sus únicos permisos de Android son para los recordatorios locales. Ver
[Privacidad](docs/PRIVACIDAD.md).

## Créditos

- **Inspiración del diseño:** la interfaz parte de un concepto de UI/UX de
  [waxyweb.agency](https://waxyweb.agency), visto en Pinterest. El concepto, su composición y su
  identidad visual pertenecen a sus autores. Commitly es un proyecto independiente, sin relación
  con ellos ni respaldo suyo. Commitly es gratuito, sin fines comerciales y de código visible;
  si los autores del concepto piden cambiar o quitar algún elemento (como el logo o el titular de
  inicio), se cambiará.
- **Ilustraciones:** los personajes de las metas se generaron con la generación de imágenes con IA
  de [Kling AI](https://kling.ai) y se retocaron y recortaron en este repositorio
  (`scripts/illustrations.ts`). Se generaron entre el 1 y el 2 de diciembre de 2026 con un plan
  Standard de Kling AI (modelo `kling-image-v4_0`), cuyo plan permite el uso comercial de lo que
  genera. No tienen licencia de reutilización; ver [LICENSE](LICENSE).
- **Software y tipografía:** los componentes de terceros que van dentro de la app, con sus
  licencias, están en **Ajustes → Licencias** y en [`docs/licencias`](docs/licencias). Inter Tight
  usa la licencia SIL Open Font License; los iconos son de Phosphor Icons (MIT); el efecto de las
  chispas está adaptado de React Bits (MIT + Commons Clause).

## Seguridad

Para avisar de una vulnerabilidad, ver [SECURITY.md](SECURITY.md).

## Licencia

© 2026 Russian03. Todos los derechos reservados. Ver [LICENSE](LICENSE).

# Commitly

🇬🇧 English · [🇪🇸 Español](README.es.md)

**Every day you keep your goals, your year gets greener.**

Commitly is a daily goal tracker. Choose your goals, check them off, and watch each
day of the year fill with a stronger shade of green.

> **Status:** in development. There is no downloadable version yet.

## Features

- **Tasks:** daily goals on the weekdays you choose, from presets or your own. Check them off or
  log an amount (pages, minutes, millilitres, km or miles).
- **Awards:** today's medal, streaks, level and points.
- **Year:** every day of the year at a glance, and what you did on each one.
- **Widget:** the last weeks and what is left today, on your home screen.
- **Reminders:** optional local notifications.
- **Settings:** language (English and Spanish), reminders and your data.

Android first, distributed as an APK through GitHub Releases.

## Development

Requirements: Node 24, pnpm (the version in `package.json`), JDK 21 and Android SDK 36.

```bash
pnpm install       # dependencies and git hooks
pnpm dev           # app in the browser
pnpm check         # format, lint, types, tests and build
pnpm test:e2e      # end-to-end tests (first: pnpm exec playwright install chromium)
pnpm android:apk   # debug APK in android/app/build/outputs/apk/debug/
```

The app has no Internet access; its only Android permissions are for local reminders. See
[Privacy](docs/PRIVACY.md).

## Credits

- **Design inspiration:** the interface is based on a UI/UX concept by
  [waxyweb.agency](https://waxyweb.agency), found on Pinterest. The concept, its layout and its
  visual identity belong to its authors. Commitly is an independent project and is not
  affiliated with or endorsed by them. Commitly is free, non-commercial and open to reading;
  if the authors of the concept ask for any element (such as the logo or the home headline) to be
  changed or removed, it will be changed.
- **Illustrations:** the goal characters were generated with AI image generation by
  [Kling AI](https://kling.ai) and then retouched and cut out in this repository
  (`scripts/illustrations.ts`). They were generated between 2026-12-01 and 2026-12-02 with a
  Kling AI Standard plan (model `kling-image-v4_0`), whose plan allows commercial use of what it
  generates. They are not licensed for reuse; see [LICENSE](LICENSE).
- **Software and fonts:** the third-party components inside the app, with their licenses, are in
  **Settings → Licenses** and in [`docs/licencias`](docs/licencias). Inter Tight is under the SIL
  Open Font License; the icons come from Phosphor Icons (MIT); the click effect is adapted from
  React Bits (MIT + Commons Clause).

## Security

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## License

© 2026 Russian03. All rights reserved. See [LICENSE](LICENSE).

<p align="center">
  <img src="design/logo.svg" width="96" alt="Commitly logo">
</p>

<h1 align="center">Commitly</h1>

<p align="center">
  <b>Every day you keep your goals, your year gets greener.</b><br>
  A daily goal tracker for Android that works entirely offline.
</p>

<p align="center">
  <a href="../../releases/latest"><img src="https://img.shields.io/github/v/release/Russian03/Commitly?label=download&color=017a38" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/Android-7.0%2B-3ddc84?logo=android&logoColor=white" alt="Android 7.0+">
  <img src="https://img.shields.io/badge/internet%20permission-none-1c1c1c" alt="No internet permission">
</p>

<p align="center">
  🇬🇧 English · <a href="README.es.md">🇪🇸 Español</a>
</p>

---

Choose your goals, check them off or log how much you did, and watch each day of the year fill
with a stronger shade of green.

<table>
<tr>
<td width="25%" align="center"><img src="docs/capturas/tasks-en.webp" alt="Today's goals"><br><sub>Your goals for today</sub></td>
<td width="25%" align="center"><img src="docs/capturas/amount-en.webp" alt="Logging an amount with a dial"><br><sub>Log minutes, litres or km</sub></td>
<td width="25%" align="center"><img src="docs/capturas/awards-en.webp" alt="Awards screen"><br><sub>Streaks, level and points</sub></td>
<td width="25%" align="center"><img src="docs/capturas/year-en.webp" alt="The whole year"><br><sub>Your year at a glance</sub></td>
</tr>
</table>

<sub>Screenshots with sample data.</sub>

## How it works

1. **Add your goals** from the ready-made ones (read, drink water, run, meditate…) or create your
   own, and pick the weekdays.
2. **Log your day.** Tap a goal to check it off. Goals with an amount open a dial or a counter
   (pages, minutes, millilitres, km or miles) and are done when you reach your target.
3. **Collect your reward.** The medal fills up as you go, perfect days build streaks, and each
   morning at 8:00 yesterday's points are added to your level.
4. **See your year.** One square per day: the more you do, the greener it gets. The darkest green
   is only for demanding days. Tap a day to see what you did.

## Features

- **Home screen widget (4×2):** the last seven weeks in green squares and, next to them, the
  goals you still have to do today, one after another. A medal when you have done them all.
- **Reminders (optional):** a morning summary, a couple of nudges during the day, an evening
  reminder and a warning when a streak is at risk. All scheduled on the phone.
- **Streaks and achievements** for each goal and for perfect days.
- **English and Spanish.**
- **100% private.** No internet permission, no accounts, no analytics. Nothing leaves your phone.

## Download and install

Commitly is not on the Play Store. It is published on [GitHub Releases](../../releases/latest).

### Recommended: with Obtainium

[Obtainium](https://github.com/ImranR98/Obtainium) installs apps straight from their GitHub
releases and tells you when there's a new version.

1. **Install Obtainium** from its [releases page](https://github.com/ImranR98/Obtainium/releases/latest)
   (`app-arm64-v8a-release.apk` works on almost every current phone).
2. In Obtainium, tap **Add app**, paste `https://github.com/Russian03/Commitly` and tap **Add**.
3. Tap **Install**. The first time, Android asks you to allow Obtainium to install apps.

### Manual: download the APK

On your phone, open the [latest release](../../releases/latest) and download
`commitly-vX.Y.Z.apk` from _Assets_. Open it and tap _Install_. Android will ask you to allow
installing apps from your browser or file manager. If Play Protect warns you about an app that
doesn't come from the Play Store, tap _More details → Install anyway_.

### First steps

- **Widget:** long-press an empty spot on the home screen → _Widgets_ → _Commitly_. On Xiaomi it
  may be under _Android widgets_.
- **Reminders:** accept them when you add a goal, or turn them on in _Settings → Notifications_.
  They can arrive a few minutes late.
- **Xiaomi, Redmi and POCO:** to keep reminders and the widget on time, turn on **Autostart** for
  Commitly in _Settings → Apps_.

### Verify the download (optional)

Each release includes `commitly-vX.Y.Z.apk.sha256`:

```bash
sha256sum -c commitly-vX.Y.Z.apk.sha256    # should print OK
```

All releases are signed with the same key. SHA-256 fingerprint of the certificate:

```
4d9cde9b128b248b103de0124f4ba33e56604af95620c538ef45f0e8af8df652
```

Check it with `apksigner verify --print-certs commitly-vX.Y.Z.apk` (part of the Android SDK).

## Updating

Commitly **never updates itself**: it has no internet permission, on purpose.

- **With Obtainium**, you get a notification when there's a new version; tap _Update_.
- **Manually**, download the new APK and install it over the current one. To hear about new
  versions, use _Watch → Custom → Releases_ on this repo.

Updating keeps your data. Uninstalling deletes it: there are no backups.

## Privacy

The app has no Internet access. Its only Android permissions are the ones local reminders need.
Your goals and history stay on your phone, excluded from cloud backups. Full policy:
[docs/PRIVACY.md](docs/PRIVACY.md).

## Build from source

Requirements: Node 24, pnpm (the version in `package.json`), JDK 21 and Android SDK 36.

```bash
pnpm install       # dependencies and git hooks
pnpm dev           # app in the browser
pnpm check         # format, lint, types, tests and build
pnpm test:e2e      # end-to-end tests (first: pnpm exec playwright install chromium)
pnpm android:apk   # debug APK in android/app/build/outputs/apk/debug/
```

Built with React, TypeScript, Vite and Capacitor.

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

© 2026 Russian03. All rights reserved. The source code is public so you can read and audit it,
but it isn't licensed for reuse or redistribution. See [LICENSE](LICENSE).

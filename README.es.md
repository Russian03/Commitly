<p align="center">
  <img src="design/logo.svg" width="96" alt="Commitly logo">
</p>

<h1 align="center">Commitly</h1>

<p align="center">
  <b>Cada día que cumples tus metas, tu año se vuelve más verde.</b><br>
  Una app de metas diarias para Android que funciona del todo sin conexión.
</p>

<p align="center">
  <a href="../../releases/latest"><img src="https://img.shields.io/github/v/release/Russian03/Commitly?label=descarga&color=017a38" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/Android-7.0%2B-3ddc84?logo=android&logoColor=white" alt="Android 7.0+">
  <img src="https://img.shields.io/badge/internet%20permission-none-1c1c1c" alt="No internet permission">
</p>

<p align="center">
  <a href="README.md">🇬🇧 English</a> · 🇪🇸 Español
</p>

---

Elige tus metas, márcalas o anota cuánto has hecho y mira cómo cada día del año se pinta de un
verde más intenso.

<table>
<tr>
<td width="25%" align="center"><img src="docs/capturas/tasks-es.webp" alt="Las metas de hoy"><br><sub>Tus metas de hoy</sub></td>
<td width="25%" align="center"><img src="docs/capturas/amount-es.webp" alt="Anotar una cantidad con el dial"><br><sub>Anota minutos, litros o km</sub></td>
<td width="25%" align="center"><img src="docs/capturas/awards-es.webp" alt="Pantalla de galardones"><br><sub>Rachas, nivel y puntos</sub></td>
<td width="25%" align="center"><img src="docs/capturas/year-es.webp" alt="El año entero"><br><sub>Tu año de un vistazo</sub></td>
</tr>
</table>

<sub>Capturas con datos de ejemplo.</sub>

## Cómo funciona

1. **Añade tus metas** de entre las de ejemplo (leer, beber agua, correr, meditar…) o crea las
   tuyas, y elige los días de la semana.
2. **Anota tu día.** Toca una meta para marcarla. Las que llevan cantidad abren un dial o un
   contador (páginas, minutos, mililitros, km o millas) y se cumplen al llegar a tu objetivo.
3. **Recoge tu premio.** La medalla se va llenando, los días perfectos forman rachas y cada
   mañana a las 8:00 los puntos de ayer se suman a tu nivel.
4. **Mira tu año.** Un cuadro por día: cuanto más haces, más verde. El verde más oscuro es solo
   para los días exigentes. Toca un día para ver qué hiciste.

## Funciones

- **Widget de inicio (4×2):** las últimas siete semanas en cuadritos verdes y, al lado, las metas
  que te faltan hoy, pasando una tras otra. Una medalla cuando las has cumplido todas.
- **Recordatorios (opcionales):** un resumen por la mañana, un par de avisos durante el día, uno
  por la noche y otro si una racha está en peligro. Todos se programan en el propio móvil.
- **Rachas y logros** de cada meta y de días perfectos.
- **Español e inglés.**
- **100 % privada.** Sin permiso de Internet, sin cuentas y sin estadísticas. Nada sale del móvil.

## Descarga e instalación

Commitly no está en Play Store. Se publica en las [Releases de GitHub](../../releases/latest).

### Recomendado: con Obtainium

[Obtainium](https://github.com/ImranR98/Obtainium) instala apps directamente desde sus releases de
GitHub y avisa cuando hay una versión nueva.

1. **Instala Obtainium** desde su [página de releases](https://github.com/ImranR98/Obtainium/releases/latest)
   (`app-arm64-v8a-release.apk` sirve para casi cualquier móvil actual).
2. En Obtainium, pulsa **Add app** (Añadir app), pega `https://github.com/Russian03/Commitly` y
   pulsa **Add** (Añadir).
3. Pulsa **Install** (Instalar). La primera vez, Android pide permitir que Obtainium instale apps.

### Manual: descargar la APK

En el móvil, abre la [última versión](../../releases/latest) y descarga `commitly-vX.Y.Z.apk` de
_Assets_. Ábrela y pulsa _Instalar_. Android pedirá permitir que el navegador o el gestor de
archivos instalen apps. Si Play Protect avisa de una app que no viene de Play Store, pulsa
_Más detalles → Instalar de todos modos_.

### Primeros pasos

- **Widget:** mantén pulsado un hueco de la pantalla de inicio → _Widgets_ → _Commitly_. En Xiaomi
  puede estar en _Widgets de Android_.
- **Recordatorios:** acéptalos al añadir una meta o actívalos en _Ajustes → Notificaciones_.
  Pueden llegar unos minutos tarde.
- **Xiaomi, Redmi y POCO:** para que los avisos y el widget vayan a su hora, activa el **Inicio
  automático** de Commitly en _Ajustes → Aplicaciones_.

### Comprobar la descarga (opcional)

Cada versión incluye `commitly-vX.Y.Z.apk.sha256`:

```bash
sha256sum -c commitly-vX.Y.Z.apk.sha256    # debe decir OK
```

Todas las versiones van firmadas con la misma clave. Huella SHA-256 del certificado:

```
4d9cde9b128b248b103de0124f4ba33e56604af95620c538ef45f0e8af8df652
```

Se comprueba con `apksigner verify --print-certs commitly-vX.Y.Z.apk` (parte del SDK de Android).

## Actualizar

Commitly **nunca se actualiza sola**: no tiene permiso de Internet, a propósito.

- **Con Obtainium**, llega un aviso cuando hay versión nueva; pulsa _Actualizar_.
- **A mano**, descarga la APK nueva e instálala encima. Para enterarte de las versiones nuevas,
  usa _Watch → Custom → Releases_ en este repositorio.

Al actualizar se conservan tus datos. Al desinstalar se borran: no hay copias de seguridad.

## Privacidad

La app no tiene acceso a Internet. Sus únicos permisos de Android son los que necesitan los
recordatorios locales. Tus metas y tu historial se quedan en el móvil, fuera de las copias en la
nube. Política completa: [docs/PRIVACIDAD.md](docs/PRIVACIDAD.md).

## Compilar desde el código

Requisitos: Node 24, pnpm (la versión de `package.json`), JDK 21 y Android SDK 36.

```bash
pnpm install       # dependencias y hooks de git
pnpm dev           # la app en el navegador
pnpm check         # formato, lint, tipos, tests y compilación
pnpm test:e2e      # pruebas de extremo a extremo (antes: pnpm exec playwright install chromium)
pnpm android:apk   # APK de depuración en android/app/build/outputs/apk/debug/
```

Hecha con React, TypeScript, Vite y Capacitor.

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

© 2026 Russian03. Todos los derechos reservados. El código es público para que se pueda leer y
revisar, pero no tiene licencia de reutilización ni de redistribución. Ver [LICENSE](LICENSE).

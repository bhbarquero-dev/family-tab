# Family Tab

Los gastos de la familia, claros y en orden. Una app al estilo Tricount para registrar gastos, ver quién debe a quién y saldar deudas.

- Pensada para iPhone (se instala desde Safari en la pantalla de inicio) y también funciona en PC.
- Solo entran las cuentas de Google autorizadas.
- Monedas: colones, dólares y euros. Cada grupo tiene una moneda; un gasto o pago en otra se convierte con el tipo de cambio del BCCR del día (venta del dólar, vía la API pública de Hacienda; respaldo: Frankfurter). El tipo de cambio se puede corregir a mano en cada gasto, y lo anotado nunca cambia después.
- Grupos (por ejemplo "Casa" o "Paseo"), gastos divididos en partes iguales o por partes, saldos de quién le debe a quién y registro de pagos (incluso parciales).
- Funciona sin conexión: los cambios se guardan y se envían al volver la señal.

## Cómo se usa

1. **Crear grupo:** nombre y quiénes participan.
2. **Agregar gasto:** moneda, qué fue, cuánto, quién pagó y entre quiénes. La moneda empieza en la del grupo; si se elige otra, se ve el monto convertido y el tipo de cambio usado. Con − y + se le dan más partes a alguien.
3. **Saldos:** todo en la moneda del grupo, con quién le debe a quién. "Marcar como pagado" registra el pago.
4. Tocar un gasto o pago permite editarlo o borrarlo (pide confirmación; no se puede deshacer).
5. **Mi perfil:** cambiar el nombre que ven los demás (por ejemplo "Mamá").

App: https://bhbarquero-dev.github.io/family-tab/

## Instalar en el iPhone

1. Abre el enlace de arriba en **Safari** (no desde Instagram, Facebook u otra app).
2. Toca el botón **Compartir** (cuadrado con flecha hacia arriba).
3. Toca **Agregar a pantalla de inicio** → **Agregar**.
4. Abre **Family Tab** desde el ícono nuevo y toca **Entrar con Google**.

> Instala primero y entra después: la sesión de Safari y la de la app instalada son independientes.

## Quién puede entrar

El acceso se controla en Firestore, no en el código (el repo es público y así los correos no quedan expuestos).

- **Dar acceso:** Firebase Console → Firestore → colección `allowed` → *Agregar documento* con el correo exacto (en minúsculas) como **ID del documento**. Puede ir sin campos (o con `ok: true`).
- **Quitar acceso:** borrar ese documento.

## Configuración de Firebase (una sola vez)

Proyecto: `family-tab-5970b`.

1. **Authentication → Método de acceso:** Google activado.
2. **Authentication → Configuración → Dominios autorizados:** agregar `bhbarquero-dev.github.io`.
3. **Firestore → Reglas:** pegar el contenido de [`firestore.rules`](firestore.rules) y **Publicar**. Repetir cada vez que cambie ese archivo.
   - Alternativa por terminal: `npx firebase login` y luego `npx firebase deploy --only firestore:rules`.
4. **Firestore → colección `allowed`:** un documento por cada correo autorizado (ver arriba).
5. **API key:** GitHub → *Settings* → *Secrets and variables* → *Actions* → secret `GOOGLE_API_KEY` con la "Clave de API web" (Firebase Console → Configuración del proyecto → General). El deploy falla si no existe. Para `npm run dev`, copiar `.env.example` a `.env.local` y ponerla ahí.
6. **Restringir la API key** (Google Cloud Console → *APIs y servicios* → *Credenciales* → la llave "Browser key (auto created by Firebase)"):
   - *Restricciones de aplicación:* **Sitios web** → `https://bhbarquero-dev.github.io/*`, `https://family-tab-5970b.firebaseapp.com/*` (lo usa el login de Google) y, para desarrollo, `http://localhost:5173/*`.
   - *Restricciones de API:* solo las que usa la app: **Identity Toolkit API**, **Token Service API**, **Cloud Firestore API** y **Firebase Installations API**.
   - Opcional: **App Check** (Firebase Console → App Check) con reCAPTCHA Enterprise, para rechazar clientes que no sean la app.

La API key **no es un secreto**: el navegador la necesita y queda en el JS publicado. Tenerla en un secret solo la saca del código; lo que la protege son las restricciones del paso 6, y los datos los protegen `firestore.rules` y la lista `allowed`.

## Publicación (GitHub Pages)

Una sola vez: GitHub → *Settings* → *Pages* → *Source*: **GitHub Actions**.

Después, cada cambio que entra a `main` se publica solo, **pero solo si pasan todas las pruebas** (workflow `Continuous Deployment` en `cd.yml`: corre `Continuous Integration` (`ci.yml`, el mismo check de los PRs) y luego el job `publish`). Cada publicación crea un release con la fecha como versión (`v2026.12.07`, `.2` si hay otra ese día), la misma que muestra la app en "Mi perfil". Para volver a publicar a mano: *Actions* → *Continuous Deployment* → *Run workflow*.

## Desarrollo

Requisitos: Node 22 y Java 21 (para los emuladores de Firebase).

```bash
npm install
```

```bash
npm run dev          # app contra el Firebase real (necesita .env.local, ver .env.example)
```

```bash
npm run dev:emu      # app contra emuladores locales, con login simulado
```

### Modo emulador y login simulado

`npm run dev:emu` arranca los emuladores de Firebase (proyecto `demo-family-tab`, nunca toca datos reales), da acceso a `ana@`, `luis@` y `pepe@example.com`, y abre la app.

En ese modo la pantalla de inicio muestra un recuadro **Modo de prueba** para entrar con cualquier correo sin usar Google. Un correo fuera de la lista se rechaza igual que en producción. Ese recuadro y todo su código **no existen en el build de producción**.

| Comando | Qué hace |
|---|---|
| `npm run lint` | Revisión de estilo (oxlint) |
| `npm run typecheck` | Revisión de tipos |
| `npm test` | Pruebas unitarias |
| `npm run test:rules` | Prueba `firestore.rules` contra el emulador |
| `npm run test:e2e` | Pruebas de punta a punta (Playwright) sobre el build, en iPhone y escritorio, con login simulado |
| `npm run test:e2e:rapido` | Solo el proyecto de escritorio (el más rápido), para iterar. Para otro subconjunto: `npx firebase emulators:exec --only auth,firestore --project demo-family-tab "npx playwright test --last-failed"` (o `-g "nombre"`) |
| `npm run build` | Compila a `dist/` |
| `node scripts/make-icons.mjs` | Regenera los íconos desde `scripts/icon.svg` |

## Estructura

```
src/
  firebase/   configuración e inicio de Firebase
  auth/       sesión y comprobación de acceso
  data/       lectura y escritura en Firestore
  lib/        dinero, cálculo de deudas y frases (con pruebas)
  pages/      pantallas
  components/ piezas reutilizables
  strings.ts  textos compartidos
firestore.rules       reglas de seguridad
tests/rules/          pruebas de las reglas
e2e/                  pruebas de punta a punta
```

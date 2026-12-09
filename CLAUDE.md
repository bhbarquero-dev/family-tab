# Family Tab: guía para Claude

App en español (Costa Rica). Código, comentarios, nombres de pruebas y textos de la interfaz van en español.

## Cómo escribir pruebas

Las pruebas revisan **comportamiento y reglas**, no detalles. Estilo Kent Beck / Uncle Bob.

- **Una prueba falla solo si se rompe un comportamiento.** Si un cambio que el usuario no notaría (renombrar una clase CSS, reordenar el DOM, retocar un texto, agregar una palabra clave) rompe una prueba, la prueba está mal.
- **No copiar datos de producción en las pruebas.** Nada de un caso por palabra clave, marca o constante ("Queso" → Supermercado, "Walmart", "Netflix"). Eso solo repite la tabla y falla cada vez que alguien la edita.
- **Para probar una regla, inyectar los datos.** Si la lógica depende de una lista o configuración, la función la recibe como parámetro (con la real por defecto) y la prueba usa una lista falsa y mínima (`'flor'`, `'luna'`, `'mar azul'`). Así se prueba la regla, no el contenido.
- **Una prueba de una cosa no depende de los datos de otra.** Ej.: las estadísticas no deben depender de qué categoría adivina un título; usar la categoría puesta a mano (`category`) o datos inyectados.
- **Probar contra la interfaz pública**, no contra la estructura interna ni la implementación.
- **Nombres de prueba que digan la regla** ("quien paga queda a favor"), no el caso ("Walmart → super").
- Preferir propiedades e invariantes cuando apliquen ("los saldos suman cero", "la suma de las partes es el total").
- Las constantes de una prueba (montos, tipos de cambio simulados) son datos de prueba inventados, no copias de producción.

### e2e (Playwright)

- Los specs importan `test` y `expect` de `./fixtures`, **no** de `@playwright/test`: ahí se simulan las APIs de tipo de cambio.
- Buscar elementos como los encuentra una persona: `getByRole`, `getByLabel`, nombre accesible. No usar clases CSS (`.stat-big`, `.split-row`) ni selectores de la estructura de Ionic. Si falta un nombre accesible, agregarlo a la app (también mejora la accesibilidad).
- Controles segmentados de Ionic (Mes/Año, monedas): usar `pickSegment` de `helpers.ts` (toca el componente de afuera; en WebKit tocar la pestaña de adentro no hace nada).
- Para textos, revisar lo que importa (el monto, la persona), no la frase completa palabra por palabra, salvo que la frase exacta sea el comportamiento.
- Excepción conocida: `expectNoInvisiblePages` revisa `.ion-page-invisible` a propósito (bug real de transiciones de Ionic que Playwright no detecta como invisible).

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm test` | Pruebas unitarias (Vitest) |
| `npm run test:rules` | `firestore.rules` contra el emulador |
| `npm run test:e2e` | e2e con emuladores (`test:e2e:rapido`: solo escritorio) |
| `npm run typecheck` / `npm run lint` | Tipos y lint |

## Datos del proyecto

- **`firestore.rules` se publica a mano** (consola o `npx firebase deploy --only firestore:rules`); el CD solo publica la app. Todo cambio de reglas se publica **antes** de hacer merge del cambio de la app que lo necesita. Avisarlo en el PR.
- La lista de categorías de `firestore.rules` debe coincidir con `CATEGORY_IDS` (una prueba de reglas lo revisa).

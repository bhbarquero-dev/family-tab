import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { setupIonicReact } from '@ionic/react'
import { App } from './App'
import { AuthProvider } from './auth/AuthContext'
import { skipAnimationOnNativeBack } from './nav/nativeBack'
import { isIOS } from './platform'

import '@ionic/react/css/core.css'
import '@ionic/react/css/normalize.css'
import '@ionic/react/css/structure.css'
import '@ionic/react/css/typography.css'
import '@ionic/react/css/padding.css'
import '@ionic/react/css/text-alignment.css'
// Modo oscuro de los componentes de Ionic según el sistema (los colores propios, en styles.css).
import '@ionic/react/css/palettes/dark.system.css'
import './styles.css'

// Estilo iOS en todos lados (también en PC), para que la familia vea siempre lo mismo.
setupIonicReact({
  mode: 'ios',
  // El iPhone ya tiene su propio "deslizar para volver" (en Safari y también con la app
  // instalada): si Ionic también lo hiciera, un solo gesto retrocedería dos pantallas.
  swipeBackEnabled: !isIOS(),
})
// Y como iOS ya anima su gesto, ese "atrás" se hace sin la animación de Ionic.
if (isIOS()) skipAnimationOnNativeBack()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
)

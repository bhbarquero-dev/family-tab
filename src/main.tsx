import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { setupIonicReact } from '@ionic/react'
import { App } from './App'
import { AuthProvider } from './auth/AuthContext'
import { isIOS, isStandalone } from './platform'

import '@ionic/react/css/core.css'
import '@ionic/react/css/normalize.css'
import '@ionic/react/css/structure.css'
import '@ionic/react/css/typography.css'
import '@ionic/react/css/padding.css'
import '@ionic/react/css/text-alignment.css'
import './styles.css'

// Estilo iOS en todos lados (también en PC), para que la familia vea siempre lo mismo.
setupIonicReact({
  mode: 'ios',
  // En Safari (sin instalar) el iPhone ya tiene su propio "deslizar para volver": si
  // Ionic también lo hiciera, un solo gesto retrocedería dos pantallas.
  swipeBackEnabled: isStandalone() || !isIOS(),
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
)

import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Navbar, NavbarBackLink, Page } from 'konsta/react'
import { OfflineBanner } from './OfflineBanner'
import { SaveErrorBanner } from './SaveError'

type Props = {
  title: string
  /** Ruta a la que vuelve el botón "‹". El texto no se ve; lo lee VoiceOver. */
  back?: { to: string; label: string }
  right?: ReactNode
  children: ReactNode
  bottom?: ReactNode
}

/** Pantalla estándar: barra de navegación iOS + contenido centrado en PC. */
/** Siempre título grande (estilo iOS): no se encima con el botón de volver. */
export function Screen({ title, back, right, children, bottom }: Props) {
  const navigate = useNavigate()
  return (
    <Page>
      <Navbar
        title={title}
        className="app-navbar"
        large
        transparent
        left={back && <NavbarBackLink showText={false} aria-label={back.label} onClick={() => navigate(back.to)} />}
        right={right}
      />
      <OfflineBanner />
      <div className="content">
        {/* La barra de iOS muestra el título; este h1 es para VoiceOver y la navegación por encabezados. */}
        <h1 className="sr-only">{title}</h1>
        <SaveErrorBanner />
        {children}
      </div>
      {bottom}
    </Page>
  )
}

// Todos los textos de la app en un solo lugar.
export const t = {
  appName: 'Family Tab',
  tagline: 'Los gastos de la familia, claros y en orden.',
  signIn: 'Entrar con Google',
  signingIn: 'Entrando…',
  signOut: 'Cerrar sesión',
  loading: 'Cargando…',
  retry: 'Intentar de nuevo',

  noAccessTitle: 'Esta cuenta no tiene acceso',
  noAccessBody: (email: string) =>
    `Entraste como ${email}. Esta app es solo para la familia. Usa tu cuenta de Gmail de la familia.`,
  useOtherAccount: 'Usar otra cuenta',

  errors: {
    popupBlocked: 'El navegador bloqueó la ventana de Google. Vuelve a tocar el botón.',
    cancelled: 'Se cerró la ventana de Google antes de terminar. Inténtalo de nuevo.',
    network: 'No hay conexión a internet. Revisa el wifi o los datos e inténtalo de nuevo.',
    unknown: 'No se pudo entrar. Inténtalo de nuevo en un momento.',
    checkAccess: 'No se pudo comprobar tu acceso. Revisa la conexión e inténtalo de nuevo.',
  },

  inApp: {
    title: 'Abre esta página en Safari',
    body: 'Google no permite entrar desde el navegador de esta app. Toca el menú (••• o ⋯) y elige "Abrir en Safari" o "Abrir en el navegador".',
  },

  install: {
    title: 'Instala la app en tu iPhone',
    intro: 'Así queda como un ícono en tu pantalla de inicio. Hazlo antes de entrar.',
    step1: 'Toca el botón Compartir (el cuadrado con una flecha hacia arriba), abajo en Safari.',
    step2: 'Baja y toca "Agregar a pantalla de inicio".',
    step3: 'Toca "Agregar". Luego abre Family Tab desde el ícono nuevo.',
    skip: 'Ahora no, seguir en Safari',
  },

  home: {
    hello: (name: string) => `Hola, ${name}`,
    comingSoon: 'Muy pronto aquí verás tus grupos y gastos.',
    loginOk: 'Inicio de sesión correcto.',
    mode: (standalone: boolean) => (standalone ? 'Abierta como app instalada' : 'Abierta en el navegador'),
  },

  offline: 'Sin conexión. Tus cambios se guardarán al reconectar.',
}

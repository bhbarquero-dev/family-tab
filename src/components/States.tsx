import { Block, Button, Page, Preloader } from 'konsta/react'

export function Loading() {
  return (
    <div className="flex justify-center py-10" aria-busy="true" aria-label="Cargando">
      <Preloader />
    </div>
  )
}

export function LoadError() {
  return (
    <Block strong inset className="!text-red-700" role="alert">
      No se pudieron cargar los datos. Revisa la conexión y vuelve a abrir la app.
    </Block>
  )
}

export function NotFound({ what }: { what: string }) {
  return (
    <Page>
      <main className="content flex min-h-full flex-col justify-center py-10 text-center">
        <p className="mx-6 text-[20px]">{what}</p>
        <div className="mx-4 mt-6">
          <Button large href="#/">
            Ir a mis grupos
          </Button>
        </div>
      </main>
    </Page>
  )
}

/** Mensaje de error dentro del formulario (no flotante). */
export function FormError({ children }: { children: React.ReactNode }) {
  return (
    <p className="mx-4 mt-2 rounded-xl bg-red-50 p-3 font-semibold text-red-700" role="alert">
      {children}
    </p>
  )
}

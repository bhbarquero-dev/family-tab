// Utilidades para preparar los emuladores de Firebase en las pruebas e2e.

export const PROJECT_ID = 'demo-family-tab'
const FIRESTORE = `http://127.0.0.1:8080`
const AUTH = `http://127.0.0.1:9099`
const DOCS = `${FIRESTORE}/v1/projects/${PROJECT_ID}/databases/(default)/documents`
// "Bearer owner" salta las reglas de seguridad (solo existe en el emulador).
const OWNER = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }

export const USERS = {
  ana: 'ana@example.com',
  luis: 'luis@example.com',
  intruso: 'intruso@example.com', // no está en la lista de acceso
}

async function ok(res: Response) {
  if (!res.ok) throw new Error(`${res.status} ${res.url}: ${await res.text()}`)
  return res
}

/** Borra todos los datos y usuarios de los emuladores. */
export async function resetEmulators() {
  await ok(await fetch(`${FIRESTORE}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`, { method: 'DELETE' }))
  await ok(await fetch(`${AUTH}/emulator/v1/projects/${PROJECT_ID}/accounts`, { method: 'DELETE' }))
}

/** Agrega correos a la colección `allowed`. */
export async function allow(...emails: string[]) {
  for (const email of emails) {
    await ok(
      await fetch(`${DOCS}/allowed?documentId=${encodeURIComponent(email)}`, {
        method: 'POST',
        headers: OWNER,
        body: JSON.stringify({ fields: {} }),
      }),
    )
  }
}

/** Quita un correo de la colección `allowed`. */
export async function disallow(email: string) {
  await ok(await fetch(`${DOCS}/allowed/${encodeURIComponent(email)}`, { method: 'DELETE', headers: OWNER }))
}

type Doc = { name: string; fields: Record<string, { stringValue?: string }> }

/** Lista los documentos de una colección saltando las reglas. */
export async function listDocuments(collection: string): Promise<Doc[]> {
  const res = await ok(await fetch(`${DOCS}/${collection}`, { headers: OWNER }))
  return ((await res.json()) as { documents?: Doc[] }).documents ?? []
}

/** Lee un documento saltando las reglas. Devuelve null si no existe. */
export async function getDocument(path: string) {
  const res = await fetch(`${DOCS}/${path}`, { headers: OWNER })
  if (res.status === 404) return null
  await ok(res)
  return (await res.json()) as { fields: Record<string, { stringValue?: string }> }
}

/** Quita un campo de un documento saltando las reglas (por ejemplo, para simular un grupo viejo). */
export async function removeField(path: string, field: string) {
  await ok(
    await fetch(`${DOCS}/${path}?updateMask.fieldPaths=${encodeURIComponent(field)}`, {
      method: 'PATCH',
      headers: OWNER,
      body: JSON.stringify({ fields: {} }),
    }),
  )
}

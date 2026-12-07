// Prepara los emuladores para desarrollo local: da acceso a usuarios de prueba.
// Lo ejecuta `npm run dev:emu` automáticamente.
const docs = 'http://127.0.0.1:8080/v1/projects/demo-family-tab/databases/(default)/documents'
for (const email of ['ana@example.com', 'luis@example.com', 'pepe@example.com']) {
  await fetch(`${docs}/allowed?documentId=${email}`, {
    method: 'POST',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: '{"fields":{}}',
  })
}
console.log('Emulador listo. Usuarios con acceso: ana@, luis@, pepe@example.com (cualquier otro correo será rechazado).')

// Categorías de los gastos.
//
// Nadie tiene que elegir una categoría: se adivina por el nombre del gasto con
// palabras clave (sin IA ni servicios externos). Si la persona la corrige, esa
// corrección se guarda en el gasto (`category`) y manda sobre la adivinada.
// Lo que no coincide con ninguna palabra queda en "Otros".

export const CATEGORIES = [
  {
    id: 'super',
    label: 'Supermercado',
    emoji: '🛒',
    keywords: [
      'super', 'supermercado', 'walmart', 'automercado', 'auto mercado', 'mas x menos', 'masxmenos',
      'pali', 'maxi pali', 'maxipali', 'pricesmart', 'price smart', 'megasuper', 'mega super',
      'fresh market', 'perimercados', 'perimercado', 'mercado', 'feria', 'verduleria', 'carniceria',
      'pulperia', 'abarrotes', 'compras', 'despensa', 'frutas', 'verduras',
      // Productos del súper (el plural con "s"/"es" ya cuenta: huevo → huevos, frijol → frijoles).
      'queso', 'leche', 'huevo', 'pan', 'arroz', 'frijol', 'carne', 'pescado', 'fruta', 'verdura',
      'azucar', 'mantequilla', 'natilla', 'yogurt', 'yogur', 'cereal', 'tortilla', 'jamon', 'atun',
      'papel higienico', 'detergente', 'jabon', 'panal', 'panales',
    ],
  },
  {
    id: 'comida',
    label: 'Restaurantes y comidas',
    emoji: '🍽️',
    keywords: [
      'restaurante', 'restaurant', 'cena', 'almuerzo', 'desayuno', 'comida', 'pizza', 'sushi', 'cafe',
      'cafeteria', 'soda', 'hamburguesa', 'mcdonalds', 'mc donalds', 'kfc', 'burger king', 'subway',
      'starbucks', 'taco bell', 'pollo', 'uber eats', 'rappi', 'pedidos ya', 'pedidosya', 'didi food',
      'helado', 'heladeria', 'panaderia', 'reposteria', 'pastel', 'queque', 'bar', 'cerveza', 'birra',
      'tragos', 'licor', 'vino',
    ],
  },
  {
    id: 'transporte',
    label: 'Transporte',
    emoji: '🚗',
    keywords: [
      'uber', 'didi', 'taxi', 'bus', 'buses', 'tren', 'gasolina', 'diesel', 'combustible', 'gasolinera',
      'parqueo', 'parking', 'peaje', 'peajes', 'marchamo', 'riteve', 'taller', 'mecanico', 'llanta',
      'llantas', 'carro', 'moto', 'lavacar', 'repuestos', 'aceite',
    ],
  },
  {
    id: 'casa',
    label: 'Casa y servicios',
    emoji: '🏠',
    keywords: [
      'alquiler', 'renta', 'casa', 'condominio', 'luz', 'electricidad', 'cnfl', 'agua', 'aya', 'internet',
      'wifi', 'cable', 'telefono', 'celular', 'kolbi', 'liberty', 'claro', 'tigo', 'recibo', 'gas',
      'cilindro', 'ferreteria', 'epa', 'ace', 'muebles', 'mueble', 'limpieza', 'empleada', 'jardin',
      'jardinero', 'reparacion', 'fontanero', 'electricista', 'pintura', 'cama', 'colchon',
    ],
  },
  {
    id: 'salud',
    label: 'Salud',
    emoji: '💊',
    keywords: [
      'farmacia', 'fischel', 'la bomba', 'sucre', 'medico', 'doctor', 'doctora', 'dentista', 'odontologo',
      'hospital', 'clinica', 'laboratorio', 'examenes', 'medicina', 'medicinas', 'medicamento',
      'medicamentos', 'pastillas', 'ebais', 'optica', 'lentes', 'anteojos', 'terapia', 'psicologo',
      'seguro medico', 'consulta',
    ],
  },
  {
    id: 'ocio',
    label: 'Entretenimiento',
    emoji: '🎬',
    keywords: [
      'cine', 'netflix', 'spotify', 'disney', 'hbo', 'prime video', 'youtube', 'apple tv', 'concierto',
      'entradas', 'teatro', 'juego', 'juegos', 'playstation', 'xbox', 'nintendo', 'steam', 'fiesta',
      'paseo', 'parque', 'museo', 'gimnasio', 'gym',
    ],
  },
  {
    id: 'viajes',
    label: 'Viajes',
    emoji: '✈️',
    keywords: [
      'hotel', 'airbnb', 'vuelo', 'vuelos', 'avion', 'aeropuerto', 'booking', 'hospedaje', 'vacaciones',
      'viaje', 'playa', 'tour', 'cabina', 'cabinas', 'pasaje', 'pasajes',
    ],
  },
  {
    id: 'educacion',
    label: 'Educación',
    emoji: '📚',
    keywords: [
      'colegio', 'escuela', 'kinder', 'universidad', 'matricula', 'libro', 'libros', 'utiles',
      'curso', 'clases', 'clase', 'tutor', 'uniforme', 'uniformes', 'mensualidad',
    ],
  },
  {
    id: 'ropa',
    label: 'Ropa',
    emoji: '👕',
    keywords: [
      'ropa', 'zapatos', 'zapatillas', 'tenis', 'camisa', 'camiseta', 'pantalon', 'vestido', 'zara',
      'h m', 'pull bear', 'bershka', 'nike', 'adidas', 'tienda de ropa',
    ],
  },
  {
    id: 'mascotas',
    label: 'Mascotas',
    emoji: '🐾',
    keywords: [
      'veterinario', 'veterinaria', 'vet', 'perro', 'perros', 'gato', 'gatos', 'mascota', 'mascotas',
      'concentrado', 'arena', 'pet', 'petshop',
    ],
  },
  {
    id: 'regalos',
    label: 'Regalos',
    emoji: '🎁',
    keywords: ['regalo', 'regalos', 'cumpleanos', 'cumple', 'navidad', 'donacion', 'ofrenda', 'diezmo'],
  },
  { id: 'otros', label: 'Otros', emoji: '📦', keywords: [] },
] as const satisfies readonly { id: string; label: string; emoji: string; keywords: readonly string[] }[]

export type CategoryId = (typeof CATEGORIES)[number]['id']
export type Category = (typeof CATEGORIES)[number]

export const CATEGORY_IDS: readonly CategoryId[] = CATEGORIES.map((c) => c.id)
const BY_ID = new Map<string, Category>(CATEGORIES.map((c) => [c.id, c]))

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === 'string' && BY_ID.has(value)
}

export function categoryInfo(id: CategoryId): Category {
  return BY_ID.get(id)!
}

/** "Súper Mas x Menos!" → " super mas x menos " (minúsculas, sin tildes ni signos, con espacios a los lados). */
function normalize(text: string): string {
  const words = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
  return ` ${words} `
}

/** Una categoría para adivinar: su id y sus palabras clave. */
type KeywordList<Id extends string> = readonly { id: Id; keywords: readonly string[] }[]

function compile<Id extends string>(categories: KeywordList<Id>): { kw: string; id: Id }[] {
  return categories.flatMap((c) => c.keywords.map((k) => ({ kw: normalize(k).trim(), id: c.id })))
}

const RULES = compile<CategoryId>(CATEGORIES)

/** Posición de la palabra clave como palabra completa (o en plural con "s"/"es"), o -1. */
function find(text: string, kw: string): number {
  let best = -1
  for (const form of [` ${kw} `, ` ${kw}s `, ` ${kw}es `]) {
    const i = text.indexOf(form)
    if (i !== -1 && (best === -1 || i < best)) best = i
  }
  return best
}

/**
 * Categoría adivinada por el nombre, sin importar mayúsculas ni tildes. Gana la
 * palabra clave que aparece primero ("Cena de cumpleaños" → comida) y, si empiezan
 * igual, la más larga ("Uber Eats" → comida, no transporte). Solo palabras
 * completas: "Superman" no es supermercado. Sin coincidencias → "otros".
 *
 * Usa las categorías de la app; se le puede pasar otra lista (las pruebas lo hacen
 * para probar las reglas sin depender de las palabras reales).
 */
export function guessCategory(title: string): CategoryId
export function guessCategory<Id extends string>(title: string, categories: KeywordList<Id>): Id | 'otros'
export function guessCategory(title: string, categories?: KeywordList<string>): string {
  const rules = categories ? compile(categories) : RULES
  const text = normalize(title)
  let best: { at: number; len: number; id: string } | null = null
  for (const { kw, id } of rules) {
    const at = find(text, kw)
    if (at === -1) continue
    if (!best || at < best.at || (at === best.at && kw.length > best.len)) best = { at, len: kw.length, id }
  }
  return best?.id ?? 'otros'
}

/** Categoría de un gasto: la que eligió una persona o, si no, la adivinada. */
export function categoryOf(e: { title: string; category?: unknown }): CategoryId {
  return isCategoryId(e.category) ? e.category : guessCategory(e.title)
}

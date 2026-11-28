export type Alcance = 'zona' | 'global'

export interface Therian {
  id: string
  nombre: string
  edad: number
  especies: string[]
  vestuario: string
  gustos: string
  alcance: Alcance
  ciudad: string
  km: number
}

export interface User {
  id: string
  email: string
  pass: string
  nombre: string
  edad: number
  esTherian: boolean
  rol: 'user' | 'admin'
  fobico: boolean
  patita: boolean
  alcance: Alcance
  ciudad: string
  km: number
  vestuario: string
  gustos: string
  gustanEspecies: string[]
  excluidas: string[]
  therians: Therian[]
  activoId: string | null
}

export interface Perfil {
  id: string
  nombre: string
  edad: number
  esTherian: boolean
  especies: string[]
  vestuario: string
  gustos: string
  ciudad: string
  privado: boolean
  fobico?: boolean
  color: string
}

export interface Propuesta {
  lugar: string
  fecha: string
  hora: string
  confirmados: string[]
}

export interface Mensaje {
  id: string
  autor: string
  autorId?: string
  autorFobico?: boolean
  texto: string
  propuesta?: Propuesta
}

export interface Sala {
  id: string
  owner: string
  tipo: '1a1' | 'grupo'
  nombre: string
  sub: string
  mensajes: Mensaje[]
}

export interface Virtual {
  id: string
  titulo: string
  modalidad: 'Amoroso' | 'Manada / Amigos'
  actividades: string[]
  cuando: string
  creador: string
  miembros: string[]
}

export interface Perdido {
  id: string
  nombre: string
  descripcion: string
  zona: string
  recompensa: string
  estado: 'Perdido' | 'Encontrado'
  reportaId: string
  reportaNombre: string
  reportaRol: 'Dueño' | 'Amigo'
}

export interface DB {
  users: User[]
  salas: Sala[]
  virtuales: Virtual[]
  perdidos: Perdido[]
  vistos: Record<string, string[]>
}

export const ESPECIES = [
  'Lobo', 'Zorro', 'Gato', 'Perro', 'Coyote', 'Tigre', 'Oso', 'Ciervo',
  'Conejo', 'Mapache', 'Dragón', 'Serpiente', 'Búho', 'Cuervo', 'Halcón', 'Murciélago',
]
export const AVES = ['Búho', 'Cuervo', 'Halcón']
export const ACTIVIDADES = ['Ladridos', 'Caminatas', 'Dormir', 'Comer']

export const CIUDADES: Record<string, [number, number]> = {
  'Buenos Aires': [-34.6, -58.38],
  'La Plata': [-34.92, -57.95],
  Rosario: [-32.95, -60.64],
  Córdoba: [-31.42, -64.18],
  Mendoza: [-32.89, -68.84],
  'Mar del Plata': [-38.0, -57.56],
  Montevideo: [-34.9, -56.16],
}

export function distanciaKm(a: string, b: string): number {
  const p = CIUDADES[a]
  const q = CIUDADES[b]
  if (!p || !q) return 99999
  const r = (g: number) => (g * Math.PI) / 180
  const dLat = r(q[0] - p[0])
  const dLng = r(q[1] - p[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(p[0])) * Math.cos(r(q[0])) * Math.sin(dLng / 2) ** 2
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)))
}

export const COLORES = ['#22d3ee', '#a3e635', '#fb923c', '#c084fc', '#f472b6', '#facc15']

// ---- Filtro local de insultos (REQ-09) ----
export const PALABRAS_PRUEBA = [
  'pelotudo', 'forro', 'mogolico', 'imbecil', 'estupido', 'asqueroso', 'degenerado',
  'enfermo mental', 'hdp', 'hijo de puta', 'sorete', 'basura', 'inutil', 'cagon',
  'anda a cagar', 'animal de mierda', 'perro de mierda', 'payaso disfrazado', 'loco de mierda',
]
export const PALABRA_SUGERIDA = 'pelotudo'

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function detectarInsulto(texto: string): string | null {
  const t = ` ${norm(texto).replace(/[^a-zñ0-9 ]/g, ' ')} `
  return PALABRAS_PRUEBA.find((p) => t.includes(` ${p} `)) ?? null
}

// ---- Datos mock (español rioplatense) ----
const th = (id: string, nombre: string, edad: number, especies: string[], vestuario: string, gustos: string, ciudad: string): Therian => ({
  id, nombre, edad, especies, vestuario, gustos, alcance: 'global', ciudad, km: 100,
})

const base = (u: Partial<User> & Pick<User, 'id' | 'email' | 'nombre' | 'edad' | 'esTherian'>): User => ({
  pass: '1234', rol: 'user', fobico: false, patita: false, alcance: 'global', ciudad: 'Buenos Aires', km: 100,
  vestuario: '', gustos: '', gustanEspecies: [], excluidas: [], therians: [], activoId: null, ...u,
})

export function seedUsers(): User[] {
  const luna = th('t-luna', 'Luna', 24, ['Lobo', 'Zorro'], 'Cola de peluche y orejas de lobo', 'Aullar de noche, caminatas y mate', 'Buenos Aires')
  const kiro = th('t-kiro', 'Kiro', 24, ['Gato', 'Zorro'], 'Capucha con orejas y cascabel', 'Dormir al sol y comer pescado', 'Buenos Aires')
  const tomi = th('t-tomi', 'Tomi', 16, ['Perro'], 'Collar y pulsera con huellitas', 'Jugar a la pelota y correr', 'La Plata')
  const admin = th('t-admin', 'Guardián', 30, ['Oso'], 'Campera grande y garras de felpa', 'Cuidar la manada', 'Rosario')
  return [
    base({ id: 'u-ther', email: 'luna@therianhub.app', nombre: 'Luna', edad: 24, esTherian: true, vestuario: luna.vestuario, gustos: luna.gustos, therians: [luna, kiro], activoId: luna.id, gustanEspecies: ['Lobo', 'Zorro'] }),
    base({ id: 'u-no', email: 'mateo@therianhub.app', nombre: 'Mateo', edad: 29, esTherian: false, vestuario: 'Remera de bandas', gustos: 'Ver cómo viven los therians y conocer gente' }),
    base({ id: 'u-menor', email: 'tomi@therianhub.app', nombre: 'Tomi', edad: 16, esTherian: true, vestuario: tomi.vestuario, gustos: tomi.gustos, ciudad: 'La Plata', therians: [tomi], activoId: tomi.id }),
    base({ id: 'u-admin', email: 'admin@therianhub.app', nombre: 'Administrador', edad: 30, esTherian: true, rol: 'admin', ciudad: 'Rosario', vestuario: admin.vestuario, gustos: admin.gustos, therians: [admin], activoId: admin.id }),
  ]
}

export const PERFILES: Perfil[] = [
  { id: 'p1', nombre: 'Aldana', edad: 22, esTherian: true, especies: ['Zorro'], vestuario: 'Cola naranja y guantes de garra', gustos: 'Caminatas por la costanera y mates', ciudad: 'Buenos Aires', privado: false, color: '#fb923c' },
  { id: 'p2', nombre: 'Facu', edad: 27, esTherian: false, especies: [], vestuario: 'Buzo de lana y zapatillas', gustos: 'Jugar a la play y conocer gente nueva', ciudad: 'Buenos Aires', privado: false, color: '#22d3ee' },
  { id: 'p3', nombre: 'Nahuel', edad: 19, esTherian: true, especies: ['Lobo', 'Perro'], vestuario: 'Collar con tachas y orejas grises', gustos: 'Ladridos grupales y asado con la manada', ciudad: 'La Plata', privado: false, color: '#c084fc' },
  { id: 'p4', nombre: 'Cami', edad: 25, esTherian: true, especies: ['Gato'], vestuario: 'Diadema con orejitas y cascabel', gustos: 'Dormir siestas largas y comer helado', ciudad: 'Buenos Aires', privado: false, color: '#f472b6' },
  { id: 'p5', nombre: 'Ro', edad: 31, esTherian: true, especies: ['Búho', 'Cuervo'], vestuario: 'Capa de plumas oscuras', gustos: 'Salir de noche y mirar estrellas', ciudad: 'Córdoba', privado: false, color: '#facc15' },
  { id: 'p6', nombre: 'Lucho', edad: 34, esTherian: false, especies: [], vestuario: 'Camisa a cuadros', gustos: 'Cocinar para amigos y salir a caminar', ciudad: 'Rosario', privado: false, color: '#a3e635' },
  { id: 'p7', nombre: 'Maru', edad: 23, esTherian: true, especies: ['Conejo'], vestuario: 'Orejas largas y pantuflas', gustos: 'Zanahorias, películas y mimos', ciudad: 'Mar del Plata', privado: false, color: '#f472b6' },
  { id: 'p8', nombre: 'Bruno', edad: 28, esTherian: true, especies: ['Oso'], vestuario: 'Campera enorme de peluche', gustos: 'Comer panqueques y dormir', ciudad: 'Mendoza', privado: false, color: '#fb923c' },
  { id: 'p9', nombre: 'Rafa', edad: 26, esTherian: true, especies: ['Coyote'], vestuario: 'Orejas pardas y cola larga', gustos: 'Ladridos nocturnos y pelear por todo', ciudad: 'Buenos Aires', privado: false, fobico: true, color: '#22d3ee' },
  { id: 'p10', nombre: 'Sol', edad: 24, esTherian: true, especies: ['Dragón', 'Serpiente'], vestuario: 'Alas de tela y escamas pintadas', gustos: 'Coleccionar brillos y tomar sol', ciudad: 'Montevideo', privado: false, color: '#a3e635' },
  { id: 'p11', nombre: 'Eze', edad: 30, esTherian: true, especies: ['Tigre'], vestuario: 'Rayas pintadas y guantes de garra', gustos: 'Entrenar y comer asado', ciudad: 'Buenos Aires', privado: true, color: '#fb923c' },
  { id: 'p12', nombre: 'Dani', edad: 29, esTherian: true, especies: ['Lobo'], vestuario: 'Arnés y cola de lobo', gustos: 'Encuentros reservados, solo con confianza', ciudad: 'La Plata', privado: true, color: '#c084fc' },
  { id: 'p13', nombre: 'Pili', edad: 21, esTherian: true, especies: ['Murciélago', 'Gato'], vestuario: 'Alas negras y labial violeta', gustos: 'Música oscura y cafecitos', ciudad: 'Córdoba', privado: false, color: '#22d3ee' },
  { id: 'p14', nombre: 'Jime', edad: 33, esTherian: false, especies: [], vestuario: 'Vestido floreado', gustos: 'Fotografía y viajar en micro', ciudad: 'Montevideo', privado: false, color: '#facc15' },
]

export function seedSalas(): Sala[] {
  const owners = ['u-ther', 'u-menor', 'u-admin']
  return owners.flatMap((owner) => [
    {
      id: `${owner}-s1`, owner, tipo: '1a1' as const, nombre: 'Aldana', sub: 'Match · Zorro',
      mensajes: [{ id: 'm1', autor: 'Aldana', texto: '¡Hola! Vi tu perfil, ¿salimos a caminar un rato?' }],
    },
    {
      id: `${owner}-s2`, owner, tipo: 'grupo' as const, nombre: 'Manada Nocturna', sub: 'Grupo · 4 integrantes',
      mensajes: [
        { id: 'm1', autor: 'Nahuel', texto: 'Esta noche hay ladridos grupales, ¿quién se suma?' },
        { id: 'm2', autor: 'Rafa', autorFobico: true, texto: 'Yo paso, no aguanto a tanto disfrazado.' },
        { id: 'm3', autor: 'Cami', texto: 'Yo voy, llevo el mate.' },
      ],
    },
  ])
}

export const seedVirtuales = (): Virtual[] => [
  { id: 'v1', titulo: 'Ladridos a la luna', modalidad: 'Manada / Amigos', actividades: ['Ladridos'], cuando: 'Sábado 22:00', creador: 'Nahuel', miembros: ['Nahuel', 'Cami', 'Aldana'] },
  { id: 'v2', titulo: 'Cita bajo las estrellas', modalidad: 'Amoroso', actividades: ['Caminatas', 'Comer'], cuando: 'Viernes 21:30', creador: 'Ro', miembros: ['Ro'] },
  { id: 'v3', titulo: 'Siesta colectiva', modalidad: 'Manada / Amigos', actividades: ['Dormir'], cuando: 'Domingo 16:00', creador: 'Bruno', miembros: ['Bruno', 'Maru'] },
]

export const seedPerdidos = (): Perdido[] => [
  { id: 'l1', nombre: 'Copito', descripcion: 'Therian conejo, orejas blancas largas y collar celeste. Es tímido, se asusta con los ruidos.', zona: 'Parque Centenario, Buenos Aires', recompensa: '$50.000 y un abrazo enorme', estado: 'Perdido', reportaId: 'x1', reportaNombre: 'Maru', reportaRol: 'Dueño' },
  { id: 'l2', nombre: 'Trueno', descripcion: 'Therian lobo gris, cola de peluche y arnés negro. Responde cuando le aúllan.', zona: 'Plaza Moreno, La Plata', recompensa: 'Sin recompensa, solo agradecimiento', estado: 'Perdido', reportaId: 'x2', reportaNombre: 'Nahuel', reportaRol: 'Amigo' },
  { id: 'l3', nombre: 'Pluma', descripcion: 'Therian búho, capa marrón y anteojos redondos. Apareció en la terminal.', zona: 'Terminal de Córdoba', recompensa: '$20.000', estado: 'Encontrado', reportaId: 'x3', reportaNombre: 'Ro', reportaRol: 'Dueño' },
]

export function seedDB(): DB {
  return { users: seedUsers(), salas: seedSalas(), virtuales: seedVirtuales(), perdidos: seedPerdidos(), vistos: {} }
}

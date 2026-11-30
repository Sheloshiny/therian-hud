export type Alcance = 'zona' | 'global'
export type Rol = 'user' | 'admin'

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
  /** Foto de la tarjeta (URL lista para renderizar, ver IMediaUploadAdapter). */
  fotoUrl?: string
}

export interface User {
  id: string
  email: string
  pass: string
  nombre: string
  edad: number
  esTherian: boolean
  rol: Rol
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
  /** Personalización de Perfil (opcionales: las cuentas previas siguen siendo válidas). */
  pronombre?: string
  bio?: string
  portada?: number
  avatarColor?: number
  /** Fecha de nacimiento (YYYY-MM-DD). La edad se calcula desde acá (calcularEdad). */
  birthDate?: string
  novedades?: boolean
  avatarUrl?: string
  portadaUrl?: string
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

export interface Mensaje {
  id: string
  autor: string
  autorId?: string
  autorFobico?: boolean
  texto: string
  /** Tarjeta de encuentro presencial insertada en el chat (REQ-04). */
  presencialId?: string
}

export interface Sala {
  id: string
  owner: string
  tipo: '1a1' | 'grupo'
  nombre: string
  sub: string
  mensajes: Mensaje[]
  createdAt?: string
  /** Salas creadas desde Social: compartidas, con integrantes que se unen y salen. */
  compartida?: boolean
  miembros?: string[]
  descripcion?: string
  especies?: string[]
  etiqueta?: string
  capacidad?: number
  privado?: boolean
}

/** Campos comunes a toda publicación del feed. */
interface PublicacionBase {
  id: string
  creadorId: string
  creador: string
  privado: boolean
  ts: number
  /** Marca de creación en ISO (para «hace X»). */
  createdAt: string
  descripcion?: string
  /** Vacío o ausente = abierta a todas las especies. */
  especies?: string[]
  etiqueta?: string
  capacidad?: number
}

export interface Virtual extends PublicacionBase {
  tipo: 'virtual'
  titulo: string
  modalidad: 'Amoroso' | 'Manada / Amigos'
  actividades: string[]
  cuando: string
  miembros: string[]
}

export type Respuesta = 'asistire' | 'tal-vez' | 'no-puedo'

export interface Presencial extends PublicacionBase {
  tipo: 'presencial'
  titulo: string
  lugar: string
  ciudad: string
  fecha: string
  hora: string
  rsvp: Record<string, { nombre: string; resp: Respuesta }>
}

export type PublicacionEncuentro = Virtual | Presencial

export type EstadoPerdido = 'Perdido' | 'Avistado' | 'Encontrado'

export interface ComentarioPerdido {
  id: string
  autorId: string
  autor: string
  texto: string
  createdAt?: string
}

export interface AlertaTherianPerdido extends PublicacionBase {
  tipo: 'perdido'
  nombre: string
  descripcion: string
  zona: string
  recompensa: string
  estado: EstadoPerdido
  reportaRol: 'Dueño' | 'Amigo'
  comentarios: ComentarioPerdido[]
}

export type Publicacion = PublicacionEncuentro | AlertaTherianPerdido

export type CategoriaReporte = 'bug-visual' | 'abuso' | 'error-tecnico' | 'sugerencia'

export interface ReporteProblema {
  id: string
  createdAt: string
  autorId: string
  autor: string
  categoria: CategoriaReporte
  detalle: string
}

export type TipoNotificacion = 'encuentro' | 'match' | 'mensaje' | 'perdido' | 'rsvp' | 'moderacion'

export interface Notificacion {
  id: string
  /** Destinatario puntual o '*' para difusión. */
  para: string
  excluirId?: string
  soloTherian?: boolean
  soloPrivado?: boolean
  tipo: TipoNotificacion
  texto: string
  ts: number
  leidaPor: string[]
}

export interface RegistroAuditoria {
  id: string
  ts: number
  autorId: string
  autor: string
  contexto: string
  extracto: string
}

export interface DB {
  users: User[]
  salas: Sala[]
  virtuales: Virtual[]
  presenciales: Presencial[]
  perdidos: AlertaTherianPerdido[]
  vistos: Record<string, string[]>
  notificaciones: Notificacion[]
  palabrasProhibidas: string[]
  auditoria: RegistroAuditoria[]
  reportes: ReporteProblema[]
  oscuro: boolean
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

/** Colores de avatar de los perfiles mock (datos, no tokens de tema). */
export const COLORES = ['#22d3ee', '#a3e635', '#fb923c', '#c084fc', '#f472b6', '#facc15']

// ---- Diccionario base de insultos (REQ-09). El Administrador lo edita y se persiste. ----
export const PALABRAS_PRUEBA = [
  'pelotudo', 'forro', 'mogolico', 'imbecil', 'estupido', 'asqueroso', 'degenerado',
  'enfermo mental', 'hdp', 'hijo de puta', 'sorete', 'basura', 'inutil', 'cagon',
  'anda a cagar', 'animal de mierda', 'perro de mierda', 'payaso disfrazado', 'loco de mierda',
]
export const PALABRA_SUGERIDA = 'pelotudo'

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
  const owners = ['u-ther', 'u-menor', 'u-admin', 'u-no']
  return owners.flatMap((owner) => {
    const directo: Sala = {
      id: `${owner}-s1`, owner, tipo: '1a1', nombre: 'Aldana', sub: 'Match · Zorro',
      mensajes: [{ id: 'm1', autor: 'Aldana', texto: '¡Hola! Vi tu perfil, ¿salimos a caminar un rato?' }],
    }
    const grupo: Sala = {
      id: `${owner}-s2`, owner, tipo: 'grupo', nombre: 'Manada Nocturna', sub: 'Grupo · 4 integrantes',
      mensajes: [
        { id: 'm1', autor: 'Nahuel', texto: 'Esta noche hay ladridos grupales, ¿quién se suma?' },
        { id: 'm2', autor: 'Rafa', autorFobico: true, texto: 'Yo paso, no aguanto a tanto disfrazado.' },
        { id: 'm3', autor: 'Cami', texto: 'Yo voy, llevo el mate.' },
      ],
    }
    return owner === 'u-no' ? [directo] : [directo, grupo]
  })
}

const HORA = 3_600_000
const iso = (ts: number) => new Date(ts).toISOString()

export const seedVirtuales = (ahora: number): Virtual[] => [
  { tipo: 'virtual', id: 'v1', titulo: 'Ladridos a la luna', modalidad: 'Manada / Amigos', actividades: ['Ladridos'], cuando: 'Sábado 22:00', creador: 'Nahuel', creadorId: 'x4', miembros: ['Nahuel', 'Cami', 'Aldana'], privado: false, ts: ahora - 5 * HORA, createdAt: iso(ahora - 5 * HORA) },
  { tipo: 'virtual', id: 'v2', titulo: 'Cita bajo las estrellas', modalidad: 'Amoroso', actividades: ['Caminatas', 'Comer'], cuando: 'Viernes 21:30', creador: 'Ro', creadorId: 'x3', miembros: ['Ro'], privado: false, ts: ahora - 9 * HORA, createdAt: iso(ahora - 9 * HORA) },
  { tipo: 'virtual', id: 'v3', titulo: 'Siesta colectiva', modalidad: 'Manada / Amigos', actividades: ['Dormir'], cuando: 'Domingo 16:00', creador: 'Bruno', creadorId: 'x5', miembros: ['Bruno', 'Maru'], privado: false, ts: ahora - 20 * HORA, createdAt: iso(ahora - 20 * HORA) },
  { tipo: 'virtual', id: 'v4', titulo: 'Reunión reservada +18', modalidad: 'Manada / Amigos', actividades: ['Comer'], cuando: 'Sábado 23:30', creador: 'Dani', creadorId: 'x6', miembros: ['Dani'], privado: true, ts: ahora - 7 * HORA, createdAt: iso(ahora - 7 * HORA) },
]

export const seedPresenciales = (ahora: number): Presencial[] => [
  {
    tipo: 'presencial', id: 'pr1', titulo: 'Therian Walk en el bosque', lugar: 'Bosques de Palermo, entrada principal', ciudad: 'Buenos Aires',
    fecha: '2026-12-12', hora: '10:00', creador: 'Aldana', creadorId: 'x7', privado: false, ts: ahora - 3 * HORA, createdAt: iso(ahora - 3 * HORA),
    rsvp: { x7: { nombre: 'Aldana', resp: 'asistire' }, x4: { nombre: 'Nahuel', resp: 'tal-vez' } },
  },
  {
    tipo: 'presencial', id: 'pr2', titulo: 'Mateada de manada', lugar: 'Plaza Moreno', ciudad: 'La Plata',
    fecha: '2026-12-19', hora: '17:00', creador: 'Nahuel', creadorId: 'x4', privado: false, ts: ahora - 26 * HORA, createdAt: iso(ahora - 26 * HORA),
    rsvp: { x4: { nombre: 'Nahuel', resp: 'asistire' } },
  },
  {
    tipo: 'presencial', id: 'pr3', titulo: 'Encuentro reservado +18', lugar: 'Lugar a coordinar por chat', ciudad: 'Buenos Aires',
    fecha: '2026-12-20', hora: '22:00', creador: 'Eze', creadorId: 'x8', privado: true, ts: ahora - 11 * HORA, createdAt: iso(ahora - 11 * HORA),
    rsvp: { x8: { nombre: 'Eze', resp: 'asistire' } },
  },
]

export const seedPerdidos = (ahora: number): AlertaTherianPerdido[] => [
  {
    tipo: 'perdido', id: 'l1', nombre: 'Copito', descripcion: 'Therian conejo, orejas blancas largas y collar celeste. Es tímido, se asusta con los ruidos.',
    zona: 'Parque Centenario, Buenos Aires', recompensa: '$50.000 y un abrazo enorme', estado: 'Perdido',
    creadorId: 'x1', creador: 'Maru', reportaRol: 'Dueño', privado: false, ts: ahora - 2 * HORA, createdAt: iso(ahora - 2 * HORA),
    comentarios: [{ id: 'c1', autorId: 'x7', autor: 'Aldana', texto: 'Creo que lo vi cerca de la estación Medrano, con el collar celeste.', createdAt: iso(ahora - 40 * 60_000) }],
  },
  {
    tipo: 'perdido', id: 'l2', nombre: 'Trueno', descripcion: 'Therian lobo gris, cola de peluche y arnés negro. Responde cuando le aúllan.',
    zona: 'Plaza Moreno, La Plata', recompensa: 'Sin recompensa, solo agradecimiento', estado: 'Avistado',
    creadorId: 'x2', creador: 'Nahuel', reportaRol: 'Amigo', privado: false, ts: ahora - 15 * HORA, createdAt: iso(ahora - 15 * HORA),
    comentarios: [],
  },
  {
    tipo: 'perdido', id: 'l3', nombre: 'Pluma', descripcion: 'Therian búho, capa marrón y anteojos redondos. Apareció en la terminal.',
    zona: 'Terminal de Córdoba', recompensa: '$20.000', estado: 'Encontrado',
    creadorId: 'x3', creador: 'Ro', reportaRol: 'Dueño', privado: false, ts: ahora - 30 * HORA, createdAt: iso(ahora - 30 * HORA),
    comentarios: [],
  },
  {
    tipo: 'perdido', id: 'l4', nombre: 'Sombra', descripcion: 'Therian pantera, atuendo reservado +18. Se fue de una reunión privada sin avisar.',
    zona: 'Zona sur, Buenos Aires', recompensa: 'A convenir en privado', estado: 'Perdido',
    creadorId: 'x6', creador: 'Dani', reportaRol: 'Amigo', privado: true, ts: ahora - 4 * HORA, createdAt: iso(ahora - 4 * HORA),
    comentarios: [],
  },
]

/** Salas abiertas de ejemplo: cualquier therian puede unirse o salir (las crea la comunidad desde Social). */
export function seedSalasAbiertas(ahora: number): Sala[] {
  return [
    {
      id: 'g-mateada', owner: 'x4', tipo: 'grupo', nombre: 'Mateada y charla', sub: 'Sala abierta', compartida: true, miembros: ['x4', 'x7'],
      descripcion: 'Un rincón tranquilo para hablar de la semana, mates incluidos.', especies: [], createdAt: iso(ahora - 6 * HORA),
      mensajes: [{ id: 'm1', autor: 'Nahuel', texto: '¡Pasen, hay mate para todos!' }],
    },
    {
      id: 'g-aullidos', owner: 'x3', tipo: 'grupo', nombre: 'Aullidos del finde', sub: 'Sala abierta', compartida: true, miembros: ['x3'],
      descripcion: 'Para coordinar ladridos y aullidos grupales (cánidos).', especies: ['Lobo', 'Perro', 'Coyote', 'Zorro'], etiqueta: 'Cánidos', capacidad: 12, createdAt: iso(ahora - 30 * HORA),
      mensajes: [{ id: 'm1', autor: 'Ro', texto: 'Este sábado salimos a aullar en el parque, ¿quién viene?' }],
    },
    {
      id: 'g-reservada', owner: 'x6', tipo: 'grupo', nombre: 'Reservada +18', sub: 'Sala privada Modo Patita', compartida: true, miembros: ['x6'], privado: true,
      descripcion: 'Sala privada del Modo Patita.', especies: [], createdAt: iso(ahora - 12 * HORA),
      mensajes: [{ id: 'm1', autor: 'Dani', texto: 'Bienvenidos, acá nos cuidamos entre todos.' }],
    },
  ]
}

export function seedDB(): DB {
  const ahora = Date.now()
  return {
    users: seedUsers(), salas: [...seedSalas(), ...seedSalasAbiertas(ahora)], virtuales: seedVirtuales(ahora), presenciales: seedPresenciales(ahora),
    perdidos: seedPerdidos(ahora), vistos: {}, notificaciones: [], palabrasProhibidas: [...PALABRAS_PRUEBA], auditoria: [], reportes: [], oscuro: false,
  }
}

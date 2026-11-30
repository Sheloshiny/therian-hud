-- =====================================================================
-- Therian Hub · Migración 1/3 · Esquema relacional (tablas, tipos, índices)
-- Destino: Supabase (PostgreSQL 15+)
-- =====================================================================
-- Criterios de diseño
--  * Autenticación: Supabase Auth (auth.users). Nunca se guardan claves en public.
--  * La fecha de nacimiento y el Modo Patita viven en una tabla privada
--    (perfiles_privados): nadie más que su dueño las lee. La edad se expone
--    calculada (vista v_perfiles), igual que calcularEdad() en el front.
--  * Las listas del front (especies[], miembros[], rsvp{}, comentarios[]) pasan
--    a tablas puente / hijas con claves foráneas.
--  * Las escrituras con reglas de negocio (Proxy, filtro anti-insultos,
--    notificaciones) se hacen por funciones RPC (migración 2), no por INSERT directo.
-- =====================================================================

create extension if not exists unaccent with schema extensions;

-- ---------- Tipos enumerados ----------
create type public.rol_usuario        as enum ('user', 'admin');
create type public.alcance            as enum ('zona', 'global');
create type public.tipo_sala          as enum ('1a1', 'grupo');
create type public.modalidad_virtual  as enum ('Amoroso', 'Manada / Amigos');
create type public.estado_perdido     as enum ('Perdido', 'Avistado', 'Encontrado');
create type public.rol_reporta        as enum ('Dueño', 'Amigo');
create type public.respuesta_rsvp     as enum ('asistire', 'tal-vez', 'no-puedo');
create type public.categoria_reporte  as enum ('bug-visual', 'abuso', 'error-tecnico', 'sugerencia');
create type public.tipo_notificacion  as enum ('encuentro', 'match', 'mensaje', 'perdido', 'rsvp', 'moderacion');
create type public.audiencia_notif    as enum ('usuario', 'todos', 'admins');
create type public.relacion_especie   as enum ('gusta', 'excluye');
create type public.accion_descubrir   as enum ('aceptado', 'descartado');

-- ---------- Catálogos ----------
create table public.especies (
  id      smallint generated always as identity primary key,
  nombre  text    not null unique,
  es_ave  boolean not null default false
);

create table public.ciudades (
  nombre text primary key,
  lat    double precision not null,
  lng    double precision not null
);

create table public.actividades (
  nombre text primary key
);

-- ---------- Usuarios ----------
-- Una fila por cuenta de Auth. La crea el trigger handle_new_user (migración 2).
create table public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  nombre           text not null check (char_length(btrim(nombre)) between 1 and 40),
  es_therian       boolean not null default false,
  rol              public.rol_usuario not null default 'user',
  fobico           boolean not null default false,          -- cartel público «Therianfóbico»
  alcance          public.alcance not null default 'global',
  ciudad           text not null default 'Buenos Aires' references public.ciudades (nombre) on update cascade,
  km               integer not null default 100 check (km between 1 and 20000),
  vestuario        text not null default '',
  gustos           text not null default '',
  pronombre        text,
  bio              text check (char_length(bio) <= 500),
  portada          smallint,
  avatar_color     smallint,
  avatar_url       text,
  portada_url      text,
  therian_activo_id uuid,                                    -- FK se agrega abajo (referencia circular)
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Datos sensibles: solo los lee su dueño. birth_date queda NULL si la cuenta
-- entró por OAuth y todavía no completó el perfil (en ese caso se la trata como menor de 18).
create table public.perfiles_privados (
  user_id            uuid primary key references public.profiles (id) on delete cascade,
  birth_date         date check (birth_date >= date '1900-01-01'),
  patita             boolean not null default false,        -- Modo Patita +18
  novedades          boolean not null default false,
  acepto_terminos_at timestamptz
);

-- Especies que le gustan / que excluye (REQ-10). Una sola relación por especie.
create table public.perfil_especies (
  perfil_id  uuid     not null references public.profiles (id) on delete cascade,
  especie_id smallint not null references public.especies (id),
  relacion   public.relacion_especie not null,
  primary key (perfil_id, especie_id)
);

-- Varios therians por cuenta (REQ-08)
create table public.therians (
  id        uuid primary key default gen_random_uuid(),
  owner_id  uuid not null references public.profiles (id) on delete cascade,
  nombre    text not null check (char_length(btrim(nombre)) between 1 and 40),
  edad      smallint not null check (edad between 0 and 120),
  vestuario text not null default '',
  gustos    text not null default '',
  alcance   public.alcance not null default 'global',
  ciudad    text not null references public.ciudades (nombre) on update cascade,
  km        integer not null default 100 check (km between 1 and 20000),
  foto_url  text,
  created_at timestamptz not null default now()
);
create index therians_owner_idx on public.therians (owner_id);

create table public.therian_especies (
  therian_id uuid     not null references public.therians (id) on delete cascade,
  especie_id smallint not null references public.especies (id),
  primary key (therian_id, especie_id)
);

alter table public.profiles
  add constraint profiles_therian_activo_fk
  foreign key (therian_activo_id) references public.therians (id) on delete set null;

-- ---------- Descubrir ----------
-- Tarjetas del mazo. Hoy: los 14 perfiles mock aprobados (usuario_id NULL).
-- Mañana: una fila por usuario real (usuario_id apunta a su cuenta).
create table public.perfiles_descubrir (
  id          text primary key,
  usuario_id  uuid unique references public.profiles (id) on delete cascade,
  nombre      text not null,
  edad        smallint not null check (edad between 13 and 120),
  es_therian  boolean not null,
  vestuario   text not null default '',
  gustos      text not null default '',
  ciudad      text not null references public.ciudades (nombre) on update cascade,
  privado     boolean not null default false,
  fobico      boolean not null default false,
  color       text not null
);

create table public.perfil_descubrir_especies (
  perfil_id  text     not null references public.perfiles_descubrir (id) on delete cascade,
  especie_id smallint not null references public.especies (id),
  primary key (perfil_id, especie_id)
);

-- Reemplaza a `vistos` del front: qué aceptó o descartó cada usuario.
create table public.descubrir_acciones (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  perfil_id  text not null references public.perfiles_descubrir (id) on delete cascade,
  accion     public.accion_descubrir not null,
  created_at timestamptz not null default now(),
  primary key (user_id, perfil_id)
);

-- ---------- Publicaciones: encuentros virtuales ----------
create table public.virtuales (
  id             uuid primary key default gen_random_uuid(),
  creador_id     uuid references public.profiles (id) on delete set null,
  creador_nombre text not null,
  titulo         text not null check (char_length(btrim(titulo)) between 1 and 80),
  modalidad      public.modalidad_virtual not null,
  cuando         text not null,
  descripcion    text,
  etiqueta       text,
  capacidad      integer check (capacidad > 0),
  privado        boolean not null default false,            -- Modo Patita +18
  created_at     timestamptz not null default now()
);
create index virtuales_created_idx on public.virtuales (created_at desc);

create table public.virtual_actividades (
  virtual_id uuid not null references public.virtuales (id) on delete cascade,
  actividad  text not null references public.actividades (nombre) on update cascade,
  primary key (virtual_id, actividad)
);
create table public.virtual_miembros (
  virtual_id uuid not null references public.virtuales (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (virtual_id, user_id)
);
create table public.virtual_especies (
  virtual_id uuid     not null references public.virtuales (id) on delete cascade,
  especie_id smallint not null references public.especies (id),
  primary key (virtual_id, especie_id)
);

-- ---------- Publicaciones: encuentros presenciales (mapa + RSVP) ----------
create table public.presenciales (
  id             uuid primary key default gen_random_uuid(),
  creador_id     uuid references public.profiles (id) on delete set null,
  creador_nombre text not null,
  titulo         text not null check (char_length(btrim(titulo)) between 1 and 80),
  lugar          text not null,
  ciudad         text not null references public.ciudades (nombre) on update cascade,
  fecha          date not null,
  hora           time not null,
  descripcion    text,
  etiqueta       text,
  capacidad      integer check (capacidad > 0),
  privado        boolean not null default false,
  created_at     timestamptz not null default now()
);
create index presenciales_created_idx on public.presenciales (created_at desc);

create table public.presencial_especies (
  presencial_id uuid     not null references public.presenciales (id) on delete cascade,
  especie_id    smallint not null references public.especies (id),
  primary key (presencial_id, especie_id)
);
create table public.presencial_rsvp (
  presencial_id uuid not null references public.presenciales (id) on delete cascade,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  respuesta     public.respuesta_rsvp not null,
  updated_at    timestamptz not null default now(),
  primary key (presencial_id, user_id)
);

-- ---------- Publicaciones: alertas de therians perdidos ----------
create table public.alertas_perdidos (
  id             uuid primary key default gen_random_uuid(),
  creador_id     uuid references public.profiles (id) on delete set null,
  creador_nombre text not null,
  nombre         text not null check (char_length(btrim(nombre)) between 1 and 60),
  descripcion    text not null,
  zona           text not null,
  recompensa     text not null default '',
  estado         public.estado_perdido not null default 'Perdido',
  reporta_rol    public.rol_reporta not null default 'Dueño',
  privado        boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index alertas_created_idx on public.alertas_perdidos (created_at desc);

create table public.alerta_comentarios (
  id          uuid primary key default gen_random_uuid(),
  alerta_id   uuid not null references public.alertas_perdidos (id) on delete cascade,
  autor_id    uuid references public.profiles (id) on delete set null,
  autor_nombre text not null,
  texto       text not null check (char_length(btrim(texto)) between 1 and 1000),
  created_at  timestamptz not null default now()
);
create index alerta_comentarios_idx on public.alerta_comentarios (alerta_id, created_at);

-- ---------- Chat ----------
create table public.salas (
  id          uuid primary key default gen_random_uuid(),
  clave       text unique,                                   -- idempotencia de los 1 a 1 (match / contactar)
  tipo        public.tipo_sala not null,
  nombre      text not null check (char_length(btrim(nombre)) between 1 and 40),
  sub         text not null default '',
  owner_id    uuid references public.profiles (id) on delete set null,
  compartida  boolean not null default false,                -- sala abierta: cualquier therian puede unirse
  descripcion text,
  etiqueta    text,
  capacidad   integer check (capacidad > 0),
  privado     boolean not null default false,
  perfil_id   text references public.perfiles_descubrir (id) on delete set null,   -- contraparte de un match
  alerta_id   uuid references public.alertas_perdidos (id) on delete set null,     -- contraparte de «Contactar»
  created_at  timestamptz not null default now()
);

create table public.sala_miembros (
  sala_id   uuid not null references public.salas (id) on delete cascade,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (sala_id, user_id)
);
create index sala_miembros_user_idx on public.sala_miembros (user_id);

create table public.sala_especies (
  sala_id    uuid     not null references public.salas (id) on delete cascade,
  especie_id smallint not null references public.especies (id),
  primary key (sala_id, especie_id)
);

create table public.mensajes (
  id            uuid primary key default gen_random_uuid(),
  sala_id       uuid not null references public.salas (id) on delete cascade,
  autor_id      uuid references public.profiles (id) on delete set null,   -- NULL = mensaje del sistema / contraparte de ejemplo
  autor_nombre  text not null,
  texto         text not null default '' check (char_length(texto) <= 2000),
  presencial_id uuid references public.presenciales (id) on delete set null,  -- tarjeta de encuentro dentro del chat (REQ-04)
  created_at    timestamptz not null default now(),
  check (texto <> '' or presencial_id is not null)
);
create index mensajes_sala_idx on public.mensajes (sala_id, created_at);

-- ---------- Notificaciones (la Campana) ----------
create table public.notificaciones (
  id           uuid primary key default gen_random_uuid(),
  audiencia    public.audiencia_notif not null,
  usuario_id   uuid references public.profiles (id) on delete cascade,   -- solo si audiencia = 'usuario'
  excluir_id   uuid references public.profiles (id) on delete cascade,   -- el creador no se notifica a sí mismo
  solo_therian boolean not null default false,
  solo_privado boolean not null default false,
  tipo         public.tipo_notificacion not null,
  texto        text not null,
  created_at   timestamptz not null default now(),
  check ((audiencia = 'usuario') = (usuario_id is not null))
);
create index notificaciones_created_idx on public.notificaciones (created_at desc);
create index notificaciones_usuario_idx on public.notificaciones (usuario_id);

create table public.notificaciones_leidas (
  notificacion_id uuid not null references public.notificaciones (id) on delete cascade,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  leida_at        timestamptz not null default now(),
  primary key (notificacion_id, user_id)
);

-- ---------- Moderación y soporte ----------
create table public.palabras_prohibidas (
  palabra      text primary key check (palabra = lower(btrim(palabra)) and palabra <> ''),
  agregada_por uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now()
);

create table public.auditoria (
  id           uuid primary key default gen_random_uuid(),
  autor_id     uuid references public.profiles (id) on delete set null,
  autor_nombre text not null,
  contexto     text not null check (contexto in ('chat', 'perdido', 'publicacion')),
  extracto     text not null check (char_length(extracto) <= 80),
  created_at   timestamptz not null default now()
);
create index auditoria_created_idx on public.auditoria (created_at desc);

create table public.reportes (
  id           uuid primary key default gen_random_uuid(),
  autor_id     uuid references public.profiles (id) on delete set null,
  autor_nombre text not null,
  categoria    public.categoria_reporte not null,
  detalle      text not null check (char_length(detalle) between 10 and 600),
  created_at   timestamptz not null default now()
);
create index reportes_created_idx on public.reportes (created_at desc);

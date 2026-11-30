-- =====================================================================
-- Therian Hub · Seed (catálogos + datos mock aprobados)
-- Se ejecuta con `supabase db reset` o pegándolo en el SQL Editor.
-- Es idempotente: se puede correr más de una vez.
-- Los usuarios (Luna, Mateo, Tomi, Admin) NO se siembran acá: viven en
-- Supabase Auth. Ver README → «Cuentas de prueba».
-- =====================================================================

-- ---------- Catálogos ----------
insert into public.especies (nombre, es_ave) values
  ('Lobo', false), ('Zorro', false), ('Gato', false), ('Perro', false), ('Coyote', false), ('Tigre', false),
  ('Oso', false), ('Ciervo', false), ('Conejo', false), ('Mapache', false), ('Dragón', false), ('Serpiente', false),
  ('Búho', true), ('Cuervo', true), ('Halcón', true), ('Murciélago', false)
on conflict (nombre) do nothing;

insert into public.ciudades (nombre, lat, lng) values
  ('Buenos Aires', -34.6, -58.38), ('La Plata', -34.92, -57.95), ('Rosario', -32.95, -60.64),
  ('Córdoba', -31.42, -64.18), ('Mendoza', -32.89, -68.84), ('Mar del Plata', -38.0, -57.56),
  ('Montevideo', -34.9, -56.16)
on conflict (nombre) do nothing;

insert into public.actividades (nombre) values ('Ladridos'), ('Caminatas'), ('Dormir'), ('Comer')
on conflict (nombre) do nothing;

-- ---------- Diccionario base de insultos (REQ-09) ----------
insert into public.palabras_prohibidas (palabra) values
  ('pelotudo'), ('forro'), ('mogolico'), ('imbecil'), ('estupido'), ('asqueroso'), ('degenerado'),
  ('enfermo mental'), ('hdp'), ('hijo de puta'), ('sorete'), ('basura'), ('inutil'), ('cagon'),
  ('anda a cagar'), ('animal de mierda'), ('perro de mierda'), ('payaso disfrazado'), ('loco de mierda')
on conflict (palabra) do nothing;

-- ---------- Los 14 perfiles mock aprobados (Descubrir) ----------
insert into public.perfiles_descubrir (id, nombre, edad, es_therian, vestuario, gustos, ciudad, privado, fobico, color) values
  ('p1',  'Aldana', 22, true,  'Cola naranja y guantes de garra',     'Caminatas por la costanera y mates',        'Buenos Aires', false, false, '#fb923c'),
  ('p2',  'Facu',   27, false, 'Buzo de lana y zapatillas',           'Jugar a la play y conocer gente nueva',     'Buenos Aires', false, false, '#22d3ee'),
  ('p3',  'Nahuel', 19, true,  'Collar con tachas y orejas grises',   'Ladridos grupales y asado con la manada',   'La Plata',     false, false, '#c084fc'),
  ('p4',  'Cami',   25, true,  'Diadema con orejitas y cascabel',     'Dormir siestas largas y comer helado',      'Buenos Aires', false, false, '#f472b6'),
  ('p5',  'Ro',     31, true,  'Capa de plumas oscuras',              'Salir de noche y mirar estrellas',          'Córdoba',      false, false, '#facc15'),
  ('p6',  'Lucho',  34, false, 'Camisa a cuadros',                    'Cocinar para amigos y salir a caminar',     'Rosario',      false, false, '#a3e635'),
  ('p7',  'Maru',   23, true,  'Orejas largas y pantuflas',           'Zanahorias, películas y mimos',             'Mar del Plata',false, false, '#f472b6'),
  ('p8',  'Bruno',  28, true,  'Campera enorme de peluche',           'Comer panqueques y dormir',                 'Mendoza',      false, false, '#fb923c'),
  ('p9',  'Rafa',   26, true,  'Orejas pardas y cola larga',          'Ladridos nocturnos y pelear por todo',      'Buenos Aires', false, true,  '#22d3ee'),
  ('p10', 'Sol',    24, true,  'Alas de tela y escamas pintadas',     'Coleccionar brillos y tomar sol',           'Montevideo',   false, false, '#a3e635'),
  ('p11', 'Eze',    30, true,  'Rayas pintadas y guantes de garra',   'Entrenar y comer asado',                    'Buenos Aires', true,  false, '#fb923c'),
  ('p12', 'Dani',   29, true,  'Arnés y cola de lobo',                'Encuentros reservados, solo con confianza', 'La Plata',     true,  false, '#c084fc'),
  ('p13', 'Pili',   21, true,  'Alas negras y labial violeta',        'Música oscura y cafecitos',                 'Córdoba',      false, false, '#22d3ee'),
  ('p14', 'Jime',   33, false, 'Vestido floreado',                    'Fotografía y viajar en micro',              'Montevideo',   false, false, '#facc15')
on conflict (id) do nothing;

insert into public.perfil_descubrir_especies (perfil_id, especie_id)
select v.perfil, e.id
from (values
  ('p1','Zorro'), ('p3','Lobo'), ('p3','Perro'), ('p4','Gato'), ('p5','Búho'), ('p5','Cuervo'),
  ('p7','Conejo'), ('p8','Oso'), ('p9','Coyote'), ('p10','Dragón'), ('p10','Serpiente'),
  ('p11','Tigre'), ('p12','Lobo'), ('p13','Murciélago'), ('p13','Gato')
) as v(perfil, especie)
join public.especies e on e.nombre = v.especie
on conflict do nothing;

-- ---------- Salas abiertas de ejemplo (sin dueño real: owner_id NULL) ----------
insert into public.salas (id, tipo, nombre, sub, compartida, descripcion, etiqueta, capacidad, privado, created_at) values
  ('a0000000-0000-4000-8000-0000000000a1', 'grupo', 'Mateada y charla',   'Sala abierta',            true,
     'Un rincón tranquilo para hablar de la semana, mates incluidos.', null, null, false, now() - interval '6 hours'),
  ('a0000000-0000-4000-8000-0000000000a2', 'grupo', 'Aullidos del finde', 'Sala abierta',            true,
     'Para coordinar ladridos y aullidos grupales (cánidos).', 'Cánidos', 12, false, now() - interval '30 hours'),
  ('a0000000-0000-4000-8000-0000000000a3', 'grupo', 'Reservada +18',      'Sala privada Modo Patita', true,
     'Sala privada del Modo Patita.', null, null, true, now() - interval '12 hours')
on conflict (id) do nothing;

insert into public.sala_especies (sala_id, especie_id)
select 'a0000000-0000-4000-8000-0000000000a2'::uuid, e.id
from public.especies e where e.nombre in ('Lobo', 'Perro', 'Coyote', 'Zorro')
on conflict do nothing;

insert into public.mensajes (id, sala_id, autor_id, autor_nombre, texto)
values
  ('a1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-0000000000a1', null, 'Nahuel', '¡Pasen, hay mate para todos!'),
  ('a1000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-0000000000a2', null, 'Ro',     'Este sábado salimos a aullar en el parque, ¿quién viene?'),
  ('a1000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-0000000000a3', null, 'Dani',   'Bienvenidos, acá nos cuidamos entre todos.')
on conflict (id) do nothing;

-- ---------- Encuentros virtuales de ejemplo ----------
insert into public.virtuales (id, creador_nombre, titulo, modalidad, cuando, privado, created_at) values
  ('b0000000-0000-4000-8000-000000000001', 'Nahuel', 'Ladridos a la luna',     'Manada / Amigos', 'Sábado 22:00',   false, now() - interval '5 hours'),
  ('b0000000-0000-4000-8000-000000000002', 'Ro',     'Cita bajo las estrellas', 'Amoroso',         'Viernes 21:30',  false, now() - interval '9 hours'),
  ('b0000000-0000-4000-8000-000000000003', 'Bruno',  'Siesta colectiva',        'Manada / Amigos', 'Domingo 16:00',  false, now() - interval '20 hours'),
  ('b0000000-0000-4000-8000-000000000004', 'Dani',   'Reunión reservada +18',   'Manada / Amigos', 'Sábado 23:30',   true,  now() - interval '7 hours')
on conflict (id) do nothing;

insert into public.virtual_actividades (virtual_id, actividad) values
  ('b0000000-0000-4000-8000-000000000001', 'Ladridos'),
  ('b0000000-0000-4000-8000-000000000002', 'Caminatas'),
  ('b0000000-0000-4000-8000-000000000002', 'Comer'),
  ('b0000000-0000-4000-8000-000000000003', 'Dormir'),
  ('b0000000-0000-4000-8000-000000000004', 'Comer')
on conflict do nothing;

-- ---------- Encuentros presenciales de ejemplo ----------
insert into public.presenciales (id, creador_nombre, titulo, lugar, ciudad, fecha, hora, privado, created_at) values
  ('c0000000-0000-4000-8000-000000000001', 'Aldana', 'Therian Walk en el bosque', 'Bosques de Palermo, entrada principal', 'Buenos Aires', '2026-12-12', '10:00', false, now() - interval '3 hours'),
  ('c0000000-0000-4000-8000-000000000002', 'Nahuel', 'Mateada de manada',         'Plaza Moreno',                         'La Plata',     '2026-12-19', '17:00', false, now() - interval '26 hours'),
  ('c0000000-0000-4000-8000-000000000003', 'Eze',    'Encuentro reservado +18',   'Lugar a coordinar por chat',           'Buenos Aires', '2026-12-20', '22:00', true,  now() - interval '11 hours')
on conflict (id) do nothing;

-- ---------- Alertas de therians perdidos de ejemplo ----------
insert into public.alertas_perdidos (id, creador_nombre, nombre, descripcion, zona, recompensa, estado, reporta_rol, privado, created_at) values
  ('d0000000-0000-4000-8000-000000000001', 'Maru',   'Copito',
     'Therian conejo, orejas blancas largas y collar celeste. Es tímido, se asusta con los ruidos.',
     'Parque Centenario, Buenos Aires', '$50.000 y un abrazo enorme', 'Perdido',    'Dueño', false, now() - interval '2 hours'),
  ('d0000000-0000-4000-8000-000000000002', 'Nahuel', 'Trueno',
     'Therian lobo gris, cola de peluche y arnés negro. Responde cuando le aúllan.',
     'Plaza Moreno, La Plata', 'Sin recompensa, solo agradecimiento', 'Avistado',   'Amigo', false, now() - interval '15 hours'),
  ('d0000000-0000-4000-8000-000000000003', 'Ro',     'Pluma',
     'Therian búho, capa marrón y anteojos redondos. Apareció en la terminal.',
     'Terminal de Córdoba', '$20.000', 'Encontrado', 'Dueño', false, now() - interval '30 hours'),
  ('d0000000-0000-4000-8000-000000000004', 'Dani',   'Sombra',
     'Therian pantera, atuendo reservado +18. Se fue de una reunión privada sin avisar.',
     'Zona sur, Buenos Aires', 'A convenir en privado', 'Perdido',    'Amigo', true,  now() - interval '4 hours')
on conflict (id) do nothing;

insert into public.alerta_comentarios (id, alerta_id, autor_nombre, texto, created_at)
values ('e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', 'Aldana',
        'Creo que lo vi cerca de la estación Medrano, con el collar celeste.', now() - interval '40 minutes')
on conflict (id) do nothing;

-- Los triggers generaron avisos de «nuevo encuentro/sala» al sembrar: se limpian.
delete from public.notificaciones;

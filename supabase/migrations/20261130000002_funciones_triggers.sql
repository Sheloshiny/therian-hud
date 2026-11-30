-- =====================================================================
-- Therian Hub · Migración 2/3 · Lógica de negocio en la base
-- =====================================================================
-- Equivalencias con el front:
--   ProxySeguridadComunidad  -> funciones RPC (reglas duras: therian, +18, admin)
--   AdaptadorFiltroPersistente -> _palabra_ofensiva / _moderar
--   MotorEventosComunidad (Observer) -> triggers trg_notif_* y _notificar
-- Todas las RPC devuelven jsonb con la misma forma que Resultado<T> del front:
--   { "ok": true,  "valor": ... }   |   { "ok": false, "motivo": "..." }
-- Las RPC no lanzan excepciones por flujos esperables: así, cuando el filtro
-- bloquea un texto, el cartel «Therianfóbico» y la auditoría SÍ se persisten.
-- =====================================================================

-- ---------- Resultado explícito ----------
create or replace function public._ok(valor jsonb default null)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('ok', true, 'valor', valor)
$$;

create or replace function public._fallo(motivo text)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('ok', false, 'motivo', motivo)
$$;

create or replace function public._fallo_moderacion()
returns jsonb language sql immutable set search_path = '' as $$
  select public._fallo('Bloqueado: detectamos lenguaje agresivo. Se te asignó el cartel público «Therianfóbico».')
$$;

-- ---------- Helpers de permisos (también los usan las políticas RLS) ----------
create or replace function public.edad_de(uid uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select extract(year from age(current_date, pp.birth_date))::integer
  from public.perfiles_privados pp
  where pp.user_id = uid
$$;

create or replace function public.es_admin(uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.rol = 'admin' from public.profiles p where p.id = uid), false)
$$;

create or replace function public.es_therian(uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.es_therian from public.profiles p where p.id = uid), false)
$$;

-- Modo Patita efectivo: activado Y mayor de 18 (la edad sale siempre de birth_date).
create or replace function public.patita_activa(uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select pp.patita and coalesce(public.edad_de(uid), 0) >= 18
       from public.perfiles_privados pp where pp.user_id = uid),
    false)
$$;

create or replace function public.es_miembro_sala(sala uuid, uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.sala_miembros m where m.sala_id = sala and m.user_id = uid)
$$;

-- ---------- Filtro anti-insultos (REQ-09) ----------
-- Misma normalización que `normalizar` del front: sin tildes, minúsculas, solo [a-zñ0-9 ].
create or replace function public.normalizar_texto(t text)
returns text language sql stable set search_path = '' as $$
  select btrim(regexp_replace(
           regexp_replace(
             lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(t, ''))),
             '[^a-zñ0-9 ]', ' ', 'g'),
           '\s+', ' ', 'g'))
$$;

-- Devuelve la palabra prohibida que aparece en el texto (o NULL si está limpio).
create or replace function public._palabra_ofensiva(p_texto text)
returns text language sql stable security definer set search_path = '' as $$
  select pp.palabra
  from public.palabras_prohibidas pp
  where public.normalizar_texto(pp.palabra) <> ''
    and (' ' || public.normalizar_texto(p_texto) || ' ') like ('% ' || public.normalizar_texto(pp.palabra) || ' %')
  limit 1
$$;

-- Si el texto es ofensivo: marca «Therianfóbico», deja auditoría y notifica. Devuelve true.
create or replace function public._moderar(p_autor uuid, p_texto text, p_contexto text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_nombre text;
begin
  if public._palabra_ofensiva(p_texto) is null then
    return false;
  end if;

  select p.nombre into v_nombre from public.profiles p where p.id = p_autor;
  update public.profiles set fobico = true where id = p_autor;
  insert into public.auditoria (autor_id, autor_nombre, contexto, extracto)
  values (p_autor, coalesce(v_nombre, 'Desconocido'), p_contexto, left(p_texto, 80));
  perform public._notificar('usuario', p_autor, 'moderacion',
    'Tu mensaje fue bloqueado y se te asignó el cartel «Therianfóbico»');
  perform public._notificar('admins', null, 'moderacion',
    coalesce(v_nombre, 'Alguien') || ' fue marcado como Therianfóbico (' || p_contexto || ')');
  return true;
end $$;

-- ---------- Notificaciones ----------
create or replace function public._notificar(
  p_audiencia public.audiencia_notif,
  p_usuario uuid,
  p_tipo public.tipo_notificacion,
  p_texto text,
  p_excluir uuid default null,
  p_solo_therian boolean default false,
  p_solo_privado boolean default false
) returns void language sql security definer set search_path = '' as $$
  insert into public.notificaciones (audiencia, usuario_id, excluir_id, solo_therian, solo_privado, tipo, texto)
  values (p_audiencia, p_usuario, p_excluir, p_solo_therian, p_solo_privado, p_tipo, p_texto)
$$;

-- Misma regla que notificacionVisiblePara() del front. Mantener sincronizada con la política RLS.
create or replace function public._notificacion_visible(n public.notificaciones, uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select case n.audiencia
    when 'usuario' then n.usuario_id = uid
    when 'admins'  then public.es_admin(uid)
    else n.excluir_id is distinct from uid
         and (not n.solo_therian or public.es_therian(uid))
         and (not n.solo_privado or public.patita_activa(uid))
  end
$$;

-- ---------- Triggers (Observer del lado del servidor) ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_updated    before update on public.profiles          for each row execute function public.set_updated_at();
create trigger alertas_updated     before update on public.alertas_perdidos  for each row execute function public.set_updated_at();
create trigger rsvp_updated        before update on public.presencial_rsvp   for each row execute function public.set_updated_at();

-- «Nuevo encuentro disponible» (virtual o presencial): llega a todos los therians en tiempo real.
create or replace function public.trg_notif_encuentro()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public._notificar('todos', null, 'encuentro',
    'Nuevo encuentro disponible: ' || new.titulo, new.creador_id, true, new.privado);
  return new;
end $$;

create trigger virtuales_notif    after insert on public.virtuales    for each row execute function public.trg_notif_encuentro();
create trigger presenciales_notif after insert on public.presenciales for each row execute function public.trg_notif_encuentro();

create or replace function public.trg_notif_sala()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public._notificar('todos', null, 'encuentro',
    'Nueva sala disponible: ' || new.nombre, new.owner_id, true, new.privado);
  return new;
end $$;

create trigger salas_notif after insert on public.salas
  for each row when (new.compartida) execute function public.trg_notif_sala();

create or replace function public.trg_notif_rsvp()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_p public.presenciales;
  v_nombre text;
begin
  select * into v_p from public.presenciales where id = new.presencial_id;
  if v_p.creador_id is null or v_p.creador_id = new.user_id then
    return new;
  end if;
  select p.nombre into v_nombre from public.profiles p where p.id = new.user_id;
  perform public._notificar('usuario', v_p.creador_id, 'rsvp',
    coalesce(v_nombre, 'Alguien') || ' ' ||
    case new.respuesta
      when 'asistire' then 'va a asistir'
      when 'tal-vez'  then 'quizás asista'
      else 'no puede asistir'
    end || ' a «' || v_p.titulo || '»');
  return new;
end $$;

create trigger rsvp_notif_ins after insert on public.presencial_rsvp
  for each row execute function public.trg_notif_rsvp();
create trigger rsvp_notif_upd after update of respuesta on public.presencial_rsvp
  for each row when (old.respuesta is distinct from new.respuesta) execute function public.trg_notif_rsvp();

create or replace function public.trg_notif_comentario()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_a public.alertas_perdidos;
begin
  select * into v_a from public.alertas_perdidos where id = new.alerta_id;
  if v_a.creador_id is null or v_a.creador_id = new.autor_id then
    return new;
  end if;
  perform public._notificar('usuario', v_a.creador_id, 'perdido',
    new.autor_nombre || ' comentó en la alerta de ' || v_a.nombre);
  return new;
end $$;

create trigger comentarios_notif after insert on public.alerta_comentarios
  for each row execute function public.trg_notif_comentario();

create or replace function public.trg_notif_reporte()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public._notificar('admins', null, 'moderacion',
    new.autor_nombre || ' reportó un problema (' || new.categoria::text || ')');
  return new;
end $$;

create trigger reportes_notif after insert on public.reportes
  for each row execute function public.trg_notif_reporte();

-- Mensaje nuevo en un chat 1 a 1 (de una persona real): avisa a la otra parte.
create or replace function public.trg_notif_mensaje()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.autor_id is null then
    return new;
  end if;
  insert into public.notificaciones (audiencia, usuario_id, tipo, texto)
  select 'usuario'::public.audiencia_notif, m.user_id, 'mensaje'::public.tipo_notificacion,
         new.autor_nombre || ' te escribió un mensaje'
  from public.sala_miembros m
  join public.salas s on s.id = m.sala_id
  where m.sala_id = new.sala_id
    and s.tipo = '1a1'
    and m.user_id <> new.autor_id;
  return new;
end $$;

create trigger mensajes_notif after insert on public.mensajes
  for each row execute function public.trg_notif_mensaje();

-- ---------- Alta de usuario: Auth -> profiles ----------
-- El front manda estos datos en options.data de supabase.auth.signUp():
--   { nombre, birth_date: 'YYYY-MM-DD', es_therian, novedades, acepto_terminos, ciudad }
-- El rol NUNCA se toma de ahí: todos entran como 'user' (el admin se asigna a mano).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  m        jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_nombre text;
  v_nac    date;
  v_ciudad text := coalesce(nullif(m->>'ciudad', ''), 'Buenos Aires');
begin
  v_nombre := left(coalesce(
    nullif(btrim(coalesce(m->>'nombre', m->>'full_name', m->>'name', '')), ''),
    split_part(coalesce(new.email, 'therian'), '@', 1)), 40);

  if nullif(m->>'birth_date', '') is not null then
    begin
      v_nac := (m->>'birth_date')::date;
    exception when others then
      raise exception 'La fecha de nacimiento no es válida.';
    end;
    if extract(year from age(current_date, v_nac)) < 13 then
      raise exception 'Necesitás tener al menos 13 años para sumarte.';
    end if;
  end if;

  if not exists (select 1 from public.ciudades c where c.nombre = v_ciudad) then
    v_ciudad := 'Buenos Aires';
  end if;

  insert into public.profiles (id, nombre, es_therian, ciudad)
  values (new.id, v_nombre, coalesce((m->>'es_therian')::boolean, false), v_ciudad);

  insert into public.perfiles_privados (user_id, birth_date, novedades, acepto_terminos_at)
  values (new.id, v_nac, coalesce((m->>'novedades')::boolean, false),
          case when coalesce((m->>'acepto_terminos')::boolean, false) then now() end);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- RPC · Salas y chat
-- =====================================================================

create or replace function public.crear_sala(
  p_nombre      text,
  p_descripcion text    default null,
  p_especies    text[]  default '{}',
  p_etiqueta    text    default null,
  p_capacidad   integer default null,
  p_privado     boolean default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid     uuid := auth.uid();
  v_nombre  text;
  v_edad    integer;
  v_privado boolean;
  v_id      uuid;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  select p.nombre into v_nombre from public.profiles p where p.id = v_uid;
  if v_nombre is null then return public._fallo('Tu perfil todavía no está listo.'); end if;
  if not public.es_therian(v_uid) then
    return public._fallo('Las salas y encuentros de manada son exclusivos para therians. Tu chat 1 a 1 sigue disponible.');
  end if;
  if btrim(coalesce(p_nombre, '')) = '' then return public._fallo('Poné un nombre para la sala.'); end if;
  if char_length(btrim(p_nombre)) > 40 then return public._fallo('El nombre puede tener hasta 40 caracteres.'); end if;

  v_edad := coalesce(public.edad_de(v_uid), 0);
  if coalesce(p_privado, false) and v_edad < 18 then
    return public._fallo('Las salas privadas del Modo Patita son solo para mayores de 18.');
  end if;
  if public._moderar(v_uid, concat_ws(' ', p_nombre, p_descripcion, p_etiqueta), 'publicacion') then
    return public._fallo_moderacion();
  end if;

  v_privado := v_edad >= 18 and coalesce(p_privado, public.patita_activa(v_uid));

  insert into public.salas (tipo, nombre, sub, owner_id, compartida, descripcion, etiqueta, capacidad, privado)
  values ('grupo', btrim(p_nombre),
          case when v_privado then 'Sala privada Modo Patita' else 'Sala abierta' end,
          v_uid, true,
          nullif(btrim(coalesce(p_descripcion, '')), ''),
          nullif(btrim(coalesce(p_etiqueta, '')), ''),
          case when p_capacidad > 0 then p_capacidad end,
          v_privado)
  returning id into v_id;

  -- Las especies que no existen en el catálogo se ignoran.
  insert into public.sala_especies (sala_id, especie_id)
  select v_id, e.id from public.especies e where e.nombre = any (coalesce(p_especies, '{}'));

  insert into public.sala_miembros (sala_id, user_id) values (v_id, v_uid);
  insert into public.mensajes (sala_id, autor_id, autor_nombre, texto)
  values (v_id, v_uid, v_nombre, v_nombre || ' creó la sala. ¡Bienvenidos!');

  return public._ok(to_jsonb(v_id));
end $$;

create or replace function public.alternar_sala(p_sala uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_s     public.salas;
  v_edad  integer;
  v_n     integer;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  if not public.es_therian(v_uid) then
    return public._fallo('Las salas y encuentros de manada son exclusivos para therians. Tu chat 1 a 1 sigue disponible.');
  end if;

  select * into v_s from public.salas s where s.id = p_sala and s.compartida;
  if not found then return public._fallo('La sala ya no existe.'); end if;

  if public.es_miembro_sala(p_sala, v_uid) then
    delete from public.sala_miembros where sala_id = p_sala and user_id = v_uid;
    return public._ok();
  end if;

  -- Restricción por especie: alguno de tus therians debe coincidir.
  if exists (select 1 from public.sala_especies se where se.sala_id = p_sala)
     and not exists (
       select 1
       from public.sala_especies se
       join public.therian_especies te on te.especie_id = se.especie_id
       join public.therians t on t.id = te.therian_id
       where se.sala_id = p_sala and t.owner_id = v_uid)
  then
    return public._fallo('Esta sala es para: ' || (
      select string_agg(e.nombre, ', ' order by e.nombre)
      from public.sala_especies se join public.especies e on e.id = se.especie_id
      where se.sala_id = p_sala) || '.');
  end if;

  select count(*) into v_n from public.sala_miembros where sala_id = p_sala;
  if v_s.capacidad is not null and v_n >= v_s.capacidad then
    return public._fallo('La sala está completa.');
  end if;

  v_edad := coalesce(public.edad_de(v_uid), 0);
  if v_s.privado and v_edad < 18 then
    return public._fallo('Bloqueado: tenés que ser mayor de 18 años para entrar a salas del Modo Patita.');
  end if;

  insert into public.sala_miembros (sala_id, user_id) values (p_sala, v_uid) on conflict do nothing;
  return public._ok();
end $$;

create or replace function public.enviar_mensaje(p_sala uuid, p_texto text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid    uuid := auth.uid();
  v_nombre text;
  v_tipo   public.tipo_sala;
  v_t      text := btrim(coalesce(p_texto, ''));
  v_id     uuid;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  if v_t = '' then return public._fallo('Escribí un mensaje.'); end if;
  if char_length(v_t) > 2000 then return public._fallo('El mensaje puede tener hasta 2000 caracteres.'); end if;

  select s.tipo into v_tipo
  from public.salas s
  where s.id = p_sala and public.es_miembro_sala(s.id, v_uid);
  if v_tipo is null then return public._fallo('La conversación no existe.'); end if;

  -- Proxy: los No-Therian no entran a chats grupales; el 1 a 1 queda libre.
  if v_tipo = 'grupo' and not public.es_therian(v_uid) then
    return public._fallo('Las salas y encuentros de manada son exclusivos para therians. Tu chat 1 a 1 sigue disponible.');
  end if;

  if public._moderar(v_uid, v_t, 'chat') then return public._fallo_moderacion(); end if;

  select p.nombre into v_nombre from public.profiles p where p.id = v_uid;
  insert into public.mensajes (sala_id, autor_id, autor_nombre, texto)
  values (p_sala, v_uid, v_nombre, v_t)
  returning id into v_id;
  return public._ok(to_jsonb(v_id));
end $$;

-- =====================================================================
-- RPC · Encuentros
-- =====================================================================

create or replace function public.crear_encuentro_virtual(
  p_titulo      text,
  p_cuando      text,
  p_modalidad   public.modalidad_virtual,
  p_actividades text[],
  p_descripcion text    default null,
  p_especies    text[]  default '{}',
  p_etiqueta    text    default null,
  p_capacidad   integer default null,
  p_privado     boolean default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid     uuid := auth.uid();
  v_nombre  text;
  v_edad    integer;
  v_privado boolean;
  v_id      uuid;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  select p.nombre into v_nombre from public.profiles p where p.id = v_uid;
  if v_nombre is null then return public._fallo('Tu perfil todavía no está listo.'); end if;
  if not public.es_therian(v_uid) then
    return public._fallo('Los encuentros virtuales y de manada son solo para therians.');
  end if;
  if btrim(coalesce(p_titulo, '')) = '' or btrim(coalesce(p_cuando, '')) = '' then
    return public._fallo('Poné un título y cuándo es.');
  end if;
  v_edad := coalesce(public.edad_de(v_uid), 0);
  if coalesce(p_privado, false) and v_edad < 18 then
    return public._fallo('Los encuentros privados del Modo Patita son solo para mayores de 18.');
  end if;
  if not exists (select 1 from public.actividades a where a.nombre = any (coalesce(p_actividades, '{}'))) then
    return public._fallo('Elegí al menos una actividad.');
  end if;
  if public._moderar(v_uid, concat_ws(' ', p_titulo, p_cuando, p_descripcion, p_etiqueta), 'publicacion') then
    return public._fallo_moderacion();
  end if;

  v_privado := v_edad >= 18 and coalesce(p_privado, public.patita_activa(v_uid));

  insert into public.virtuales (creador_id, creador_nombre, titulo, modalidad, cuando, descripcion, etiqueta, capacidad, privado)
  values (v_uid, v_nombre, btrim(p_titulo), p_modalidad, btrim(p_cuando),
          nullif(btrim(coalesce(p_descripcion, '')), ''),
          nullif(btrim(coalesce(p_etiqueta, '')), ''),
          case when p_capacidad > 0 then p_capacidad end,
          v_privado)
  returning id into v_id;

  insert into public.virtual_actividades (virtual_id, actividad)
  select v_id, a.nombre from public.actividades a where a.nombre = any (p_actividades);
  insert into public.virtual_especies (virtual_id, especie_id)
  select v_id, e.id from public.especies e where e.nombre = any (coalesce(p_especies, '{}'));
  insert into public.virtual_miembros (virtual_id, user_id) values (v_id, v_uid);

  return public._ok(to_jsonb(v_id));
end $$;

create or replace function public.crear_encuentro_presencial(
  p_titulo      text,
  p_lugar       text,
  p_ciudad      text,
  p_fecha       date,
  p_hora        time,
  p_descripcion text    default null,
  p_especies    text[]  default '{}',
  p_etiqueta    text    default null,
  p_capacidad   integer default null,
  p_privado     boolean default null,
  p_sala_id     uuid    default null     -- si viene, se publica la tarjeta en ese chat (REQ-04)
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid     uuid := auth.uid();
  v_nombre  text;
  v_edad    integer;
  v_privado boolean;
  v_id      uuid;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  select p.nombre into v_nombre from public.profiles p where p.id = v_uid;
  if v_nombre is null then return public._fallo('Tu perfil todavía no está listo.'); end if;
  if not public.es_therian(v_uid) then
    return public._fallo('Los encuentros virtuales y de manada son solo para therians.');
  end if;
  if btrim(coalesce(p_titulo, '')) = '' or btrim(coalesce(p_lugar, '')) = '' or p_fecha is null or p_hora is null then
    return public._fallo('Completá título, lugar, fecha y hora.');
  end if;
  if not exists (select 1 from public.ciudades c where c.nombre = p_ciudad) then
    return public._fallo('Elegí una ciudad de la lista.');
  end if;
  v_edad := coalesce(public.edad_de(v_uid), 0);
  if coalesce(p_privado, false) and v_edad < 18 then
    return public._fallo('Los encuentros privados del Modo Patita son solo para mayores de 18.');
  end if;
  if public._moderar(v_uid, concat_ws(' ', p_titulo, p_lugar, p_descripcion, p_etiqueta), 'publicacion') then
    return public._fallo_moderacion();
  end if;

  v_privado := v_edad >= 18 and coalesce(p_privado, public.patita_activa(v_uid));

  insert into public.presenciales (creador_id, creador_nombre, titulo, lugar, ciudad, fecha, hora, descripcion, etiqueta, capacidad, privado)
  values (v_uid, v_nombre, btrim(p_titulo), btrim(p_lugar), p_ciudad, p_fecha, p_hora,
          nullif(btrim(coalesce(p_descripcion, '')), ''),
          nullif(btrim(coalesce(p_etiqueta, '')), ''),
          case when p_capacidad > 0 then p_capacidad end,
          v_privado)
  returning id into v_id;

  insert into public.presencial_especies (presencial_id, especie_id)
  select v_id, e.id from public.especies e where e.nombre = any (coalesce(p_especies, '{}'));
  -- El creador queda como «Asistiré». El trigger no se autonotifica.
  insert into public.presencial_rsvp (presencial_id, user_id, respuesta) values (v_id, v_uid, 'asistire');

  if p_sala_id is not null and public.es_miembro_sala(p_sala_id, v_uid) then
    insert into public.mensajes (sala_id, autor_id, autor_nombre, texto, presencial_id)
    values (p_sala_id, v_uid, v_nombre, '', v_id);
  end if;

  return public._ok(to_jsonb(v_id));
end $$;

create or replace function public.alternar_virtual(p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_v   public.virtuales;
  v_n   integer;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  if not public.es_therian(v_uid) then
    return public._fallo('Los encuentros virtuales y de manada son solo para therians.');
  end if;

  select * into v_v from public.virtuales v where v.id = p_id;
  if not found or (v_v.privado and not (public.patita_activa(v_uid) or public.es_admin(v_uid))) then
    return public._fallo('El encuentro ya no existe.');
  end if;

  if exists (select 1 from public.virtual_miembros m where m.virtual_id = p_id and m.user_id = v_uid) then
    delete from public.virtual_miembros where virtual_id = p_id and user_id = v_uid;
    return public._ok();
  end if;

  if exists (select 1 from public.virtual_especies ve where ve.virtual_id = p_id)
     and not exists (
       select 1
       from public.virtual_especies ve
       join public.therian_especies te on te.especie_id = ve.especie_id
       join public.therians t on t.id = te.therian_id
       where ve.virtual_id = p_id and t.owner_id = v_uid)
  then
    return public._fallo('Este encuentro es para: ' || (
      select string_agg(e.nombre, ', ' order by e.nombre)
      from public.virtual_especies ve join public.especies e on e.id = ve.especie_id
      where ve.virtual_id = p_id) || '.');
  end if;

  select count(*) into v_n from public.virtual_miembros where virtual_id = p_id;
  if v_v.capacidad is not null and v_n >= v_v.capacidad then
    return public._fallo('El encuentro está completo.');
  end if;

  insert into public.virtual_miembros (virtual_id, user_id) values (p_id, v_uid) on conflict do nothing;
  return public._ok();
end $$;

create or replace function public.responder_rsvp(p_id uuid, p_resp public.respuesta_rsvp)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_p   public.presenciales;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  if not public.es_therian(v_uid) then
    return public._fallo('Los encuentros virtuales y de manada son solo para therians.');
  end if;

  select * into v_p from public.presenciales p where p.id = p_id;
  if not found or (v_p.privado and not (public.patita_activa(v_uid) or public.es_admin(v_uid))) then
    return public._fallo('El encuentro ya no existe.');
  end if;

  insert into public.presencial_rsvp (presencial_id, user_id, respuesta)
  values (p_id, v_uid, p_resp)
  on conflict (presencial_id, user_id) do update set respuesta = excluded.respuesta;
  return public._ok();
end $$;

-- =====================================================================
-- RPC · Alertas de therians perdidos
-- =====================================================================

create or replace function public.publicar_alerta(
  p_nombre      text,
  p_descripcion text,
  p_zona        text,
  p_recompensa  text                 default '',
  p_reporta_rol public.rol_reporta   default 'Dueño',
  p_estado      public.estado_perdido default 'Perdido'
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid    uuid := auth.uid();
  v_nombre text;
  v_id     uuid;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  select p.nombre into v_nombre from public.profiles p where p.id = v_uid;
  if v_nombre is null then return public._fallo('Tu perfil todavía no está listo.'); end if;
  if btrim(coalesce(p_nombre, '')) = '' or btrim(coalesce(p_descripcion, '')) = '' or btrim(coalesce(p_zona, '')) = '' then
    return public._fallo('Completá nombre, descripción y última zona vista.');
  end if;
  if public._moderar(v_uid, concat_ws(' ', p_nombre, p_descripcion, p_zona, p_recompensa), 'perdido') then
    return public._fallo_moderacion();
  end if;

  insert into public.alertas_perdidos (creador_id, creador_nombre, nombre, descripcion, zona, recompensa, estado, reporta_rol, privado)
  values (v_uid, v_nombre, btrim(p_nombre), btrim(p_descripcion), btrim(p_zona), btrim(coalesce(p_recompensa, '')),
          p_estado, p_reporta_rol, public.patita_activa(v_uid))
  returning id into v_id;
  return public._ok(to_jsonb(v_id));
end $$;

create or replace function public.cambiar_estado_alerta(p_id uuid, p_estado public.estado_perdido)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_a   public.alertas_perdidos;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  select * into v_a from public.alertas_perdidos a where a.id = p_id;
  if not found then return public._fallo('La alerta ya no existe.'); end if;
  if v_a.creador_id is distinct from v_uid and not public.es_admin(v_uid) then
    return public._fallo('Solo quien publicó la alerta puede cambiar su estado.');
  end if;
  update public.alertas_perdidos set estado = p_estado where id = p_id;
  return public._ok();
end $$;

create or replace function public.comentar_alerta(p_id uuid, p_texto text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid    uuid := auth.uid();
  v_nombre text;
  v_a      public.alertas_perdidos;
  v_t      text := btrim(coalesce(p_texto, ''));
  v_id     uuid;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  if v_t = '' then return public._fallo('Escribí un comentario.'); end if;
  if char_length(v_t) > 1000 then return public._fallo('El comentario puede tener hasta 1000 caracteres.'); end if;

  select * into v_a from public.alertas_perdidos a where a.id = p_id;
  if not found or (v_a.privado and not (public.patita_activa(v_uid) or public.es_admin(v_uid))) then
    return public._fallo('La alerta ya no existe.');
  end if;
  if public._moderar(v_uid, v_t, 'perdido') then return public._fallo_moderacion(); end if;

  select p.nombre into v_nombre from public.profiles p where p.id = v_uid;
  insert into public.alerta_comentarios (alerta_id, autor_id, autor_nombre, texto)
  values (p_id, v_uid, v_nombre, v_t)
  returning id into v_id;
  return public._ok(to_jsonb(v_id));
end $$;

-- «Contactar»: abre (o reutiliza) un chat 1 a 1 con quien publicó la alerta. Libre para No-Therian.
create or replace function public.contactar_alerta(p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid    uuid := auth.uid();
  v_nombre text;
  v_a      public.alertas_perdidos;
  v_clave  text;
  v_sala   uuid;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  select p.nombre into v_nombre from public.profiles p where p.id = v_uid;

  select * into v_a from public.alertas_perdidos a where a.id = p_id;
  if not found or (v_a.privado and not (public.patita_activa(v_uid) or public.es_admin(v_uid))) then
    return public._fallo('La alerta ya no existe.');
  end if;
  if v_a.creador_id = v_uid then return public._fallo('Es tu propia alerta.'); end if;

  v_clave := 'p:' || p_id::text || ':' || v_uid::text;
  select s.id into v_sala from public.salas s where s.clave = v_clave;
  if v_sala is not null then return public._ok(to_jsonb(v_sala)); end if;

  -- La sala se rotula para quien contacta; en el front, un 1 a 1 con dos miembros
  -- debe mostrar el nombre de «la otra persona» (ver README).
  insert into public.salas (clave, tipo, nombre, sub, owner_id, alerta_id)
  values (v_clave, '1a1', v_a.creador_nombre, 'Alerta · ' || v_a.nombre, v_uid, p_id)
  returning id into v_sala;

  insert into public.sala_miembros (sala_id, user_id) values (v_sala, v_uid);
  -- El saludo se inserta ANTES de sumar a quien publicó, para no duplicar su aviso de «mensaje».
  insert into public.mensajes (sala_id, autor_id, autor_nombre, texto)
  values (v_sala, v_uid, v_nombre, 'Hola, te escribo por la alerta de ' || v_a.nombre || '. ¿Necesitás ayuda?');

  if v_a.creador_id is not null then
    insert into public.sala_miembros (sala_id, user_id) values (v_sala, v_a.creador_id) on conflict do nothing;
    perform public._notificar('usuario', v_a.creador_id, 'perdido',
      v_nombre || ' quiere contactarte por ' || v_a.nombre);
  end if;
  return public._ok(to_jsonb(v_sala));
end $$;

-- =====================================================================
-- RPC · Descubrir
-- =====================================================================

create or replace function public.hacer_match(p_perfil text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_p     public.perfiles_descubrir;
  v_clave text;
  v_sala  uuid;
  v_sub   text;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;

  select * into v_p from public.perfiles_descubrir d where d.id = p_perfil;
  if not found
     or v_p.usuario_id = v_uid
     or (v_p.privado and not public.patita_activa(v_uid)) then
    return public._fallo('Ese perfil ya no está disponible.');
  end if;

  insert into public.descubrir_acciones (user_id, perfil_id, accion)
  values (v_uid, p_perfil, 'aceptado')
  on conflict (user_id, perfil_id) do update set accion = 'aceptado', created_at = now();

  v_clave := 'm:' || p_perfil || ':' || v_uid::text;
  select s.id into v_sala from public.salas s where s.clave = v_clave;
  if v_sala is not null then return public._ok(to_jsonb(v_sala)); end if;

  v_sub := 'Match · ' || case
    when v_p.es_therian then coalesce((
      select string_agg(e.nombre, ' + ' order by e.nombre)
      from public.perfil_descubrir_especies pe join public.especies e on e.id = pe.especie_id
      where pe.perfil_id = v_p.id), 'Therian')
    else 'No-Therian' end;

  insert into public.salas (clave, tipo, nombre, sub, owner_id, perfil_id)
  values (v_clave, '1a1', v_p.nombre, v_sub, v_uid, v_p.id)
  returning id into v_sala;

  insert into public.sala_miembros (sala_id, user_id) values (v_sala, v_uid);
  if v_p.usuario_id is not null then
    insert into public.sala_miembros (sala_id, user_id) values (v_sala, v_p.usuario_id) on conflict do nothing;
  end if;
  insert into public.mensajes (sala_id, autor_id, autor_nombre, texto)
  values (v_sala, null, v_p.nombre, '¡Hicimos match! Contame un poco de vos.');

  perform public._notificar('usuario', v_uid, 'match', '¡Hiciste match con ' || v_p.nombre || '!');
  return public._ok(to_jsonb(v_sala));
end $$;

create or replace function public.descartar_perfil(p_perfil text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  if not exists (select 1 from public.perfiles_descubrir d where d.id = p_perfil) then
    return public._fallo('Ese perfil ya no está disponible.');
  end if;
  insert into public.descubrir_acciones (user_id, perfil_id, accion)
  values (v_uid, p_perfil, 'descartado')
  on conflict (user_id, perfil_id) do update set accion = 'descartado', created_at = now();
  return public._ok();
end $$;

-- =====================================================================
-- RPC · Cuenta, moderación y soporte
-- =====================================================================

create or replace function public.activar_patita(p_activo boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  if p_activo and coalesce(public.edad_de(v_uid), 0) < 18 then
    return public._fallo('Bloqueado: tenés que ser mayor de 18 años para usar el modo Patita.');
  end if;
  update public.perfiles_privados set patita = p_activo where user_id = v_uid;
  if not found then return public._fallo('Tu perfil todavía no está listo.'); end if;
  return public._ok();
end $$;

create or replace function public.quitar_etiqueta_therianfobico(p_objetivo uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_admin text;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  if not public.es_admin(v_uid) then return public._fallo('Esta acción es exclusiva del rol Administrador.'); end if;

  update public.profiles set fobico = false where id = p_objetivo;
  if not found then return public._fallo('Ese usuario no existe.'); end if;

  select p.nombre into v_admin from public.profiles p where p.id = v_uid;
  perform public._notificar('usuario', p_objetivo, 'moderacion',
    v_admin || ' te quitó el cartel «Therianfóbico»');
  return public._ok();
end $$;

-- Reemplaza el diccionario completo (igual que el front): solo el Administrador.
create or replace function public.actualizar_diccionario(p_palabras text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_admin text;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  if not public.es_admin(v_uid) then return public._fallo('Esta acción es exclusiva del rol Administrador.'); end if;

  delete from public.palabras_prohibidas where true;
  insert into public.palabras_prohibidas (palabra, agregada_por)
  select distinct lower(btrim(x)), v_uid
  from unnest(coalesce(p_palabras, '{}')) as x
  where btrim(x) <> '';

  select p.nombre into v_admin from public.profiles p where p.id = v_uid;
  perform public._notificar('admins', null, 'moderacion',
    v_admin || ' actualizó el diccionario de palabras prohibidas');
  return public._ok();
end $$;

create or replace function public.reportar_problema(p_categoria public.categoria_reporte, p_detalle text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid    uuid := auth.uid();
  v_nombre text;
  v_d      text := btrim(coalesce(p_detalle, ''));
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  if char_length(v_d) < 10 then
    return public._fallo('Contanos un poco más: el detalle necesita al menos 10 caracteres.');
  end if;
  if char_length(v_d) > 600 then return public._fallo('El detalle puede tener hasta 600 caracteres.'); end if;

  select p.nombre into v_nombre from public.profiles p where p.id = v_uid;
  insert into public.reportes (autor_id, autor_nombre, categoria, detalle)
  values (v_uid, v_nombre, p_categoria, v_d);
  return public._ok();
end $$;

create or replace function public.marcar_notificaciones_leidas()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  insert into public.notificaciones_leidas (notificacion_id, user_id)
  select n.id, v_uid
  from public.notificaciones n
  where n.created_at > now() - interval '60 days'
    and public._notificacion_visible(n, v_uid)
  on conflict do nothing;
  return public._ok();
end $$;

-- ---------- Permisos de ejecución ----------
-- Solo usuarios autenticados llaman a las funciones; anon no.
revoke execute on all functions in schema public from public, anon;
grant  execute on all functions in schema public to authenticated;

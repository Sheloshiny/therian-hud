-- =====================================================================
-- PENDIENTES · pegar COMPLETO en Supabase → SQL Editor → Run (re-ejecutable)
-- Orden: migración 4 (hardening), 5 (reiniciar Descubrir), 6 (Storage), 7 (admin_borrar_sala), cuentas_demo.sql (rol admin + fechas) y seed.sql.
-- Generado con scripts/armar-pendientes.sh: no editar a mano.
-- =====================================================================

-- >>>>>>>>>> supabase/migrations/20261130000004_hardening.sql
-- =====================================================================
-- Therian Hub · Migración 4/4 · Endurecimiento (auditoría de seguridad)
-- =====================================================================
-- No edita las migraciones 1-3: las corrige encima, así que es segura de
-- aplicar tanto en una base nueva como en una que ya tenga 1-3.
--
--  1. Catálogos como parte del esquema (el alta de usuarios depende de ellos).
--  2. Funciones internas (_moderar, _notificar, triggers) ya NO son ejecutables
--     desde el cliente; los privilegios por defecto dejan de exponer funciones nuevas.
--  3. Helpers de permisos: solo responden sobre quien consulta (auth.uid()).
--  4. Alta de usuarios: fecha de nacimiento obligatoria con email; errores legibles.
--  5. RPC completar_fecha_nacimiento (cuentas OAuth), una sola vez.
--  6. RPC consistentes con la RLS (Patita, especies), sin carreras de capacidad
--     y con 1 a 1 idempotentes ante doble clic.
--  7. Un 1 a 1 no lo puede borrar uno solo de los participantes.
--  8. Índices en claves foráneas; replica identity vuelve a su valor por defecto.
-- =====================================================================

-- ---------- 1. Catálogos ----------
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

-- ---------- 2. Funciones internas fuera del alcance del cliente ----------
-- Las RPC públicas son `security definer`: llaman a estas funciones con los
-- privilegios de su dueño, así que no necesitan que el cliente pueda ejecutarlas.
do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and (p.proname like '\_%' or p.proname like 'trg\_%'
           or p.proname in ('handle_new_user', 'set_updated_at'))
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;

-- Las funciones que se creen de ahora en adelante NO quedan expuestas por defecto:
-- hay que otorgar `execute` de forma explícita (ver final de este archivo).
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- ---------- 3. Helpers: solo sobre uno mismo ----------
-- Antes cualquiera podía preguntar por el rol, el Modo Patita o la pertenencia
-- a salas de otra persona. Se mantiene la firma (las políticas RLS y las RPC
-- siempre pasan auth.uid()).
-- edad_de() queda como estaba: v_perfiles la usa para mostrar la edad de todos.
create or replace function public.es_admin(uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.rol = 'admin' from public.profiles p
                   where p.id = uid and uid = auth.uid()), false)
$$;

create or replace function public.es_therian(uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.es_therian from public.profiles p
                   where p.id = uid and uid = auth.uid()), false)
$$;

create or replace function public.patita_activa(uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select pp.patita and coalesce(public.edad_de(uid), 0) >= 18
       from public.perfiles_privados pp
      where pp.user_id = uid and uid = auth.uid()),
    false)
$$;

create or replace function public.es_miembro_sala(sala uuid, uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.sala_miembros m
                 where m.sala_id = sala and m.user_id = uid and uid = auth.uid())
$$;

-- ---------- 4. Alta de usuarios ----------
-- * Registro con email: la fecha de nacimiento es obligatoria (mínimo 13 años).
-- * OAuth (Google, X, Facebook...): llega sin fecha; se completa con
--   completar_fecha_nacimiento() y mientras tanto se lo trata como menor de 18.
-- * Los valores inválidos dan un mensaje claro en vez de un error de cast.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  m        jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_prov   text  := coalesce(new.raw_app_meta_data->>'provider', 'email');
  v_nombre text;
  v_nac    date;
  v_ciudad text := coalesce(nullif(m->>'ciudad', ''), 'Buenos Aires');
  v_ther   boolean;
begin
  v_nombre := left(coalesce(
    nullif(btrim(coalesce(m->>'nombre', m->>'full_name', m->>'name', '')), ''),
    split_part(coalesce(new.email, 'therian'), '@', 1)), 40);
  v_nombre := coalesce(nullif(btrim(v_nombre), ''), 'Therian');

  if nullif(m->>'birth_date', '') is null then
    if v_prov = 'email' then
      raise exception 'Ingresá tu fecha de nacimiento para sumarte.';
    end if;
  else
    begin
      v_nac := (m->>'birth_date')::date;
    exception when others then
      raise exception 'La fecha de nacimiento no es válida.';
    end;
    if v_nac > current_date or v_nac < date '1900-01-01' then
      raise exception 'La fecha de nacimiento no es válida.';
    end if;
    if extract(year from age(current_date, v_nac)) < 13 then
      raise exception 'Necesitás tener al menos 13 años para sumarte.';
    end if;
  end if;

  v_ther := case lower(coalesce(m->>'es_therian', 'false'))
              when 'true' then true when 'false' then false else null end;
  if v_ther is null then
    raise exception 'El dato «¿Sos therian?» no es válido.';
  end if;

  if not exists (select 1 from public.ciudades c where c.nombre = v_ciudad) then
    v_ciudad := 'Buenos Aires';
  end if;

  insert into public.profiles (id, nombre, es_therian, ciudad)
  values (new.id, v_nombre, v_ther, v_ciudad);

  insert into public.perfiles_privados (user_id, birth_date, novedades, acepto_terminos_at)
  values (new.id, v_nac,
          lower(coalesce(m->>'novedades', 'false')) = 'true',
          case when lower(coalesce(m->>'acepto_terminos', 'false')) = 'true' then now() end);
  return new;
end $$;

-- ---------- 5. Completar la fecha de nacimiento (cuentas OAuth) ----------
-- Se puede fijar UNA sola vez, y solo si todavía no existe. Nunca se edita
-- después (evita desbloquear el +18 cambiando la fecha). Una corrección
-- posterior la hace soporte con acceso de servicio.
create or replace function public.completar_fecha_nacimiento(p_fecha date)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  if p_fecha is null or p_fecha > current_date or p_fecha < date '1900-01-01' then
    return public._fallo('La fecha de nacimiento no es válida.');
  end if;
  if extract(year from age(current_date, p_fecha)) < 13 then
    return public._fallo('Necesitás tener al menos 13 años para usar Therian Hub.');
  end if;

  update public.perfiles_privados set birth_date = p_fecha
  where user_id = v_uid and birth_date is null;
  if not found then
    if exists (select 1 from public.perfiles_privados where user_id = v_uid) then
      return public._fallo('Tu fecha de nacimiento ya está cargada y no se puede cambiar.');
    end if;
    return public._fallo('Tu perfil todavía no está listo.');
  end if;
  return public._ok();
end $$;

-- ---------- 6. RPC consistentes con la RLS ----------

-- Salas: exige Modo Patita activo (igual que la RLS) y bloquea la fila
-- para que dos personas no superen la capacidad al mismo tiempo.
create or replace function public.alternar_sala(p_sala uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_s     public.salas;
  v_n     integer;
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  if not public.es_therian(v_uid) then
    return public._fallo('Las salas y encuentros de manada son exclusivos para therians. Tu chat 1 a 1 sigue disponible.');
  end if;

  select * into v_s from public.salas s where s.id = p_sala and s.compartida for update;
  if not found then return public._fallo('La sala ya no existe.'); end if;

  if public.es_miembro_sala(p_sala, v_uid) then
    delete from public.sala_miembros where sala_id = p_sala and user_id = v_uid;
    return public._ok();
  end if;

  if v_s.privado then
    if coalesce(public.edad_de(v_uid), 0) < 18 then
      return public._fallo('Bloqueado: tenés que ser mayor de 18 años para entrar a salas del Modo Patita.');
    end if;
    if not public.patita_activa(v_uid) then
      return public._fallo('Activá el Modo Patita para entrar a esta sala.');
    end if;
  end if;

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

  insert into public.sala_miembros (sala_id, user_id) values (p_sala, v_uid) on conflict do nothing;
  return public._ok();
end $$;

-- Virtuales: misma idea (bloqueo de fila para respetar la capacidad).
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

  select * into v_v from public.virtuales v where v.id = p_id for update;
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

-- RSVP: ahora respeta la restricción de especies, como los virtuales.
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

  if exists (select 1 from public.presencial_especies pe where pe.presencial_id = p_id)
     and not exists (
       select 1
       from public.presencial_especies pe
       join public.therian_especies te on te.especie_id = pe.especie_id
       join public.therians t on t.id = te.therian_id
       where pe.presencial_id = p_id and t.owner_id = v_uid)
  then
    return public._fallo('Este encuentro es para: ' || (
      select string_agg(e.nombre, ', ' order by e.nombre)
      from public.presencial_especies pe join public.especies e on e.id = pe.especie_id
      where pe.presencial_id = p_id) || '.');
  end if;

  insert into public.presencial_rsvp (presencial_id, user_id, respuesta)
  values (p_id, v_uid, p_resp)
  on conflict (presencial_id, user_id) do update set respuesta = excluded.respuesta;
  return public._ok();
end $$;

-- «Contactar»: idempotente aun con doble clic (antes podía devolver un error 23505 crudo).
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
  insert into public.salas (clave, tipo, nombre, sub, owner_id, alerta_id)
  values (v_clave, '1a1', v_a.creador_nombre, 'Alerta · ' || v_a.nombre, v_uid, p_id)
  on conflict (clave) do nothing
  returning id into v_sala;

  if v_sala is null then
    select s.id into v_sala from public.salas s where s.clave = v_clave;
    return public._ok(to_jsonb(v_sala));
  end if;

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

-- Match: idempotente aun con doble clic.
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

  v_sub := 'Match · ' || case
    when v_p.es_therian then coalesce((
      select string_agg(e.nombre, ' + ' order by e.nombre)
      from public.perfil_descubrir_especies pe join public.especies e on e.id = pe.especie_id
      where pe.perfil_id = v_p.id), 'Therian')
    else 'No-Therian' end;

  v_clave := 'm:' || p_perfil || ':' || v_uid::text;
  insert into public.salas (clave, tipo, nombre, sub, owner_id, perfil_id)
  values (v_clave, '1a1', v_p.nombre, v_sub, v_uid, v_p.id)
  on conflict (clave) do nothing
  returning id into v_sala;

  if v_sala is null then
    select s.id into v_sala from public.salas s where s.clave = v_clave;
    return public._ok(to_jsonb(v_sala));
  end if;

  insert into public.sala_miembros (sala_id, user_id) values (v_sala, v_uid);
  if v_p.usuario_id is not null then
    insert into public.sala_miembros (sala_id, user_id) values (v_sala, v_p.usuario_id) on conflict do nothing;
  end if;
  insert into public.mensajes (sala_id, autor_id, autor_nombre, texto)
  values (v_sala, null, v_p.nombre, '¡Hicimos match! Contame un poco de vos.');

  perform public._notificar('usuario', v_uid, 'match', '¡Hiciste match con ' || v_p.nombre || '!');
  return public._ok(to_jsonb(v_sala));
end $$;

-- ---------- 7. Borrado de salas ----------
-- Un 1 a 1 es de dos personas: no lo borra solo quien lo abrió (solo el Administrador).
-- Las salas grupales las sigue pudiendo borrar su dueño.
drop policy if exists salas_delete on public.salas;
create policy salas_delete on public.salas for delete to authenticated
  using ((tipo = 'grupo' and owner_id = (select auth.uid())) or (select public.es_admin()));

-- Mismas políticas de lectura, con la función envuelta en (select …) para que
-- Postgres la evalúe una vez por consulta y no una vez por fila.
drop policy if exists salas_select on public.salas;
create policy salas_select on public.salas for select to authenticated
  using ((select public.es_miembro_sala(id))
         or (compartida and (select public.es_therian())
             and (not privado or (select public.patita_activa()))));

drop policy if exists mensajes_select on public.mensajes;
create policy mensajes_select on public.mensajes for select to authenticated
  using ((select public.es_miembro_sala(sala_id)));

-- ---------- 8. Índices en claves foráneas y Realtime ----------
create index if not exists notificaciones_excluir_idx   on public.notificaciones (excluir_id);
create index if not exists salas_owner_idx              on public.salas (owner_id);
create index if not exists salas_perfil_idx             on public.salas (perfil_id);
create index if not exists salas_alerta_idx             on public.salas (alerta_id);
create index if not exists mensajes_presencial_idx      on public.mensajes (presencial_id);
create index if not exists virtual_miembros_user_idx    on public.virtual_miembros (user_id);
create index if not exists presencial_rsvp_user_idx     on public.presencial_rsvp (user_id);
create index if not exists alerta_comentarios_autor_idx on public.alerta_comentarios (autor_id);

-- Con RLS activa, Realtime entrega los DELETE solo con la clave primaria:
-- `replica identity full` no aportaba nada y agregaba costo de WAL.
alter table public.mensajes           replica identity default;
alter table public.alerta_comentarios replica identity default;

-- ---------- Permisos de las funciones nuevas ----------
-- (por el `alter default privileges` de arriba, hay que otorgarlos a mano)
grant execute on function public.completar_fecha_nacimiento(date) to authenticated;

-- >>>>>>>>>> supabase/migrations/20261130000005_descubrir_reiniciar.sql
-- =====================================================================
-- Descubrir · «Limpiar filtros» también vuelve a mostrar los perfiles ya vistos.
-- Borra solo las acciones (aceptó/descartó) de quien llama; las salas de los matches se conservan.
-- Re-ejecutable (idempotente).
-- =====================================================================
create or replace function public.reiniciar_descubrir()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  delete from public.descubrir_acciones where user_id = v_uid;
  return public._ok();
end $$;

revoke all on function public.reiniciar_descubrir() from public, anon;
grant execute on function public.reiniciar_descubrir() to authenticated;

-- >>>>>>>>>> supabase/migrations/20261130000006_storage_media.sql
-- =====================================================================
-- Storage · fotos de perfil, portada y tarjetas de therian
-- =====================================================================
-- Bucket público de lectura (las URLs van en profiles.avatar_url / portada_url / therians.foto_url).
-- Escritura solo para usuarios autenticados y SOLO dentro de su propia carpeta: «<user_id>/archivo».
-- Re-ejecutable (idempotente).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 2097152, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists media_insert on storage.objects;
drop policy if exists media_update on storage.objects;
drop policy if exists media_delete on storage.objects;

create policy media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy media_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- >>>>>>>>>> supabase/migrations/20261130000007_admin_borrar_sala.sql
-- =====================================================================
-- Moderación · el Administrador puede borrar una sala (también un 1 a 1) sin leer su contenido
-- =====================================================================
-- La política salas_delete deja borrar un 1 a 1 solo al Administrador, pero RLS de lectura solo muestra una sala
-- a sus miembros: el admin no la «ve» y el DELETE afecta 0 filas sin dar error. Esta RPC (security definer) resuelve
-- el borrado por id sin exponer mensajes. Aditiva e idempotente: no toca datos.
create or replace function public.admin_borrar_sala(p_sala uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  if not public.es_admin(v_uid) then return public._fallo('Esta acción es exclusiva del rol Administrador.'); end if;
  delete from public.salas where id = p_sala;   -- sala_miembros y mensajes se van por ON DELETE CASCADE
  if not found then return public._fallo('La sala ya no existe.'); end if;
  return public._ok();
end $$;

revoke all on function public.admin_borrar_sala(uuid) from public, anon;
grant execute on function public.admin_borrar_sala(uuid) to authenticated;

-- Resolver reportes: la tabla no tiene permiso de DELETE para la app, así que el Administrador usa esta RPC.
create or replace function public.admin_borrar_reporte(p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return public._fallo('Tenés que iniciar sesión.'); end if;
  if not public.es_admin(v_uid) then return public._fallo('Esta acción es exclusiva del rol Administrador.'); end if;
  delete from public.reportes where id = p_id;
  if not found then return public._fallo('El reporte ya no existe.'); end if;
  return public._ok();
end $$;

revoke all on function public.admin_borrar_reporte(uuid) from public, anon;
grant execute on function public.admin_borrar_reporte(uuid) to authenticated;

-- >>>>>>>>>> supabase/cuentas_demo.sql
-- =====================================================================
-- Cuentas de prueba (los 4 accesos rápidos) · completar datos
-- =====================================================================
-- Las cuentas se crean en Authentication → Users (supabase/README.md §5). Si se crearon SIN user_metadata,
-- el trigger handle_new_user no pudo cargar es_therian ni birth_date, y el rol admin nunca se asigna desde la app.
-- Este script (SQL Editor, como postgres) deja las 4 cuentas como las espera la app y el smoke test.
-- Re-ejecutable (idempotente). Solo para proyectos de prueba.

with datos(email, nombre, es_therian, birth_date, rol) as (values
  ('luna@therianhub.app',  'Luna',          true,  date '2002-01-01', 'user'),
  ('mateo@therianhub.app', 'Mateo',         false, date '1997-01-01', 'user'),
  ('tomi@therianhub.app',  'Tomi',          true,  date '2011-01-01', 'user'),
  ('admin@therianhub.app', 'Administrador', true,  date '1996-01-01', 'admin')
), cuentas as (
  select u.id, d.* from auth.users u join datos d on d.email = u.email
), p as (
  update public.profiles pr
     set nombre = c.nombre, es_therian = c.es_therian, rol = c.rol::public.rol_usuario
    from cuentas c where pr.id = c.id
  returning pr.id
)
update public.perfiles_privados pp
   set birth_date = c.birth_date
  from cuentas c where pp.user_id = c.id;

-- Un therian por cuenta Therian (si todavía no tienen ninguno), con su especie y como activo.
do $$
declare
  r record;
  v_id uuid;
begin
  for r in
    select u.id, d.nombre, d.especie, d.edad
    from auth.users u
    join (values
      ('luna@therianhub.app',  'Luna',  'Lobo',  24),
      ('tomi@therianhub.app',  'Tomi',  'Zorro', 16),
      ('admin@therianhub.app', 'Admin', 'Búho',  30)
    ) d(email, nombre, especie, edad) on d.email = u.email
    where not exists (select 1 from public.therians t where t.owner_id = u.id)
  loop
    insert into public.therians (owner_id, nombre, edad, ciudad)
    values (r.id, r.nombre, r.edad, 'Buenos Aires')
    returning id into v_id;
    insert into public.therian_especies (therian_id, especie_id)
    select v_id, e.id from public.especies e where e.nombre = r.especie;
    update public.profiles set therian_activo_id = v_id where id = r.id;
  end loop;
end $$;

-- >>>>>>>>>> supabase/seed.sql
-- =====================================================================
-- Therian Hub · Seed (catálogos + datos mock aprobados)
-- Se ejecuta con `supabase db reset` o pegándolo en el SQL Editor.
-- Es idempotente y no toca datos de usuarios reales: se puede correr más de una vez.
-- Los usuarios (Luna, Mateo, Tomi, Admin) NO se siembran acá: viven en
-- Supabase Auth. Ver README → «Cuentas de prueba».
-- =====================================================================

-- Los catálogos (especies, ciudades, actividades) viven en la migración 4.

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
  ('c0000000-0000-4000-8000-000000000001', 'Aldana', 'Therian Walk en el bosque', 'Bosques de Palermo, entrada principal', 'Buenos Aires', current_date + 12, '10:00', false, now() - interval '3 hours'),
  ('c0000000-0000-4000-8000-000000000002', 'Nahuel', 'Mateada de manada',         'Plaza Moreno',                         'La Plata',     current_date + 19, '17:00', false, now() - interval '26 hours'),
  ('c0000000-0000-4000-8000-000000000003', 'Eze',    'Encuentro reservado +18',   'Lugar a coordinar por chat',           'Buenos Aires', current_date + 20, '22:00', true,  now() - interval '11 hours')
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
-- Solo los del seed: son de audiencia «todos» y sin creador (excluir_id NULL).
-- Las notificaciones reales siempre tienen creador, así que no se tocan.
delete from public.notificaciones where audiencia = 'todos' and excluir_id is null;

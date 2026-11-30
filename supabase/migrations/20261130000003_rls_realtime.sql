-- =====================================================================
-- Therian Hub · Migración 3/3 · Seguridad (RLS), vistas y Realtime
-- =====================================================================
-- Regla general: el cliente LEE tablas (filtradas por RLS) y ESCRIBE por RPC.
-- Las únicas escrituras directas permitidas son las de su propio perfil,
-- sus therians y sus preferencias de especies.
-- Supabase Realtime respeta estas políticas: cada cliente solo recibe los
-- cambios de las filas que puede leer (Modo Patita, No-Therian, salas, etc.).
-- =====================================================================

-- ---------- Activar RLS en todo ----------
alter table public.especies                 enable row level security;
alter table public.ciudades                 enable row level security;
alter table public.actividades              enable row level security;
alter table public.profiles                 enable row level security;
alter table public.perfiles_privados        enable row level security;
alter table public.perfil_especies          enable row level security;
alter table public.therians                 enable row level security;
alter table public.therian_especies         enable row level security;
alter table public.perfiles_descubrir       enable row level security;
alter table public.perfil_descubrir_especies enable row level security;
alter table public.descubrir_acciones       enable row level security;
alter table public.virtuales                enable row level security;
alter table public.virtual_actividades      enable row level security;
alter table public.virtual_miembros         enable row level security;
alter table public.virtual_especies         enable row level security;
alter table public.presenciales             enable row level security;
alter table public.presencial_especies      enable row level security;
alter table public.presencial_rsvp          enable row level security;
alter table public.alertas_perdidos         enable row level security;
alter table public.alerta_comentarios       enable row level security;
alter table public.salas                    enable row level security;
alter table public.sala_miembros            enable row level security;
alter table public.sala_especies            enable row level security;
alter table public.mensajes                 enable row level security;
alter table public.notificaciones           enable row level security;
alter table public.notificaciones_leidas    enable row level security;
alter table public.palabras_prohibidas      enable row level security;
alter table public.auditoria                enable row level security;
alter table public.reportes                 enable row level security;

-- ---------- Privilegios mínimos ----------
-- Se parte de cero y se otorga solo lo necesario; RLS decide las filas.
revoke all on all tables in schema public from anon, authenticated;

grant select on public.especies, public.ciudades, public.actividades to anon;   -- el registro las lista antes de iniciar sesión
grant select on all tables in schema public to authenticated;

-- Perfil propio: lista blanca de columnas. rol y fobico NO están (los cambia el sistema/admin).
-- El Modo Patita se cambia solo con activar_patita(); birth_date no se puede editar.
grant update (nombre, es_therian, alcance, ciudad, km, vestuario, gustos, pronombre, bio,
              portada, avatar_color, avatar_url, portada_url, therian_activo_id)
  on public.profiles to authenticated;
grant update (novedades) on public.perfiles_privados to authenticated;
grant insert, delete on public.perfil_especies to authenticated;
grant insert, update, delete on public.therians to authenticated;
grant insert, delete on public.therian_especies to authenticated;
-- Borrado de contenido propio y moderación del Administrador
grant delete on public.virtuales, public.presenciales, public.alertas_perdidos,
                public.salas, public.mensajes, public.alerta_comentarios to authenticated;

-- ---------- Catálogos ----------
create policy catalogo_especies    on public.especies    for select to anon, authenticated using (true);
create policy catalogo_ciudades    on public.ciudades    for select to anon, authenticated using (true);
create policy catalogo_actividades on public.actividades for select to anon, authenticated using (true);

-- ---------- Perfiles ----------
create policy profiles_select on public.profiles for select to authenticated using (true);
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and (therian_activo_id is null
         or exists (select 1 from public.therians t
                    where t.id = therian_activo_id and t.owner_id = (select auth.uid())))
  );

create policy privados_select on public.perfiles_privados for select to authenticated
  using (user_id = (select auth.uid()));
create policy privados_update on public.perfiles_privados for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy perfil_especies_select on public.perfil_especies for select to authenticated
  using (perfil_id = (select auth.uid()));
create policy perfil_especies_insert on public.perfil_especies for insert to authenticated
  with check (perfil_id = (select auth.uid()));
create policy perfil_especies_delete on public.perfil_especies for delete to authenticated
  using (perfil_id = (select auth.uid()));

create policy therians_select on public.therians for select to authenticated using (true);
create policy therians_insert on public.therians for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy therians_update on public.therians for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy therians_delete on public.therians for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy therian_especies_select on public.therian_especies for select to authenticated using (true);
create policy therian_especies_insert on public.therian_especies for insert to authenticated
  with check (exists (select 1 from public.therians t where t.id = therian_id and t.owner_id = (select auth.uid())));
create policy therian_especies_delete on public.therian_especies for delete to authenticated
  using (exists (select 1 from public.therians t where t.id = therian_id and t.owner_id = (select auth.uid())));

-- ---------- Descubrir (aislamiento del Modo Patita) ----------
create policy descubrir_select on public.perfiles_descubrir for select to authenticated
  using (not privado or (select public.patita_activa()));
create policy descubrir_esp_select on public.perfil_descubrir_especies for select to authenticated
  using (exists (select 1 from public.perfiles_descubrir d where d.id = perfil_id));
create policy acciones_select on public.descubrir_acciones for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------- Encuentros virtuales ----------
-- REQ-06: los No-Therian no ven encuentros. Lo privado solo con Modo Patita activo (+18).
create policy virtuales_select on public.virtuales for select to authenticated
  using ((select public.es_admin())
         or ((select public.es_therian()) and (not privado or (select public.patita_activa()))));
create policy virtuales_delete on public.virtuales for delete to authenticated
  using (creador_id = (select auth.uid()) or (select public.es_admin()));

create policy virt_act_select on public.virtual_actividades for select to authenticated
  using (exists (select 1 from public.virtuales v where v.id = virtual_id));
create policy virt_mie_select on public.virtual_miembros for select to authenticated
  using (exists (select 1 from public.virtuales v where v.id = virtual_id));
create policy virt_esp_select on public.virtual_especies for select to authenticated
  using (exists (select 1 from public.virtuales v where v.id = virtual_id));

-- ---------- Encuentros presenciales ----------
create policy presenciales_select on public.presenciales for select to authenticated
  using ((select public.es_admin())
         or ((select public.es_therian()) and (not privado or (select public.patita_activa()))));
create policy presenciales_delete on public.presenciales for delete to authenticated
  using (creador_id = (select auth.uid()) or (select public.es_admin()));

create policy pres_esp_select on public.presencial_especies for select to authenticated
  using (exists (select 1 from public.presenciales p where p.id = presencial_id));
create policy pres_rsvp_select on public.presencial_rsvp for select to authenticated
  using (exists (select 1 from public.presenciales p where p.id = presencial_id));

-- ---------- Alertas de perdidos (las ven todos, salvo las privadas) ----------
create policy alertas_select on public.alertas_perdidos for select to authenticated
  using (not privado or (select public.patita_activa()) or (select public.es_admin()));
create policy alertas_delete on public.alertas_perdidos for delete to authenticated
  using (creador_id = (select auth.uid()) or (select public.es_admin()));

create policy comentarios_select on public.alerta_comentarios for select to authenticated
  using (exists (select 1 from public.alertas_perdidos a where a.id = alerta_id));
create policy comentarios_delete on public.alerta_comentarios for delete to authenticated
  using (autor_id = (select auth.uid()) or (select public.es_admin()));

-- ---------- Chat ----------
-- Ves una sala si sos miembro, o si es una sala abierta a la que podrías unirte.
-- Los mensajes, en cambio, solo los leen los miembros.
create policy salas_select on public.salas for select to authenticated
  using (public.es_miembro_sala(id)
         or (compartida and (select public.es_therian())
             and (not privado or (select public.patita_activa()))));
create policy salas_delete on public.salas for delete to authenticated
  using (owner_id = (select auth.uid()) or (select public.es_admin()));

create policy sala_miembros_select on public.sala_miembros for select to authenticated
  using (exists (select 1 from public.salas s where s.id = sala_id));
create policy sala_especies_select on public.sala_especies for select to authenticated
  using (exists (select 1 from public.salas s where s.id = sala_id));

create policy mensajes_select on public.mensajes for select to authenticated
  using (public.es_miembro_sala(sala_id));
create policy mensajes_delete on public.mensajes for delete to authenticated
  using ((select public.es_admin()));

-- ---------- Notificaciones ----------
-- Mantener sincronizada con public._notificacion_visible().
create policy notificaciones_select on public.notificaciones for select to authenticated
  using (
    case audiencia
      when 'usuario' then usuario_id = (select auth.uid())
      when 'admins'  then (select public.es_admin())
      else excluir_id is distinct from (select auth.uid())
           and (not solo_therian or (select public.es_therian()))
           and (not solo_privado or (select public.patita_activa()))
    end);
create policy leidas_select on public.notificaciones_leidas for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------- Moderación y soporte (solo Administrador; el autor ve sus reportes) ----------
create policy palabras_select  on public.palabras_prohibidas for select to authenticated
  using ((select public.es_admin()));
create policy auditoria_select on public.auditoria for select to authenticated
  using ((select public.es_admin()));
create policy reportes_select  on public.reportes for select to authenticated
  using (autor_id = (select auth.uid()) or (select public.es_admin()));

-- =====================================================================
-- Vistas de lectura (security_invoker: aplican las políticas de quien consulta)
-- =====================================================================

-- Perfil con edad calculada desde la fecha de nacimiento (sin exponerla).
create view public.v_perfiles with (security_invoker = true) as
select p.*, public.edad_de(p.id) as edad
from public.profiles p;

-- Feed de Inicio: encuentros + alertas, más nuevo primero.
create view public.v_feed with (security_invoker = true) as
select 'virtual'::text as tipo, v.id, v.creador_id, v.creador_nombre, v.titulo, v.privado, v.created_at
from public.virtuales v
union all
select 'presencial'::text, p.id, p.creador_id, p.creador_nombre, p.titulo, p.privado, p.created_at
from public.presenciales p
union all
select 'perdido'::text, a.id, a.creador_id, a.creador_nombre, a.nombre, a.privado, a.created_at
from public.alertas_perdidos a;

-- Campana: notificaciones visibles para mí, con bandera de leída.
create view public.v_notificaciones with (security_invoker = true) as
select n.*,
       exists (select 1 from public.notificaciones_leidas l
               where l.notificacion_id = n.id and l.user_id = auth.uid()) as leida
from public.notificaciones n;

-- Conteo de RSVP por respuesta (Asistiré / Tal vez / No puedo).
create view public.v_rsvp_conteo with (security_invoker = true) as
select r.presencial_id, r.respuesta, count(*)::integer as total
from public.presencial_rsvp r
group by r.presencial_id, r.respuesta;

grant select on public.v_perfiles, public.v_feed, public.v_notificaciones, public.v_rsvp_conteo to authenticated;

-- =====================================================================
-- Realtime
-- =====================================================================
-- Tablas que el front escucha con supabase.channel(...).on('postgres_changes', ...)
do $$
declare
  t text;
begin
  foreach t in array array[
    'mensajes', 'salas', 'sala_miembros',
    'virtuales', 'virtual_miembros',
    'presenciales', 'presencial_rsvp',
    'alertas_perdidos', 'alerta_comentarios',
    'notificaciones', 'profiles'
  ] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Para que los eventos DELETE lleguen con todas las columnas (y se puedan filtrar por sala_id / alerta_id).
alter table public.mensajes           replica identity full;
alter table public.alerta_comentarios replica identity full;

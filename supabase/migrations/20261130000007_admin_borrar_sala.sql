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

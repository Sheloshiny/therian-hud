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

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

#!/usr/bin/env bash
# Regenera supabase/pendientes.sql (un solo archivo para pegar en el SQL Editor).
cd "$(dirname "$0")/.." || exit 1
{
  echo "-- ====================================================================="
  echo "-- PENDIENTES · pegar COMPLETO en Supabase → SQL Editor → Run (re-ejecutable)"
  echo "-- Orden: migración 4 (hardening), 5 (reiniciar Descubrir), 6 (Storage), 7 (admin_borrar_sala), cuentas_demo.sql (rol admin + fechas) y seed.sql."
  echo "-- Generado con scripts/armar-pendientes.sh: no editar a mano."
  echo "-- ====================================================================="
  for f in supabase/migrations/20261130000004_hardening.sql supabase/migrations/20261130000005_descubrir_reiniciar.sql supabase/migrations/20261130000006_storage_media.sql supabase/migrations/20261130000007_admin_borrar_sala.sql supabase/cuentas_demo.sql supabase/seed.sql; do
    echo; echo "-- >>>>>>>>>> $f"; cat "$f"
  done
} > supabase/pendientes.sql

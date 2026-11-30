-- Limpieza ÚNICA de restos del smoke test (SQL Editor, como postgres). Solo borra datos marcados «[smoke]».
-- Salas 1 a 1 abiertas con «Contactar» sobre alertas de prueba (con sus mensajes y miembros, por cascada):
delete from public.salas where tipo = '1a1' and sub like 'Alerta · [smoke]%';
-- Reportes de prueba (la app no tiene permiso de borrado sobre esta tabla):
delete from public.reportes where detalle like '[smoke]%';

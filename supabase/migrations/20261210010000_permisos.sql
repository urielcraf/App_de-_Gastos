-- Datos de muestra: columna ejemplo + cargar_ejemplo() / borrar_ejemplo().
-- Aplicada en Supabase como migraciones «datos_de_ejemplo» y «permisos_usuarios_con_sesion».
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.categorias, public.lugares, public.gastos, public.reglas to authenticated;
revoke all on public.categorias, public.lugares, public.gastos, public.reglas from anon;

DO $migration$
DECLARE definition text;
BEGIN
SELECT pg_get_functiondef('public.guard_driver_fields()'::regprocedure) INTO definition;
definition := replace(definition, 'AND NOT EXISTS(SELECT 1 FROM public.rutas WHERE id=NEW.ruta_id AND estado=''en_curso'' AND hora_regreso IS NULL)', 'AND OLD.hora_completada IS NULL AND NOT EXISTS(SELECT 1 FROM public.rutas WHERE id=NEW.ruta_id AND estado=''en_curso'' AND hora_regreso IS NULL)');
EXECUTE definition;
END $migration$;
CREATE POLICY fotos_driver_update ON public.fotos FOR UPDATE TO authenticated USING (user_id=auth.uid() AND EXISTS(SELECT 1 FROM public.paradas p JOIN public.rutas r ON r.id=p.ruta_id WHERE p.id=fotos.parada_id AND r.chofer_id=auth.uid() AND r.estado<>'borrador')) WITH CHECK (user_id=auth.uid() AND EXISTS(SELECT 1 FROM public.paradas p JOIN public.rutas r ON r.id=p.ruta_id WHERE p.id=fotos.parada_id AND r.chofer_id=auth.uid() AND r.estado<>'borrador'));
CREATE POLICY storage_admin_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id='fotos' AND public.has_role(auth.uid(),'admin'));
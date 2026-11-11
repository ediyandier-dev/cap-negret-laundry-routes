ALTER TABLE public.rutas ADD COLUMN hora_regreso timestamptz;
ALTER TABLE public.paradas ADD COLUMN hora_inicio timestamptz;
CREATE TABLE public.avisos_ruta (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ruta_id uuid NOT NULL REFERENCES public.rutas(id) ON DELETE CASCADE, tipo text NOT NULL CHECK (tipo IN ('regreso','llegada')), fecha_hora timestamptz NOT NULL DEFAULT now(), UNIQUE(ruta_id,tipo));
GRANT SELECT ON public.avisos_ruta TO authenticated;
GRANT ALL ON public.avisos_ruta TO service_role;
ALTER TABLE public.avisos_ruta ENABLE ROW LEVEL SECURITY;
CREATE POLICY avisos_admin_read ON public.avisos_ruta FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));
CREATE OR REPLACE FUNCTION public.guard_driver_fields() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF auth.uid() IS NULL OR public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
IF TG_TABLE_NAME='paradas' THEN
IF (to_jsonb(NEW)-ARRAY['recogida','entran_carros','entran_sacas','observaciones','completada','hora_completada','hora_inicio']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['recogida','entran_carros','entran_sacas','observaciones','completada','hora_completada','hora_inicio']) THEN RAISE EXCEPTION 'El chófer solo puede modificar la recogida y sus tiempos'; END IF;
IF OLD.hora_inicio IS NOT NULL AND NEW.hora_inicio IS DISTINCT FROM OLD.hora_inicio THEN RAISE EXCEPTION 'No se puede cambiar el inicio de la parada'; END IF;
IF NEW.hora_inicio IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.rutas WHERE id=NEW.ruta_id AND estado='en_curso' AND hora_regreso IS NULL) AND NOT OLD.completada THEN RAISE EXCEPTION 'Inicia la ruta antes de la parada'; END IF;
IF NEW.completada AND (NEW.hora_inicio IS NULL OR NEW.hora_completada IS NULL OR NEW.hora_completada<NEW.hora_inicio) AND NOT OLD.completada THEN RAISE EXCEPTION 'Falta el inicio o el fin de la parada'; END IF;
ELSE
IF (to_jsonb(NEW)-ARRAY['estado','hora_salida','hora_llegada','hora_regreso']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['estado','hora_salida','hora_llegada','hora_regreso']) THEN RAISE EXCEPTION 'El chófer no puede modificar los datos de ruta'; END IF;
IF NOT (NEW.estado=OLD.estado OR (OLD.estado='enviada' AND NEW.estado='en_curso') OR (OLD.estado='en_curso' AND NEW.estado='terminada')) THEN RAISE EXCEPTION 'Cambio de estado no permitido'; END IF;
IF OLD.hora_salida IS NOT NULL AND NEW.hora_salida IS DISTINCT FROM OLD.hora_salida THEN RAISE EXCEPTION 'La salida ya está registrada'; END IF;
IF OLD.hora_regreso IS NOT NULL AND NEW.hora_regreso IS DISTINCT FROM OLD.hora_regreso THEN RAISE EXCEPTION 'El regreso ya está registrado'; END IF;
IF NEW.estado='en_curso' AND NEW.hora_salida IS NULL THEN RAISE EXCEPTION 'Falta la hora de salida'; END IF;
IF NEW.hora_regreso IS DISTINCT FROM OLD.hora_regreso AND (NEW.hora_salida IS NULL OR NEW.hora_regreso<NEW.hora_salida OR EXISTS(SELECT 1 FROM public.paradas WHERE ruta_id=NEW.id AND NOT completada)) THEN RAISE EXCEPTION 'Completa las paradas antes de regresar'; END IF;
IF NEW.estado='terminada' AND OLD.estado<>'terminada' AND (NEW.hora_regreso IS NULL OR NEW.hora_llegada IS NULL OR NEW.hora_llegada<NEW.hora_regreso) THEN RAISE EXCEPTION 'Registra el regreso y la llegada a lavandería'; END IF;
END IF; RETURN NEW; END $$;
CREATE FUNCTION public.notify_route_progress() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NEW.hora_regreso IS NOT NULL AND OLD.hora_regreso IS NULL THEN INSERT INTO public.avisos_ruta(ruta_id,tipo,fecha_hora) VALUES(NEW.id,'regreso',NEW.hora_regreso) ON CONFLICT DO NOTHING; END IF;
IF NEW.hora_llegada IS NOT NULL AND OLD.hora_llegada IS NULL THEN INSERT INTO public.avisos_ruta(ruta_id,tipo,fecha_hora) VALUES(NEW.id,'llegada',NEW.hora_llegada) ON CONFLICT DO NOTHING; END IF;
RETURN NEW; END $$;
CREATE TRIGGER notify_route_progress AFTER UPDATE ON public.rutas FOR EACH ROW EXECUTE FUNCTION public.notify_route_progress();
ALTER PUBLICATION supabase_realtime ADD TABLE public.avisos_ruta;
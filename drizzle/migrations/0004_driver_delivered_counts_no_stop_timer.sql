CREATE OR REPLACE FUNCTION public.guard_driver_fields() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF auth.uid() IS NULL OR public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
IF TG_TABLE_NAME='paradas' THEN
IF (to_jsonb(NEW)-ARRAY['recogida','entran_carros','entran_sacas','salen_carros','salen_sacas','observaciones','completada','hora_completada','hora_inicio']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['recogida','entran_carros','entran_sacas','salen_carros','salen_sacas','observaciones','completada','hora_completada','hora_inicio']) THEN RAISE EXCEPTION 'El chófer solo puede modificar la entrega y la recogida'; END IF;
IF NEW.completada AND NOT OLD.completada AND NOT EXISTS(SELECT 1 FROM public.rutas WHERE id=NEW.ruta_id AND estado='en_curso' AND hora_regreso IS NULL) THEN RAISE EXCEPTION 'Inicia la ruta antes de marcar paradas'; END IF;
ELSE
IF (to_jsonb(NEW)-ARRAY['estado','hora_salida','hora_llegada','hora_regreso']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['estado','hora_salida','hora_llegada','hora_regreso']) THEN RAISE EXCEPTION 'El chófer no puede modificar los datos de ruta'; END IF;
IF NOT (NEW.estado=OLD.estado OR (OLD.estado='enviada' AND NEW.estado='en_curso') OR (OLD.estado='en_curso' AND NEW.estado='terminada')) THEN RAISE EXCEPTION 'Cambio de estado no permitido'; END IF;
IF OLD.hora_salida IS NOT NULL AND NEW.hora_salida IS DISTINCT FROM OLD.hora_salida THEN RAISE EXCEPTION 'La salida ya está registrada'; END IF;
IF OLD.hora_regreso IS NOT NULL AND NEW.hora_regreso IS DISTINCT FROM OLD.hora_regreso THEN RAISE EXCEPTION 'El regreso ya está registrado'; END IF;
IF NEW.estado='en_curso' AND NEW.hora_salida IS NULL THEN RAISE EXCEPTION 'Falta la hora de salida'; END IF;
IF NEW.hora_regreso IS DISTINCT FROM OLD.hora_regreso AND (NEW.hora_salida IS NULL OR NEW.hora_regreso<NEW.hora_salida OR EXISTS(SELECT 1 FROM public.paradas WHERE ruta_id=NEW.id AND NOT completada)) THEN RAISE EXCEPTION 'Completa las paradas antes de regresar'; END IF;
IF NEW.estado='terminada' AND OLD.estado<>'terminada' AND (NEW.hora_regreso IS NULL OR NEW.hora_llegada IS NULL OR NEW.hora_llegada<NEW.hora_regreso) THEN RAISE EXCEPTION 'Registra el regreso y la llegada a lavandería'; END IF;
END IF; RETURN NEW; END $$;
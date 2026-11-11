ALTER TABLE public.paradas ADD COLUMN carros_cargados boolean NOT NULL DEFAULT false, ADD COLUMN sacas_cargadas boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.paradas.carros_cargados IS 'Carros del cliente cargados en el vehículo; independiente de completada.';
COMMENT ON COLUMN public.paradas.sacas_cargadas IS 'Sacas del cliente cargadas en el vehículo; independiente de completada.';
DO $migration$
DECLARE definition text;
BEGIN
SELECT pg_get_functiondef('public.guard_driver_fields()'::regprocedure) INTO definition;
IF position('''hora_inicio'']' in definition)=0 THEN RAISE EXCEPTION 'No se encontró la lista de campos permitidos'; END IF;
definition := replace(definition, '''hora_inicio'']', '''hora_inicio'',''carros_cargados'',''sacas_cargadas'']');
EXECUTE definition;
END $migration$;
CREATE OR REPLACE FUNCTION public.guard_loading_fields() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $function$
BEGIN
IF NEW.carros_cargados IS DISTINCT FROM OLD.carros_cargados OR NEW.sacas_cargadas IS DISTINCT FROM OLD.sacas_cargadas THEN
IF EXISTS(SELECT 1 FROM public.rutas WHERE id=OLD.ruta_id AND estado='terminada') THEN RAISE EXCEPTION 'La ruta terminada no permite cambiar la carga'; END IF;
END IF;
RETURN NEW;
END $function$;
CREATE TRIGGER guard_loading_fields BEFORE UPDATE ON public.paradas FOR EACH ROW EXECUTE FUNCTION public.guard_loading_fields();
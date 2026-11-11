ALTER TABLE public.paradas ADD COLUMN salen_carros_n numeric(8,2) NOT NULL DEFAULT 0, ADD COLUMN salen_sacas_n numeric(8,2) NOT NULL DEFAULT 0, ADD COLUMN entran_carros_n numeric(8,2) NOT NULL DEFAULT 0, ADD COLUMN entran_sacas_n numeric(8,2) NOT NULL DEFAULT 0;
UPDATE public.paradas SET salen_carros_n=salen_carros, salen_sacas_n=salen_sacas, entran_carros_n=entran_carros, entran_sacas_n=entran_sacas;
COMMENT ON COLUMN public.paradas.salen_carros IS 'DEPRECATED: replaced by salen_carros_n';
COMMENT ON COLUMN public.paradas.salen_sacas IS 'DEPRECATED: replaced by salen_sacas_n';
COMMENT ON COLUMN public.paradas.entran_carros IS 'DEPRECATED: replaced by entran_carros_n';
COMMENT ON COLUMN public.paradas.entran_sacas IS 'DEPRECATED: replaced by entran_sacas_n';
CREATE OR REPLACE FUNCTION public.sync_parada_cantidades() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
IF TG_OP='INSERT' THEN
 IF NEW.salen_carros_n=0 THEN NEW.salen_carros_n:=NEW.salen_carros; END IF;
 IF NEW.salen_sacas_n=0 THEN NEW.salen_sacas_n:=NEW.salen_sacas; END IF;
 IF NEW.entran_carros_n=0 THEN NEW.entran_carros_n:=NEW.entran_carros; END IF;
 IF NEW.entran_sacas_n=0 THEN NEW.entran_sacas_n:=NEW.entran_sacas; END IF;
ELSE
 IF NEW.salen_carros_n=OLD.salen_carros_n AND NEW.salen_carros<>OLD.salen_carros THEN NEW.salen_carros_n:=NEW.salen_carros; END IF;
 IF NEW.salen_sacas_n=OLD.salen_sacas_n AND NEW.salen_sacas<>OLD.salen_sacas THEN NEW.salen_sacas_n:=NEW.salen_sacas; END IF;
 IF NEW.entran_carros_n=OLD.entran_carros_n AND NEW.entran_carros<>OLD.entran_carros THEN NEW.entran_carros_n:=NEW.entran_carros; END IF;
 IF NEW.entran_sacas_n=OLD.entran_sacas_n AND NEW.entran_sacas<>OLD.entran_sacas THEN NEW.entran_sacas_n:=NEW.entran_sacas; END IF;
END IF;
IF NEW.salen_carros_n<0 OR NEW.salen_sacas_n<0 OR NEW.entran_carros_n<0 OR NEW.entran_sacas_n<0 THEN RAISE EXCEPTION 'Las cantidades no pueden ser negativas'; END IF;
NEW.salen_carros:=floor(NEW.salen_carros_n); NEW.salen_sacas:=floor(NEW.salen_sacas_n); NEW.entran_carros:=floor(NEW.entran_carros_n); NEW.entran_sacas:=floor(NEW.entran_sacas_n);
RETURN NEW; END $$;
CREATE TRIGGER a_sync_parada_cantidades BEFORE INSERT OR UPDATE ON public.paradas FOR EACH ROW EXECUTE FUNCTION public.sync_parada_cantidades();
CREATE OR REPLACE FUNCTION public.guard_driver_fields() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
IF auth.uid() IS NULL OR public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
IF TG_TABLE_NAME='paradas' THEN
IF (to_jsonb(NEW)-ARRAY['recogida','entran_carros','entran_sacas','salen_carros','salen_sacas','entran_carros_n','entran_sacas_n','salen_carros_n','salen_sacas_n','observaciones','completada','hora_completada','hora_inicio']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['recogida','entran_carros','entran_sacas','salen_carros','salen_sacas','entran_carros_n','entran_sacas_n','salen_carros_n','salen_sacas_n','observaciones','completada','hora_completada','hora_inicio']) THEN RAISE EXCEPTION 'El chófer solo puede modificar la entrega y la recogida'; END IF;
IF NEW.completada AND NOT OLD.completada AND NOT EXISTS(SELECT 1 FROM public.rutas WHERE id=NEW.ruta_id AND estado='en_curso' AND hora_regreso IS NULL) THEN RAISE EXCEPTION 'Inicia la ruta antes de marcar paradas'; END IF;
ELSE
IF (to_jsonb(NEW)-ARRAY['estado','hora_salida','hora_llegada','hora_regreso','matricula']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['estado','hora_salida','hora_llegada','hora_regreso','matricula']) THEN RAISE EXCEPTION 'El chófer no puede modificar los datos de ruta'; END IF;
IF NEW.matricula IS DISTINCT FROM OLD.matricula AND (OLD.estado='terminada' OR NOT EXISTS(SELECT 1 FROM public.vehiculos WHERE matricula=NEW.matricula AND activo)) THEN RAISE EXCEPTION 'Elige un vehículo de la lista antes de terminar la ruta'; END IF;
IF NOT (NEW.estado=OLD.estado OR (OLD.estado='enviada' AND NEW.estado='en_curso') OR (OLD.estado='en_curso' AND NEW.estado='terminada')) THEN RAISE EXCEPTION 'Cambio de estado no permitido'; END IF;
IF OLD.hora_salida IS NOT NULL AND NEW.hora_salida IS DISTINCT FROM OLD.hora_salida THEN RAISE EXCEPTION 'La salida ya está registrada'; END IF;
IF OLD.hora_regreso IS NOT NULL AND NEW.hora_regreso IS DISTINCT FROM OLD.hora_regreso THEN RAISE EXCEPTION 'El regreso ya está registrado'; END IF;
IF NEW.estado='en_curso' AND NEW.hora_salida IS NULL THEN RAISE EXCEPTION 'Falta la hora de salida'; END IF;
IF NEW.hora_regreso IS DISTINCT FROM OLD.hora_regreso AND (NEW.hora_salida IS NULL OR NEW.hora_regreso<NEW.hora_salida OR EXISTS(SELECT 1 FROM public.paradas WHERE ruta_id=NEW.id AND NOT completada)) THEN RAISE EXCEPTION 'Completa las paradas antes de regresar'; END IF;
IF NEW.estado='terminada' AND OLD.estado<>'terminada' AND (NEW.hora_regreso IS NULL OR NEW.hora_llegada IS NULL OR NEW.hora_llegada<NEW.hora_regreso) THEN RAISE EXCEPTION 'Registra el regreso y la llegada a lavandería'; END IF;
END IF; RETURN NEW; END $$;
CREATE OR REPLACE FUNCTION public.crear_ruta_csv(_fecha date, _chofer uuid, _matricula text, _filas jsonb) RETURNS uuid LANGUAGE plpgsql SET search_path=public AS $$
DECLARE rid uuid; cid uuid; f jsonb; pos integer:=0; BEGIN IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Solo el administrador puede crear rutas'; END IF; IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_chofer AND role='chofer') THEN RAISE EXCEPTION 'Elige una cuenta de chófer'; END IF; IF jsonb_array_length(_filas)=0 THEN RAISE EXCEPTION 'La ruta debe tener paradas'; END IF; INSERT INTO public.rutas(fecha,chofer_id,matricula,estado) VALUES(_fecha,_chofer,_matricula,'borrador') RETURNING id INTO rid; FOR f IN SELECT value FROM jsonb_array_elements(_filas) LOOP IF trim(coalesce(f->>'cliente',''))='' THEN RAISE EXCEPTION 'Falta el cliente'; END IF; SELECT id INTO cid FROM public.clientes WHERE lower(regexp_replace(trim(nombre),'\s+',' ','g'))=lower(regexp_replace(trim(f->>'cliente'),'\s+',' ','g')) ORDER BY created_at LIMIT 1; IF cid IS NULL THEN INSERT INTO public.clientes(nombre,zona,hora_apertura,hora_recogida,codigo_acceso,tiene_llaves,papel,pago_contado,notas,activo) VALUES(trim(f->>'cliente'),coalesce(f->>'zona',''),f->>'hora_apertura',f->>'hora_reparto',f->>'codigo_acceso',coalesce((f->>'llaves')::boolean,false),coalesce((f->>'papel')::boolean,false),coalesce((f->>'pago_contado')::boolean,false),f->>'notas',true) RETURNING id INTO cid; END IF; INSERT INTO public.paradas(ruta_id,cliente_id,orden,cliente_nombre,zona,hora_apertura,hora_recogida,codigo_acceso,tiene_llaves,pago_contado,salen_carros_n,salen_sacas_n,papel,notas_admin,recogida) VALUES(rid,cid,pos,f->>'cliente',coalesce(f->>'zona',''),f->>'hora_apertura',f->>'hora_reparto',f->>'codigo_acceso',coalesce((f->>'llaves')::boolean,false),coalesce((f->>'pago_contado')::boolean,false),coalesce((f->>'salen_carros')::numeric,0),coalesce((f->>'salen_sacas')::numeric,0),coalesce((f->>'papel')::boolean,false),coalesce(f->>'notas',''),coalesce((f->>'recogida')::boolean,false)); pos:=pos+1; END LOOP; RETURN rid; END $$;
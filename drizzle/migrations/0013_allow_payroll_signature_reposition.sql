CREATE POLICY nomina_driver_reposition ON public.documentos_nomina FOR UPDATE TO authenticated USING (chofer_id = auth.uid() AND firmado_at IS NOT NULL) WITH CHECK (chofer_id = auth.uid());
CREATE OR REPLACE FUNCTION public.guard_nomina_sign() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
  IF NEW.chofer_id IS DISTINCT FROM OLD.chofer_id OR NEW.mes IS DISTINCT FROM OLD.mes OR NEW.tipo IS DISTINCT FROM OLD.tipo OR NEW.archivo IS DISTINCT FROM OLD.archivo OR NEW.nombre_archivo IS DISTINCT FROM OLD.nombre_archivo OR NEW.created_at IS DISTINCT FROM OLD.created_at OR NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Solo puedes firmar el documento';
  END IF;
  IF OLD.firmado_at IS NOT NULL THEN
    IF NEW.firma IS DISTINCT FROM OLD.firma OR NEW.firmado_at IS DISTINCT FROM OLD.firmado_at THEN RAISE EXCEPTION 'No puedes cambiar una firma guardada'; END IF;
    RETURN NEW;
  END IF;
  IF NEW.firma IS NULL OR length(NEW.firma) < 50 THEN RAISE EXCEPTION 'Firma no válida'; END IF;
  NEW.firmado_at := now();
  RETURN NEW;
END $$;
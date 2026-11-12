CREATE TABLE public.documentos_nomina (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chofer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mes date NOT NULL,
  tipo text NOT NULL DEFAULT 'nomina' CHECK (tipo IN ('nomina','horas')),
  archivo text NOT NULL,
  nombre_archivo text NOT NULL DEFAULT '',
  firma text,
  firmado_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.documentos_nomina TO authenticated;
GRANT ALL ON public.documentos_nomina TO service_role;
ALTER TABLE public.documentos_nomina ENABLE ROW LEVEL SECURITY;
CREATE POLICY nomina_admin ON public.documentos_nomina FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY nomina_driver_read ON public.documentos_nomina FOR SELECT TO authenticated USING (chofer_id = auth.uid());
CREATE POLICY nomina_driver_sign ON public.documentos_nomina FOR UPDATE TO authenticated USING (chofer_id = auth.uid() AND firmado_at IS NULL) WITH CHECK (chofer_id = auth.uid());

CREATE OR REPLACE FUNCTION public.guard_nomina_sign() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
  IF NEW.chofer_id IS DISTINCT FROM OLD.chofer_id OR NEW.mes IS DISTINCT FROM OLD.mes OR NEW.tipo IS DISTINCT FROM OLD.tipo
     OR NEW.archivo IS DISTINCT FROM OLD.archivo OR NEW.nombre_archivo IS DISTINCT FROM OLD.nombre_archivo THEN
    RAISE EXCEPTION 'Solo puedes firmar el documento';
  END IF;
  IF NEW.firma IS NULL OR length(NEW.firma) < 50 THEN RAISE EXCEPTION 'Firma no válida'; END IF;
  NEW.firmado_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER guard_nomina_sign BEFORE UPDATE ON public.documentos_nomina FOR EACH ROW EXECUTE FUNCTION public.guard_nomina_sign();

INSERT INTO storage.objects (bucket_id, name) SELECT 'x','x' WHERE false;
CREATE POLICY nominas_admin_all ON storage.objects FOR ALL TO authenticated USING (bucket_id = 'nominas' AND public.has_role(auth.uid(),'admin')) WITH CHECK (bucket_id = 'nominas' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY nominas_driver_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'nominas' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE OR REPLACE FUNCTION public.guard_future_route() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE f date;
BEGIN
  IF public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
  IF TG_TABLE_NAME = 'rutas' THEN f := NEW.fecha; ELSE SELECT fecha INTO f FROM public.rutas WHERE id = NEW.ruta_id; END IF;
  IF f > (now() AT TIME ZONE 'Europe/Madrid')::date THEN
    RAISE EXCEPTION 'La ruta del % solo se puede ver; podrás editarla ese día', to_char(f,'DD/MM/YYYY');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER a0_guard_future_route BEFORE UPDATE ON public.rutas FOR EACH ROW EXECUTE FUNCTION public.guard_future_route();
CREATE TRIGGER a0_guard_future_route BEFORE UPDATE ON public.paradas FOR EACH ROW EXECUTE FUNCTION public.guard_future_route();
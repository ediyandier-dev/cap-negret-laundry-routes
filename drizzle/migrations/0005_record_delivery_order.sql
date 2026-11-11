ALTER TABLE public.paradas ADD COLUMN IF NOT EXISTS orden_entrega integer;
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS orden_entrega integer;
CREATE OR REPLACE FUNCTION public.record_delivery_order()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.completada AND NOT COALESCE(OLD.completada, false) AND NEW.orden_entrega IS NULL THEN
    SELECT COALESCE(MAX(orden_entrega), 0) + 1 INTO NEW.orden_entrega FROM public.paradas WHERE ruta_id = NEW.ruta_id AND id <> NEW.id;
    IF NEW.cliente_id IS NOT NULL THEN
      UPDATE public.clientes SET orden_entrega = NEW.orden_entrega WHERE id = NEW.cliente_id;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS zz_record_delivery_order ON public.paradas;
CREATE TRIGGER zz_record_delivery_order BEFORE UPDATE ON public.paradas FOR EACH ROW EXECUTE FUNCTION public.record_delivery_order();
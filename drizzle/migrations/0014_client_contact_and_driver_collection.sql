ALTER TABLE public.clientes ADD COLUMN telefono text NOT NULL DEFAULT '', ADD COLUMN direccion text NOT NULL DEFAULT '';
ALTER TABLE public.paradas ADD COLUMN telefono text NOT NULL DEFAULT '', ADD COLUMN direccion text NOT NULL DEFAULT '';
CREATE OR REPLACE FUNCTION public.snapshot_client_contact() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  SELECT telefono, direccion INTO NEW.telefono, NEW.direccion FROM public.clientes WHERE id = NEW.cliente_id;
  NEW.telefono := coalesce(NEW.telefono, ''); NEW.direccion := coalesce(NEW.direccion, '');
  RETURN NEW;
END;
$$;
CREATE TRIGGER snapshot_client_contact BEFORE INSERT ON public.paradas FOR EACH ROW EXECUTE FUNCTION public.snapshot_client_contact();
CREATE OR REPLACE FUNCTION public.guard_driver_outgoing_quantities() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') AND
    (NEW.salen_carros_n IS DISTINCT FROM OLD.salen_carros_n OR NEW.salen_sacas_n IS DISTINCT FROM OLD.salen_sacas_n OR NEW.salen_carros IS DISTINCT FROM OLD.salen_carros OR NEW.salen_sacas IS DISTINCT FROM OLD.salen_sacas)
  THEN RAISE EXCEPTION 'Las cantidades que se llevan al cliente las prepara el administrador'; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER b_guard_driver_outgoing_quantities BEFORE UPDATE ON public.paradas FOR EACH ROW EXECUTE FUNCTION public.guard_driver_outgoing_quantities();
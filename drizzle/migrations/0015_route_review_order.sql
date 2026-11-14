CREATE OR REPLACE FUNCTION public.reordenar_paradas_ruta(_ruta uuid, _ids uuid[]) RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
DECLARE expected integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Solo el administrador puede reordenar'; END IF;
  PERFORM 1 FROM public.rutas WHERE id = _ruta AND hora_salida IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La ruta ya ha empezado'; END IF;
  SELECT count(*) INTO expected FROM public.paradas WHERE ruta_id = _ruta;
  IF cardinality(_ids) <> expected OR (SELECT count(DISTINCT id) FROM unnest(_ids) id) <> expected OR EXISTS(SELECT 1 FROM unnest(_ids) id WHERE NOT EXISTS(SELECT 1 FROM public.paradas p WHERE p.id = id AND p.ruta_id = _ruta)) THEN RAISE EXCEPTION 'Incluye todos los clientes de esta ruta una sola vez'; END IF;
  UPDATE public.paradas p SET orden = list.pos - 1 FROM unnest(_ids) WITH ORDINALITY AS list(id, pos) WHERE p.id = list.id AND p.ruta_id = _ruta;
END;
$$;
REVOKE ALL ON FUNCTION public.reordenar_paradas_ruta(uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reordenar_paradas_ruta(uuid, uuid[]) TO authenticated, service_role;
CREATE TABLE public.clientes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  nombre text NOT NULL,
  zona text NOT NULL DEFAULT '',
  hora_apertura text,
  hora_recogida text,
  codigo_acceso text,
  tiene_llaves boolean NOT NULL DEFAULT false,
  papel boolean NOT NULL DEFAULT false,
  notas text,
  orden integer NOT NULL DEFAULT 0,
  activo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clientes TO authenticated;
GRANT ALL ON public.clientes TO service_role;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own clientes" ON public.clientes FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.jornadas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  fecha date NOT NULL,
  hora_salida timestamptz,
  hora_llegada timestamptz,
  matricula text,
  chofer text,
  UNIQUE (user_id, fecha)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jornadas TO authenticated;
GRANT ALL ON public.jornadas TO service_role;
ALTER TABLE public.jornadas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own jornadas" ON public.jornadas FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.repartos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  fecha date NOT NULL,
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  recogida boolean NOT NULL DEFAULT false,
  papel boolean NOT NULL DEFAULT false,
  salen_carros integer NOT NULL DEFAULT 0,
  salen_sacas integer NOT NULL DEFAULT 0,
  entran_carros integer NOT NULL DEFAULT 0,
  entran_sacas integer NOT NULL DEFAULT 0,
  observaciones text,
  hecho boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (fecha, cliente_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.repartos TO authenticated;
GRANT ALL ON public.repartos TO service_role;
ALTER TABLE public.repartos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own repartos" ON public.repartos FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.fotos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  reparto_id uuid NOT NULL REFERENCES public.repartos(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('entregado','recogido')),
  url text NOT NULL,
  fecha_hora timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fotos TO authenticated;
GRANT ALL ON public.fotos TO service_role;
ALTER TABLE public.fotos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own fotos" ON public.fotos FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "fotos storage own" ON storage.objects FOR ALL TO authenticated
USING (bucket_id = 'fotos' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'fotos' AND (storage.foldername(name))[1] = auth.uid()::text);
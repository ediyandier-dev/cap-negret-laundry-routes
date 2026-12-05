import { createClient } from 'npm:@supabase/supabase-js@2';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

export const adminClient = () =>
  createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

/** Devuelve el id del usuario si el token es válido y es administrador; si no, lanza un error. */
export async function requireAdmin(req: Request, mensaje: string) {
  const token = /^Bearer (.+)$/.exec(req.headers.get('Authorization') ?? '')?.[1];
  if (!token) throw new Error('Inicia sesión de nuevo');
  const admin = adminClient();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new Error('Inicia sesión de nuevo');
  const role = await admin.rpc('has_role', { _user_id: data.user.id, _role: 'admin' });
  if (role.error || !role.data) throw new Error(mensaje);
  return { userId: data.user.id, admin };
}

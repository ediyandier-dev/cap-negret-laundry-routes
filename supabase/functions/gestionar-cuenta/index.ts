// Sustituye a la server function de Lovable `gestionarCuenta` (src/lib/accounts.functions.ts).
import { z } from 'npm:zod@3';
import { cors, json, requireAdmin } from '../_shared/comun.ts';

const CODIGO_DOMINIO = 'chofer.capnegret.app';
const emailDeCodigo = (codigo: string) => `${codigo.trim().toLowerCase()}@${CODIGO_DOMINIO}`;
function generarCodigo() { const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; const n = crypto.getRandomValues(new Uint32Array(8)); return Array.from(n, (v) => abc[v % abc.length]).join(''); }

const entrada = z.object({ accion: z.enum(['crear', 'editar', 'borrar', 'codigo']), id: z.string().uuid().optional(), nombre: z.string().min(1), email: z.string().email().or(z.literal('')), conCodigo: z.boolean().optional(), rol: z.enum(['admin', 'chofer']), password: z.string().optional() });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const { userId, admin } = await requireAdmin(req, 'Solo el administrador puede gestionar cuentas');
    const parsed = entrada.safeParse(await req.json());
    if (!parsed.success) return json({ error: 'Datos no válidos' }, 400);
    const data = parsed.data;
    if (data.id === userId && (data.accion === 'borrar' || data.rol !== 'admin')) throw new Error('No puedes eliminar tu cuenta ni quitarte el permiso de administrador');
    if (data.accion === 'borrar') {
      if (!data.id) throw new Error('Falta la cuenta');
      const assigned = await admin.from('rutas').select('id').eq('chofer_id', data.id).limit(1);
      if (assigned.data?.length) throw new Error('Reasigna las rutas de esta persona antes de eliminar su cuenta');
      const deleted = await admin.auth.admin.deleteUser(data.id);
      if (deleted.error) throw new Error('No se pudo eliminar la cuenta');
      return json({ ok: true });
    }
    if (data.accion === 'codigo') {
      if (!data.id) throw new Error('Falta la cuenta');
      const codigo = generarCodigo(); const email = emailDeCodigo(codigo);
      const up = await admin.auth.admin.updateUserById(data.id, { email, password: codigo, email_confirm: true });
      if (up.error) throw new Error('No se pudo generar el código');
      await admin.from('profiles').update({ email }).eq('id', data.id);
      return json({ ok: true, codigo });
    }
    let codigo: string | undefined;
    if (data.accion === 'crear' && data.conCodigo) { codigo = generarCodigo(); data.email = emailDeCodigo(codigo); data.password = codigo; }
    if (!data.email) throw new Error('Falta el email');
    let id = data.id;
    if (data.accion === 'crear') {
      if (!data.password || data.password.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres');
      const created = await admin.auth.admin.createUser({ email: data.email, password: data.password, email_confirm: true, user_metadata: { nombre: data.nombre } });
      if (created.error || !created.data.user) throw new Error('No se pudo crear la cuenta. Comprueba si el email ya está registrado.');
      id = created.data.user.id;
    } else {
      if (!id) throw new Error('Falta la cuenta');
      const updated = await admin.auth.admin.updateUserById(id, { email: data.email, ...(data.password ? { password: data.password } : {}), user_metadata: { nombre: data.nombre } });
      if (updated.error) throw new Error('No se pudo actualizar la cuenta');
    }
    const profile = await admin.from('profiles').update({ nombre: data.nombre, email: data.email }).eq('id', id);
    const assignedRole = await admin.from('user_roles').upsert({ user_id: id, role: data.rol }, { onConflict: 'user_id' });
    if (profile.error || assignedRole.error) throw new Error('La cuenta está creada, pero no se pudieron guardar sus datos');
    return json({ ok: true, codigo });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Error inesperado' }, 400);
  }
});

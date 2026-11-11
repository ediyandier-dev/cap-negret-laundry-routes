import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const gestionarCuenta = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ accion: z.enum(['crear','editar','borrar']), id: z.string().uuid().optional(), nombre: z.string().min(1), email: z.string().email(), rol: z.enum(['admin','chofer']), password: z.string().optional() }))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (role.error || !role.data) throw new Error('Solo el administrador puede gestionar cuentas');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    if (data.id === context.userId && (data.accion === 'borrar' || data.rol !== 'admin')) throw new Error('No puedes eliminar tu cuenta ni quitarte el permiso de administrador');
    if (data.accion === 'borrar') {
      if (!data.id) throw new Error('Falta la cuenta');
      const assigned = await supabaseAdmin.from('rutas').select('id').eq('chofer_id', data.id).limit(1);
      if (assigned.data?.length) throw new Error('Reasigna las rutas de esta persona antes de eliminar su cuenta');
      const deleted = await supabaseAdmin.auth.admin.deleteUser(data.id);
      if (deleted.error) throw new Error('No se pudo eliminar la cuenta');
      return { ok: true };
    }
    let id = data.id;
    if (data.accion === 'crear') {
      if (!data.password || data.password.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres');
      const created = await supabaseAdmin.auth.admin.createUser({ email: data.email, password: data.password, email_confirm: true, user_metadata: { nombre: data.nombre } });
      if (created.error || !created.data.user) throw new Error('No se pudo crear la cuenta. Comprueba si el email ya está registrado.');
      id = created.data.user.id;
    } else {
      if (!id) throw new Error('Falta la cuenta');
      const updated = await supabaseAdmin.auth.admin.updateUserById(id, { email: data.email, ...(data.password ? { password: data.password } : {}), user_metadata: { nombre: data.nombre } });
      if (updated.error) throw new Error('No se pudo actualizar la cuenta');
    }
    if (!id) throw new Error('Falta la cuenta');
    const profile = await supabaseAdmin.from('profiles').update({ nombre: data.nombre, email: data.email }).eq('id', id);
    const assignedRole = await supabaseAdmin.from('user_roles').upsert({ user_id: id, role: data.rol }, { onConflict: 'user_id' });
    if (profile.error || assignedRole.error) throw new Error('La cuenta está creada, pero no se pudieron guardar sus datos');
    return { ok: true };
  });
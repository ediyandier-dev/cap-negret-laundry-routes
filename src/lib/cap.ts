import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { cacheGet, cacheSet } from "./offline";
export type Ruta = Database['public']['Tables']['rutas']['Row'];
export type Parada = Database['public']['Tables']['paradas']['Row'];
export type Usuario = { id: string; nombre: string; email: string; rol: 'admin' | 'chofer' };
export async function miPerfil(): Promise<Usuario | null> {
  const { data: session } = await supabase.auth.getSession();
  const id = session.session?.user.id;
  if (!id) return null;
  if (!navigator.onLine) return cacheGet<Usuario | null>('perfil', null);
  const { data, error } = await supabase.from('usuarios').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  const user = data as Usuario | null;
  cacheSet('perfil', user); return user;
}
export async function usuarios(): Promise<Usuario[]> {
  const { data, error } = await supabase.from('usuarios').select('*').order('nombre');
  if (error) throw error; return (data ?? []) as Usuario[];
}
export async function rutas(): Promise<Ruta[]> {
  if (!navigator.onLine) return cacheGet<Ruta[]>('rutas', []);
  const { data, error } = await supabase.from('rutas').select('*').order('fecha', { ascending: false });
  if (error) throw error; cacheSet('rutas', data); return data ?? [];
}
export async function paradas(id: string): Promise<Parada[]> {
  if (!navigator.onLine) return cacheGet<Parada[]>('paradas:'+id, []);
  const { data, error } = await supabase.from('paradas').select('*').eq('ruta_id', id).order('orden');
  if (error) throw error; cacheSet('paradas:'+id, data); return data ?? [];
}
export const metadata = (title: string, description: string) => ({ meta: [
  { title: `${title} · Cap Negret Reparto` }, { name: 'description', content: description },
  { property: 'og:title', content: `${title} · Cap Negret Reparto` }, { property: 'og:description', content: description },
  { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
] });
import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Bell } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { cacheGet, cacheSet } from '@/lib/offline';
import { Button } from './ui/button';
type Notice = { id: string; ruta_id: string; tipo: string; fecha_hora: string };
export function RouteNotifications() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<string[]>(() => cacheGet('avisos-vistos', []));
  useEffect(() => {
    let active = true;
    const load = async () => { const { data } = await supabase.from('avisos_ruta').select('*').order('fecha_hora', { ascending: false }).limit(30); if (active && data) setNotices(data); };
    void load();
    const channel = supabase.channel(`notices-${crypto.randomUUID()}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'avisos_ruta' }, payload => {
      const notice = payload.new as Notice;
      toast.info(notice.tipo === 'regreso' ? 'Reparto completado: el chófer regresa a la lavandería' : 'El chófer ha llegado a la lavandería');
      void load();
    }).subscribe();
    const timer = setInterval(() => void load(), 30000);
    return () => { active = false; clearInterval(timer); void supabase.removeChannel(channel); };
  }, []);
  const unread = notices.filter(n => !seen.includes(n.id)).length;
  return <div className="relative"><Button variant="header" size="icon" aria-label={`Notificaciones${unread ? `: ${unread} nuevas` : ''}`} title="Notificaciones" onClick={() => { setOpen(!open); const ids = notices.map(n => n.id); setSeen(ids); cacheSet('avisos-vistos', ids); }}><Bell />{unread > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-accent px-1 text-xs text-accent-foreground">{unread}</span>}</Button>
    {open && <div className="absolute right-0 top-12 z-30 max-h-80 w-64 overflow-y-auto rounded-md border border-border bg-card text-card-foreground shadow-card"><h2 className="border-b border-border p-3 font-bold">Notificaciones</h2>{!notices.length && <p className="p-3 text-sm">Sin avisos de regreso o llegada</p>}{notices.map(n => <Link key={n.id} to="/ruta-admin/$id" params={{ id: n.ruta_id }} className="block border-b border-border p-3 text-sm" onClick={() => setOpen(false)}><b>{n.tipo === 'regreso' ? 'Reparto terminado · De regreso' : 'Llegada a lavandería · Ruta finalizada'}</b><span className="mt-1 block text-muted-foreground">{new Date(n.fecha_hora).toLocaleString('es-ES')}</span></Link>)}</div>}
  </div>;
}
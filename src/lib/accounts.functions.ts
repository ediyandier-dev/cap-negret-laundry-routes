import { callEdge } from './edge';

export type GestionCuenta = {
  accion: 'crear' | 'editar' | 'borrar' | 'codigo';
  id?: string; nombre: string; email: string; conCodigo?: boolean; rol: 'admin' | 'chofer'; password?: string;
};

// Antes era una server function de Lovable. Ahora es la Edge Function `gestionar-cuenta` de Supabase.
export const gestionarCuenta = ({ data }: { data: GestionCuenta }) =>
  callEdge<{ ok: boolean; codigo?: string }>('gestionar-cuenta', { ...data });

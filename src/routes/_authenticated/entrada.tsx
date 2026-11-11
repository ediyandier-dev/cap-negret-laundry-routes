import { createFileRoute, redirect } from '@tanstack/react-router';
import { miPerfil, metadata } from '@/lib/cap';
export const Route = createFileRoute('/_authenticated/entrada')({ head: () => metadata('Inicio','Accede a tu reparto.'), beforeLoad: async () => { const p = await miPerfil(); throw redirect({ to: p?.rol === 'admin' ? '/admin' : '/chofer' }); } });
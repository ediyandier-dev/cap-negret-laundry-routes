import { createFileRoute, redirect } from '@tanstack/react-router';
import { metadata } from '@/lib/cap';
export const Route = createFileRoute('/index')({ head: () => metadata('Inicio','Accede a Cap Negret Reparto.'), beforeLoad: () => { throw redirect({ to: '/' }); } });
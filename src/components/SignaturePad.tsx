import { useRef, useState } from 'react';
import { Button } from './ui/button';
export function SignaturePad({ onSign, busy }: { onSign: (dataUrl: string) => void; busy?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null); const drawing = useRef(false); const [hasInk, setInk] = useState(false);
  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => { const c = ref.current!; const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height] as const; };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => { const ctx = ref.current!.getContext('2d')!; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = '#1a1a1a'; const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => { if (!drawing.current) return; const ctx = ref.current!.getContext('2d')!; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); setInk(true); };
  const clear = () => { const c = ref.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); setInk(false); };
  return <div><canvas ref={ref} width={600} height={220} aria-label="Zona de firma" className="w-full touch-none rounded-md border-2 border-dashed border-input bg-card" onPointerDown={down} onPointerMove={move} onPointerUp={() => (drawing.current = false)} onPointerLeave={() => (drawing.current = false)} />
    <div className="mt-2 flex gap-2"><Button variant="outline" onClick={clear}>Borrar</Button><Button className="flex-1" disabled={!hasInk || busy} onClick={() => onSign(ref.current!.toDataURL('image/png'))}>Firmar</Button></div></div>;
}

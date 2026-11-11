import { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { supabase } from '@/integrations/supabase/client';
import { cacheGet, cacheSet, enqueue } from '@/lib/offline';
type Photo = { id:string; parada_id:string; tipo:'entregado'|'recogido'; url:string; fecha_hora:string; preview:string };
export function StopPhotos({ paradaId, readOnly = false }: { paradaId:string; readOnly?:boolean }) {
 const [photos,setPhotos]=useState<Photo[]>([]);const input=useRef<HTMLInputElement>(null);const tipo=useRef<Photo['tipo']>('entregado');
 useEffect(()=>{let active=true;void(async()=>{const cached=cacheGet<Photo[]>('stop-photos:'+paradaId,[]);if(active)setPhotos(cached);if(!navigator.onLine)return;const {data}=await supabase.from('fotos').select('*').eq('parada_id',paradaId);if(!data)return;const signed=await supabase.storage.from('fotos').createSignedUrls(data.map((f)=>f.url),3600);const remote=data.map((f,i)=>({...f,parada_id:paradaId,tipo:f.tipo as Photo['tipo'],preview:signed.data?.[i]?.signedUrl||''}));if(active)setPhotos([...remote,...cached.filter((c)=>!remote.some((r)=>r.id===c.id))]);})();return()=>{active=false;};},[paradaId]);
 async function add(files:FileList|null){if(!files)return;const selectedType=tipo.current;for(const file of Array.from(files)){try{const {data}=await supabase.auth.getSession();const uid=data.session?.user.id;if(!uid)throw new Error('Inicia sesión');const bitmap=await loadPhoto(file);const scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);const ctx=canvas.getContext('2d');if(!ctx)throw new Error('No se pudo preparar la foto');ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);if ('close' in bitmap) bitmap.close();const preview=canvas.toDataURL('image/jpeg',0.7);const id=crypto.randomUUID(),path=`${uid}/${paradaId}/${id}.jpg`;const foto={id,parada_id:paradaId,tipo:selectedType,url:path,fecha_hora:new Date().toISOString()};const local={...foto,preview};cacheSet('stop-photos:'+paradaId,[...cacheGet<Photo[]>('stop-photos:'+paradaId,[]),local]);enqueue({kind:'photo',path,dataUrl:preview,foto});setPhotos((p)=>[...p,local]);toast.success('Foto guardada');}catch(e){toast.error((e as Error).message);}}}
 return <section className="my-5 space-y-3">{!readOnly && <input ref={input} type="file" accept="image/*" capture="environment" multiple className="hidden" onChange={(e)=>{void add(e.target.files);e.target.value='';}}/>}{(['entregado','recogido'] as const).map((t)=><div key={t}>{readOnly ? <h4 className="text-sm font-bold">Fotos de lo {t}</h4> : <Button variant="outline" size="xl" className="w-full px-3 text-base" onClick={()=>{tipo.current=t;input.current?.click();}}><Camera/>Foto de lo {t}</Button>}<div className="mt-2 grid grid-cols-3 gap-2">{photos.filter((f)=>f.tipo===t).map((f)=><a href={f.preview} key={f.id} target="_blank" rel="noreferrer"><img src={f.preview} alt={`Foto de lo ${t}`} className="aspect-square w-full rounded-md object-cover"/></a>)}</div></div>)}</section>;
}
async function loadPhoto(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') { try { return await createImageBitmap(file); } catch { /* Mobile camera format fallback. */ } }
  const url=URL.createObjectURL(file);
  try { const img=new Image();img.src=url;await img.decode();return img; } finally { URL.revokeObjectURL(url); }
}

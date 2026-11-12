import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { supabase } from '@/integrations/supabase/client';
import { cacheGet, cacheSet, enqueue, getQueue } from '@/lib/offline';
type Photo = { id:string; parada_id:string; tipo:'entregado'|'recogido'; url:string; fecha_hora:string; preview:string };
export function StopPhotos({ paradaId, readOnly = false }: { paradaId:string; readOnly?:boolean }) {
 const [photos,setPhotos]=useState<Photo[]>([]);
 const camera=useRef<HTMLInputElement>(null),gallery=useRef<HTMLInputElement>(null);
 const tipo=useRef<Photo['tipo']>('entregado'), replacing=useRef<Photo | null>(null);
 const key='stop-photos:'+paradaId;
 useEffect(()=>{let active=true;const load=async()=>{
   const cached=cacheGet<Photo[]>(key,[]);if(active)setPhotos(cached);
   const pending=getQueue().some(op => (op.kind==='photo' && op.foto['parada_id']===paradaId) || op.kind==='photo-delete' || (op.kind==='update'&&op.table==='fotos'));
   if(!navigator.onLine||pending)return;
   const {data,error}=await supabase.from('fotos').select('*').eq('parada_id',paradaId);if(error||!data)return;
   const signed=await supabase.storage.from('fotos').createSignedUrls(data.map(f=>f.url),3600);
   const remote=data.map((f,i)=>({...f,parada_id:paradaId,tipo:f.tipo as Photo['tipo'],preview:signed.data?.[i]?.signedUrl||cached.find(c=>c.id===f.id)?.preview||''}));
   if(active){setPhotos(remote);cacheSet(key,remote);}
 };void load();const refresh=()=>void load();window.addEventListener('rl:synced',refresh);
 const channel=supabase.channel(`photos-${paradaId}-${crypto.randomUUID()}`).on('postgres_changes',{event:'*',schema:'public',table:'fotos',filter:`parada_id=eq.${paradaId}`},refresh).subscribe();
 const timer=setInterval(refresh,30000);return()=>{active=false;clearInterval(timer);window.removeEventListener('rl:synced',refresh);void supabase.removeChannel(channel);};},[paradaId,key]);
 function saveLocal(next:Photo[]){cacheSet(key,next);setPhotos(next);}
 async function add(files:FileList|null){if(!files)return;const selectedType=tipo.current;const previous=replacing.current;replacing.current=null;
 for(const file of Array.from(files).slice(0,previous?1:undefined)){try{
 const {data}=await supabase.auth.getSession();const uid=data.session?.user.id;if(!uid)throw new Error('Inicia sesión');
 const bitmap=await loadPhoto(file),scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height));
 const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('No se pudo preparar la foto');ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);if('close' in bitmap)bitmap.close();
 const preview=canvas.toDataURL('image/jpeg',0.7),id=previous?.id||crypto.randomUUID(),path=`${uid}/${paradaId}/${crypto.randomUUID()}.jpg`;
 const foto={id,parada_id:paradaId,tipo:selectedType,url:path,fecha_hora:previous?.fecha_hora||new Date().toISOString()};
 enqueue({kind:'photo',path,dataUrl:preview,foto,previousPath:previous?.url});
 saveLocal([...cacheGet<Photo[]>(key,[]).filter(p=>p.id!==id),{...foto,preview}]);toast.success(previous?'Foto reemplazada':'Foto guardada');
 }catch(e){toast.error((e as Error).message);}}}
 function remove(photo:Photo){if(!window.confirm('¿Eliminar esta foto?'))return;try{enqueue({kind:'photo-delete',rowId:photo.id,path:photo.url});saveLocal(cacheGet<Photo[]>(key,[]).filter(p=>p.id!==photo.id));}catch(e){toast.error((e as Error).message);}}
 return <section className="my-5 space-y-3">
 {!readOnly&&<><input ref={camera} aria-label="Foto desde cámara" type="file" accept="image/*" capture="environment" className="hidden" onChange={e=>{void add(e.target.files);e.target.value='';}}/><input ref={gallery} aria-label="Foto desde galería" type="file" accept="image/*" multiple className="hidden" onChange={e=>{void add(e.target.files);e.target.value='';}}/></>}
 {(['entregado','recogido'] as const).map(t=><div key={t}><h4 className="mb-2 text-sm font-bold">Fotos de lo {t}</h4>{!readOnly&&<div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={()=>{tipo.current=t;replacing.current=null;camera.current?.click();}}><Camera/>Cámara</Button><Button variant="outline" className="flex-1" onClick={()=>{tipo.current=t;replacing.current=null;gallery.current?.click();}}><ImagePlus/>Galería / archivo</Button></div>}
 <div className="mt-2 grid grid-cols-3 gap-2">{photos.filter(f=>f.tipo===t).map(f=><div key={f.id}><a href={f.preview} target="_blank" rel="noreferrer"><img src={f.preview} alt={`Foto de lo ${t}`} className="aspect-square w-full rounded-md object-cover"/></a>{!readOnly&&<div className="flex justify-between"><Button variant="ghost" size="icon" title="Reemplazar foto" aria-label={`Reemplazar foto de lo ${t}`} onClick={()=>{tipo.current=t;replacing.current=f;gallery.current?.click();}}><Pencil/></Button><Button variant="ghost" size="icon" title="Eliminar foto" aria-label={`Eliminar foto de lo ${t}`} onClick={()=>remove(f)}><Trash2/></Button></div>}</div>)}</div></div>)}
 </section>;
}
async function loadPhoto(file:File):Promise<ImageBitmap|HTMLImageElement>{
 if(typeof createImageBitmap==='function'){try{return await createImageBitmap(file);}catch{/* Mobile fallback. */}}
 const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();return img;}finally{URL.revokeObjectURL(url);}
}

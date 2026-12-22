import {env} from 'cloudflare:workers'
import {owner,out,canWrite} from '../common'
import {photos} from './reference'
export const dynamic='force-dynamic'
export async function GET(req:Request){
 const user=await owner()
 if(!user)return out({error:'Entre novamente.'},401)
 const id=new URL(req.url).searchParams.get('id')||''
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'self'"}
 if(/^ref[0-4]$/.test(id)){
  const n=Number(id[3])
  if(!photos[n])return out({},404)
  return new Response(Uint8Array.from(atob(photos[n]),s=>s.charCodeAt(0)),{headers:{...headers,'Content-Type':n===4?'application/pdf':'image/webp'}})
 }
 if(!/^[a-f0-9-]{36}$/.test(id))return out({},404)
 const obj=await env.BUCKET!.get(user+'/'+id)
 if(!obj)return out({},404)
 return new Response(obj.body as any,{headers:{...headers,'Content-Type':obj.httpMetadata?.contentType||'application/octet-stream'}})
}
export async function POST(req:Request){
 const user=await owner()
 if(!user||!canWrite(req))return out({error:'Acesso restrito.'},403)
 const type=req.headers.get('content-type')||'',max=12*1024*1024
 if(Number(req.headers.get('content-length'))>max)return out({error:'Limite de 12 MB por arquivo.'},413)
 const data=await req.arrayBuffer(),b=new Uint8Array(data),h=String.fromCharCode(...b.slice(0,12))
 if(data.byteLength>max)return out({error:'Limite de 12 MB por arquivo.'},413)
 const allowed:Record<string,boolean>={'application/pdf':h.startsWith('%PDF-'),'image/jpeg':b[0]===255&&b[1]===216,'image/png':h.slice(1,4)==='PNG','image/webp':h.slice(8,12)==='WEBP','image/heic':h.includes('ftyp'),'image/heif':h.includes('ftyp')}
 if(!Object.hasOwn(allowed,type)||!allowed[type])return out({error:'Envie JPEG, PNG, WebP, HEIC ou PDF.'},400)
 const id=crypto.randomUUID()
 await env.BUCKET!.put(user+'/'+id,data,{httpMetadata:{contentType:type}})
 return out({id,type})
}

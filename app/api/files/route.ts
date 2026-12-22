import {access,readable,out,canWrite} from '../common'
import {database} from '../../../lib/autotech-db'
export const dynamic='force-dynamic'
const idValid=(s:string)=>/^(ref[0-4]|[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12})$/i.test(s)
const max=4*1024*1024
export async function GET(req:Request){
 const a=await access()
 if(!readable(a))return out({error:'Acesso restrito.'},a.role==='anonymous'?401:403)
 const id=new URL(req.url).searchParams.get('id')||''
 if(!idValid(id))return out({},404)
 const [obj]=await database()`select mime,payload from autotech_private.attachments where id=${id}`
 if(!obj)return out({},404)
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'self'",'Content-Type':obj.mime}
 return new Response(new Uint8Array(obj.payload),{headers})
}
export async function POST(req:Request){
 if((await access()).role!=='admin'||!canWrite(req))return out({error:'Somente o administrador pode anexar arquivos.'},403)
 const type=req.headers.get('content-type')||''
 if(Number(req.headers.get('content-length'))>max)return out({error:'Limite de 4 MB por arquivo.'},413)
 const data=await req.arrayBuffer(),b=new Uint8Array(data),h=String.fromCharCode(...b.slice(0,12))
 if(data.byteLength>max)return out({error:'Limite de 4 MB por arquivo.'},413)
 const allowed:Record<string,boolean>={'application/pdf':h.startsWith('%PDF-'),'image/jpeg':b[0]===255&&b[1]===216,'image/png':h.slice(1,4)==='PNG','image/webp':h.slice(8,12)==='WEBP','image/heic':h.includes('ftyp'),'image/heif':h.includes('ftyp')}
 if(!Object.hasOwn(allowed,type)||!allowed[type])return out({error:'Envie JPEG, PNG, WebP, HEIC ou PDF.'},400)
 const id=crypto.randomUUID()
 await database()`insert into autotech_private.attachments(id,mime,payload) values (${id},${type},${Buffer.from(data)})`
 return out({id,type})
}

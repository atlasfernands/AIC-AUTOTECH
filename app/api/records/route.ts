import {env} from 'cloudflare:workers'
import {owner,out,canWrite} from '../common'
import {seeds} from '../../seed'
import {valid} from '../../domain'
export const dynamic='force-dynamic'
export async function GET(req:Request){
 const user=await owner()
 if(!user)return out({error:'Entre com a sua conta do ChatGPT.'},401)
 const id=new URL(req.url).searchParams.get('history'),db=env.DB!
 const res=id?await db.prepare('SELECT body FROM cards WHERE owner=? AND id=? ORDER BY rev DESC').bind(user,id).all<{body:string}>():await db.prepare('SELECT c.body FROM cards c JOIN (SELECT id, MAX(rev) AS rev FROM cards WHERE owner=? GROUP BY id) s ON c.id=s.id AND c.rev=s.rev WHERE c.owner=?').bind(user,user).all<{body:string}>()
 const rows=res.results.map(c=>JSON.parse(c.body))
 if(id)return out(Object.hasOwn(seeds,id)?[...rows,seeds[id]]:rows)
 return out({...seeds,...Object.fromEntries(rows.map(v=>[v.id,v]))})
}
export async function POST(req:Request){
 const user=await owner()
 if(!user||!canWrite(req))return out({error:'Acesso restrito.'},403)
 const list=await req.json() as any[]
 if(!Array.isArray(list)||!list.length||list.length>80||!list.every(valid))return out({error:'Confira os campos obrigatórios e a fonte da informação.'},400)
 const db=env.DB!,now=new Date().toISOString()
 const rows=list.map(c=>({...c,changed:now,rev:c.rev+1}))
 try{await db.batch(rows.map(c=>db.prepare('INSERT INTO cards (owner,id,rev,body) VALUES (?,?,?,?)').bind(user,c.id,c.rev,JSON.stringify(c))))}
 catch(e){if(String(e).includes('UNIQUE'))return out({error:'Outra versão foi salva. Atualize a página para conferir.'},409);throw e}
 return out(rows)
}

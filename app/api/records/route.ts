import {access,readable,out,canWrite} from '../common'
import {seeds} from '../../seed'
import {valid} from '../../domain'
import {database} from '../../../lib/autotech-db'

export const dynamic='force-dynamic'
export async function GET(req:Request){
 const a=await access()
 if(!readable(a))return out({error:'Entre com uma conta aprovada para consultar a oficina.'},a.role==='anonymous'?401:403)
 const id=new URL(req.url).searchParams.get('history'),db=database()
 const rows=id?await db`select body from autotech_private.cards where id=${id} order by rev desc`:await db`select distinct on (id) body from autotech_private.cards order by id,rev desc`
 if(id){
  const history=rows.map(row=>row.body)
  return out(Object.hasOwn(seeds,id)&&!history.some(c=>c.rev===seeds[id].rev)?[...history,seeds[id]]:history)
 }
 return out({...seeds,...Object.fromEntries(rows.map(({body})=>[body.id,body]))})
}
export async function POST(req:Request){
 const a=await access()
 if(a.role!=='admin'||!canWrite(req))return out({error:'Somente o administrador pode editar.'},403)
 const list=await req.json().catch(()=>null)
 if(!Array.isArray(list)||!list.length||list.length>80||!list.every(c=>valid(c)&&Number.isSafeInteger(c.rev)&&c.rev>=0&&c.rev<2147483647)||new Set(list.map(c=>c.id)).size!==list.length)return out({error:'Confira os campos obrigatórios e a fonte da informação.'},400)
 const db=database(),now=new Date().toISOString()
 const rows=list.map(c=>({...c,changed:now,rev:c.rev+1}))
 try{
  await db.begin(async t=>{
   for(const c of rows){
    const [found]=await t`select max(rev) as rev from autotech_private.cards where id=${c.id}`
    if((found.rev??seeds[c.id]?.rev??0)!==c.rev-1)throw Error('REVISION_CONFLICT')
    await t`insert into autotech_private.cards (id,rev,body) values (${c.id},${c.rev},${t.json(c)})`
   }
  })
 }catch(e){
  if((e as {code?:string}).code==='23505'||(e as Error).message==='REVISION_CONFLICT')return out({error:'Outra versão foi salva. Atualize a página para conferir.'},409)
  throw e
 }
 return out(rows)
}

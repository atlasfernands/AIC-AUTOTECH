import {access,canWrite,out} from '../common'
import {emailValid,hashToken,issueToken} from '../../../lib/autotech-auth'
import {database} from '../../../lib/autotech-db'
export const dynamic='force-dynamic'
export async function GET(){
 if((await access()).role!=='admin')return out({error:'Somente o administrador.'},403)
 return out(await database()`select email,case when active then 'Liberado' else 'Revogado' end as status from autotech_private.accounts where role='reader' union all
 select email,'Convite pendente' as status from autotech_private.invites where expires_at>now() order by email`)
}
export async function POST(req:Request){
 const actor=await access()
 if(!canWrite(req)||actor.role!=='admin')return out({error:'Somente o administrador.'},403)
 const body=(await req.json().catch(()=>null)) as {action?:string,email?:unknown}|null
 const email=typeof body?.email==='string'?body.email.trim().toLowerCase():''
 if(!emailValid(email)||email===actor.email||!['approve','revoke'].includes(body?.action||''))return out({error:'Informe um e-mail válido de outra pessoa.'},400)
 const db=database()
 return db.begin(async t=>{
  if(body?.action==='revoke'){
   await t`delete from autotech_private.invites where email=${email}`
   await t`update autotech_private.accounts set active=false where email=${email} and role='reader'`
   await t`delete from autotech_private.sessions where email=${email}`
   return out({ok:true})
  }
  const [existing]=await t`update autotech_private.accounts set active=true where email=${email} and role='reader' returning email`
  if(existing)return out({ok:true})
  const code=issueToken()
  await t`insert into autotech_private.invites(email,token_hash,expires_at) values(${email},${hashToken(code)},now()+ interval '7 days') on conflict(email) do update set token_hash=excluded.token_hash,expires_at=excluded.expires_at`
  return out({ok:true,code})
 })
}

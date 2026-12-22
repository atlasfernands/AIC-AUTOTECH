import {access,canWrite,out} from '../common'
import {checkPassword,emailValid,hashToken,passwordHash,sameToken,signIn,signOut,validToken} from '../../../lib/autotech-auth'
import {database} from '../../../lib/autotech-db'
export const dynamic='force-dynamic'
export async function GET(){
 try{return out(await access())}catch{return out({error:'A oficina está em configuração.'},503)}
}
export async function POST(req:Request){
 if(!canWrite(req))return out({error:'Acesso restrito.'},403)
 const body=await req.json().catch(()=>null) as {action?:string,email?:unknown,password?:unknown,code?:unknown}|null
 if(!body)return out({error:'Dados inválidos.'},400)
 if(body.action==='logout'){await signOut();return out({ok:true})}
 const email=typeof body.email==='string'?body.email.trim().toLowerCase():''
 const password=typeof body.password==='string'?body.password:''
 if(!emailValid(email)||!password||password.length>128)return out({error:'Confira o e-mail e a senha.'},400)
 const db=database()
 const ip=(req.headers.get('x-vercel-forwarded-for')||'local').split(',')[0].trim().slice(0,64)
 const ipKey=hashToken('ip:'+ip),emailKey=hashToken('email:'+email)
 const attempts=await db`insert into autotech_private.attempts(actor,since,attempts)
  values(${ipKey},now(),1),(${emailKey},now(),1)
  on conflict(actor) do update set
   attempts=case when attempts.since<now()-interval '15 minutes' then 1 else attempts.attempts+1 end,
   since=case when attempts.since<now()-interval '15 minutes' then now() else attempts.since end
  returning actor,attempts`
 if(attempts.some(row=>row.attempts>(row.actor===ipKey?80:12)))return out({error:'Muitas tentativas. Aguarde 15 minutos e tente novamente.'},429)
 if(body.action==='register'){
  const code=typeof body.code==='string'?body.code.trim():''
  if(!validToken(code)||password.length<12)return out({error:'Use o código de acesso e uma senha de pelo menos 12 caracteres.'},400)
  const admin=email===process.env.AUTOTECH_ADMIN_EMAIL?.trim().toLowerCase()&&sameToken(code,process.env.AUTOTECH_BOOTSTRAP_HASH||'')
  const [invite]=admin?[]:await db`select 1 from autotech_private.invites where email=${email} and token_hash=${hashToken(code)} and expires_at>now()`
  if(!admin&&!invite)return out({error:'Código inválido, vencido ou já utilizado.'},403)
  const hashed=await passwordHash(password)
  const created=await db.begin(async t=>{
   const [existing]=await t`select 1 from autotech_private.accounts where email=${email}`
   if(existing)return false
   if(!admin){
    const rows=await t`delete from autotech_private.invites where email=${email} and token_hash=${hashToken(code)} and expires_at>now() returning email`
    if(!rows.length)return false
   }
   const rows=await t`insert into autotech_private.accounts(email,password_hash,role) values (${email},${hashed},${admin?'admin':'reader'}) on conflict do nothing returning email`
   return !!rows.length
  })
  if(!created)return out({error:'Conta já existente ou código já utilizado.'},409)
 }else if(body.action==='login'){
  const [account]=await db`select password_hash,active from autotech_private.accounts where email=${email}`
  if(!await checkPassword(password,account?.password_hash)||!account?.active)return out({error:'Conta não disponível ou senha incorreta.'},401)
 }else return out({error:'Ação inválida.'},400)
 await signIn(email)
 await db`delete from autotech_private.attempts where actor=${emailKey}`
 return out({ok:true})
}

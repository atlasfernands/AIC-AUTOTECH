import 'server-only'
import {cookies} from 'next/headers'
import {createHash,randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {database} from './autotech-db'
const derive=promisify(scrypt)
const cookie='aic-autotech-session'
const lifetime=60*60*24*7
export const hashToken=(s:string)=>createHash('sha256').update(s).digest('hex')
export const issueToken=()=>randomBytes(32).toString('base64url')
export const emailValid=(s:string)=>s.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
export const validToken=(s:string)=>/^[A-Za-z0-9_-]{43}$/.test(s)
export function sameToken(input:string,hash:string){
 return /^[a-f0-9]{64}$/.test(hash)&&timingSafeEqual(Buffer.from(hashToken(input),'hex'),Buffer.from(hash,'hex'))
}
export async function passwordHash(password:string,hash?:string){
 const salt=hash?.split(':')[0]||randomBytes(16).toString('hex')
 const derived=(await derive(password,salt,64)) as Buffer
 return salt+':'+derived.toString('hex')
}
export async function checkPassword(password:string,hash?:string){
 const fallback='0'.repeat(32)+':'+ '0'.repeat(128)
 const actual=await passwordHash(password,hash||fallback)
 return Boolean(hash)&&timingSafeEqual(Buffer.from(actual),Buffer.from(hash||fallback))
}
export async function access(){
 const raw=(await cookies()).get(cookie)?.value||''
 if(!validToken(raw))return {role:'anonymous',email:''} as const
 const [r]=await database()`select a.email,a.role from autotech_private.sessions s
 join autotech_private.accounts a using(email)
 where s.token_hash=${hashToken(raw)} and s.expires_at>now() and a.active`
 if(!r||!['admin','reader'].includes(r.role))return {role:'anonymous',email:''} as const
 return {role:r.role as 'admin'|'reader',email:r.email as string}
}
export async function signIn(email:string){
 const db=database(),raw=issueToken()
 await db`insert into autotech_private.sessions(token_hash,email,expires_at) values (${hashToken(raw)},${email},now()+ interval '7 days')`
 ;(await cookies()).set(cookie,raw,{secure:process.env.NODE_ENV==='production',httpOnly:true,sameSite:'lax',path:'/',maxAge:lifetime})
}
export async function signOut(){
 const jar=await cookies(),raw=jar.get(cookie)?.value||''
 if(validToken(raw))await database()`delete from autotech_private.sessions where token_hash=${hashToken(raw)}`
 jar.delete(cookie)
}
export const readable=(a:Awaited<ReturnType<typeof access>>)=>a.role==='admin'||a.role==='reader'

'use client'
import {useState} from 'react'
export default function SignIn(){
 const [mode,setMode]=useState('login'),[busy,setBusy]=useState(false),[note,setNote]=useState('')
 async function submit(e:React.SubmitEvent<HTMLFormElement>){
  e.preventDefault();setBusy(true);setNote('')
  const data=new FormData(e.currentTarget)
  try{
   const res=await fetch('/api/session',{method:'POST',headers:{'content-type':'application/json','x-autotech':'1'},body:JSON.stringify({action:mode,email:data.get('email'),password:data.get('password'),code:data.get('code')})})
   const result=await res.json() as {error?:string,ok?:boolean,message?:string}
   if(!res.ok)throw Error(result.error)
   if(result.ok)location.replace('/')
   else setNote(result.message||"Cadastro recebido.")
  }catch(e){setNote(e instanceof Error?e.message:'Não foi possível entrar agora.')}finally{setBusy(false)}
 }
 return <main className="aic-auth"><section className="panel inset stack">
  <h1>AIC AutoTech</h1><p>Oficina privada. Para criar conta, peça um código de convite ao Atlas.</p>
  <form className="stack" onSubmit={submit}>
   <label>E-mail<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>
   <label>Senha<input name="password" type="password" autoComplete={mode==='login'?'current-password':'new-password'} required minLength={mode==='login'?1:12} maxLength={128}/></label>
   {mode==='register'&&<label>Código de convite<input name="code" required minLength={43} maxLength={43} autoComplete="off"/></label>}
   <button className="btn primary" disabled={busy}>{busy?'Aguarde…':mode==='login'?'Entrar':'Criar conta'}</button>
  </form>
  <button className="btn" type="button" disabled={busy} onClick={()=>{setMode(mode==='login'?'register':'login');setNote('')}}>{mode==='login'?'Criar conta':'Já tenho conta'}</button>
  {note&&<p role="status">{note}</p>}
 </section></main>
}

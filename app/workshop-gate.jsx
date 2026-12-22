'use client'
import {useEffect,useState} from 'react'
import Workshop from './workshop'

export async function logout(){
 await fetch('/api/session',{method:'POST',headers:{'content-type':'application/json','x-autotech':'1'},body:JSON.stringify({action:'logout'})})
 location.replace('/entrar')
}
export default function WorkshopGate(){
 const [auth,set]=useState(null)
 useEffect(()=>{fetch('/api/session',{cache:'no-store'}).then(async r=>{const body=await r.json();if(r.ok&&body.role==='anonymous'){location.replace('/entrar');return}set(body)}).catch(()=>set({error:'Não foi possível abrir a oficina.'}))},[])
 if(auth?.role==='admin'||auth?.role==='reader')return <Workshop account={auth}/>
 return <main className="aic-auth"><section className="panel inset stack">
  <h1>AIC AutoTech</h1>
  {!auth?<p role="status">Verificando acesso…</p>:auth.error?<><p>{auth.error}</p><button className="btn" onClick={()=>location.reload()}>Tentar novamente</button></>:<><p>A sua conta ainda não tem acesso. Peça um convite ao Atlas.</p><button className="btn" onClick={()=>location.reload()}>Conferir novamente</button><button className="btn" onClick={logout}>Sair</button></>}
 </section></main>
}

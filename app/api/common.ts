import {getChatGPTUser} from '../chatgpt-auth'
export async function owner(){
 const u=await getChatGPTUser()
 return u?.userId||(process.env.NODE_ENV==='development'?'preview-only':'')
}
export const out=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}})
export const canWrite=(r:Request)=>r.headers.get('x-autotech')==='1'&&(!r.headers.get('sec-fetch-site')||r.headers.get('sec-fetch-site')==='same-origin')

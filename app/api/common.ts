export {access,readable} from '../../lib/autotech-auth'
export const out=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}})
export const canWrite=(r:Request)=>r.headers.get('x-autotech')==='1'&&(!r.headers.get('sec-fetch-site')||r.headers.get('sec-fetch-site')==='same-origin')

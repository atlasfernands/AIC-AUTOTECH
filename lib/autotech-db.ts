import 'server-only'
import postgres, {type Sql} from 'postgres'
import {SUPABASE_CA} from './autotech-db-ca'

let pool:Sql|undefined
export function database(){
 const url=process.env.AUTOTECH_DATABASE_URL
 if(!url)throw Error('AutoTech database not configured')
 return pool??=postgres(url,{ssl:{ca:SUPABASE_CA,rejectUnauthorized:true,servername:new URL(url).hostname},prepare:false,max:2,idle_timeout:20,connect_timeout:10})
}

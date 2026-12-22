import fs from 'node:fs/promises'
import postgres from 'postgres'
import {valid} from '../app/domain.js'

const file=process.argv[2]
if(!file)throw Error('Uso: node scripts/import-autotech.mjs CAMINHO.json [--check]')
const pack=JSON.parse(await fs.readFile(file,'utf8'))
if(pack.format!=='AIC-1'||!Array.isArray(pack.records)||!pack.records.length||!pack.history||!pack.assets)throw Error('Cópia AIC-1 inválida.')
const current=new Map()
const versions=new Map()
const attachments=new Map()
const canonical=o=>Array.isArray(o)?o.map(canonical):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canonical(o[k])])):o
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b))
function add(card){
 if(!valid(card)||!Number.isSafeInteger(card.rev)||card.rev<0)throw Error('Ficha ou revisão inválida: '+card?.id)
 const key=JSON.stringify([card.id,card.rev])
 if(versions.has(key)&&!equal(versions.get(key),card))throw Error('Duas versões diferentes usam o mesmo ID e revisão: '+card.id)
 versions.set(key,card)
}
for(const card of pack.records){
 add(card)
 if(current.has(card.id))throw Error('ID repetido na base atual.')
 current.set(card.id,card)
}
for(const [id,history] of Object.entries(pack.history)){
 if(!Array.isArray(history)||!current.has(id))throw Error('Histórico sem ficha: '+id)
 for(const card of history){
  if(card.id!==id||card.rev>current.get(id).rev)throw Error('Histórico não corresponde à ficha: '+id)
  add(card)
 }
}
for(const [id,data] of Object.entries(pack.assets)){
 if(!/^(ref[0-4]|[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12})$/i.test(id))throw Error('ID de anexo inválido.')
 const m=/^data:(image\/(?:jpeg|png|webp|heic|heif)|application\/pdf);base64,([A-Za-z0-9+/]+={0,2})$/.exec(data)
 if(!m)throw Error('Anexo inválido: '+id)
 const bytes=Buffer.from(m[2],'base64')
 if(!bytes.length||bytes.toString('base64')!==m[2]||bytes.length>4*1024*1024)throw Error('Anexo corrompido ou acima do limite: '+id)
 attachments.set(id,{mime:m[1],bytes})
}
for(const card of versions.values())for(const {id} of card.files??[])if(!attachments.has(id))throw Error('Anexo ausente: '+id)
console.log(JSON.stringify({fichas:current.size,revisoes:versions.size,anexos:attachments.size,maiorAnexo:Math.max(0,...Array.from(attachments.values(),a=>a.bytes.length))}))
if(process.argv.includes('--check'))process.exit(0)
if(!process.env.AUTOTECH_DATABASE_URL)throw Error('Configure AUTOTECH_DATABASE_URL.')
const sql=postgres(process.env.AUTOTECH_DATABASE_URL,{ssl:'verify-full',prepare:false,max:1})
try{
 await sql.begin(async t=>{
  const found=await t`select id,rev,body from autotech_private.cards`
  for(const v of found)if(!versions.has(JSON.stringify([v.id,v.rev]))||!equal(versions.get(JSON.stringify([v.id,v.rev])),v.body))throw Error('O destino já tem dados diferentes. Nenhum registro foi alterado.')
  const stored=await t`select id,mime,payload from autotech_private.attachments`
  for(const v of stored){
   const a=attachments.get(v.id)
   if(!a||a.mime!==v.mime||!a.bytes.equals(v.payload))throw Error('O destino já tem anexos diferentes.')
  }
  for(const a of Array.from(versions.values()))await t`insert into autotech_private.cards(id,rev,body) values (${a.id},${a.rev},${t.json(a)}) on conflict do nothing`
  for(const [id,a] of attachments)await t`insert into autotech_private.attachments(id,mime,payload) values (${id},${a.mime},${a.bytes}) on conflict do nothing`
  const [count]=await t`select (select count(distinct id) from autotech_private.cards) as records,(select count(*) from autotech_private.cards) as versions,(select count(*) from autotech_private.attachments) as attachments`
  if(Number(count.records)!==current.size||Number(count.versions)!==versions.size||Number(count.attachments)!==attachments.size)throw Error('Contagem diferente da cópia. Importação revertida.')
 })
 console.log('Importação confirmada.')
}finally{await sql.end()}

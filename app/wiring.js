import {norm,uid} from './domain.js'
const example='Informe um fio, a tomada e a função. Exemplo fictício: fio 7 da tomada X1 aciona a lâmpada.'
function stop(msg=example){throw Error(msg)}
const key=s=>norm(s).trim().replace(/\s+/g,' ')
const socket=s=>key(s).replace(/^(tomada|conector|plug)\s+/,'').replace(/^([a-z]+) (\d+)$/,'$1$2')
const wire=s=>key(s).replace(/^fio\s+/,'').replace(/\s*(?:\/|com (?:listra |faixa )?| listra | faixa )\s*/g,'/')
const colors=/^(amarel[oa]|verd[e]|azul|vermelh[oa]|branc[oa]|pret[oa]|cinza|rox[oa]|rosa|marrom|laranja|violeta|bege)$/
// Only accept literal spans from the note, never model-generated identifiers.
async function extract(text){
 const api=globalThis.LanguageModel
 if(!api)return null
 let session
 try{
  const opts={expectedOutputs:[{type:'text',languages:['en']}]}
  if(await api.availability(opts)!=='available')return null
  session=await api.create(opts)
  const result=await session.prompt('Extract one Portuguese wiring statement. Return JSON only {"wire":"literal identifier after fio","socket":"literal identifier after tomada or conector","fn":"literal function including action verb"}. Copy exact contiguous substrings, never translate or infer. Return {} if unclear. Data: '+JSON.stringify(text),{signal:AbortSignal.timeout(8000)})
  const v=JSON.parse(result.replace(/^\x60{3}(json)?|\x60{3}$/gi,'').trim())
  if(['wire','socket','fn'].every(k=>typeof v[k]==='string'&&v[k].trim()&&text.includes(v[k])))return v
 }catch{}finally{session?.destroy()}
}
export async function parseNote(raw){
 const text=raw.trim().replace(/[.!]+$/,'').replace(/\s+/g,' ')
 if(/[?;]|\b(nao|acho|talvez|sera|apague|exclua|carro|onibus|veiculo|euro|chassi|modelo|ou)\b/.test(norm(text))||text.match(/\bfio\b/gi)?.length!==1||text.match(/\b(tomada|conector|plug)\b/gi)?.length!==1)stop()
 const s=text.match(/\b(?:tomada|conector|plug)\s+([a-z]+\s?\d+[\w.-]*|[\w-]+)/i)
 if(!s||/^(do|da|de|tal|que)$/i.test(s[1]))stop()
 const pin=text.match(/\bpino\s*([a-z]?\d+)\b/i)?.[1]||''
 const ai=await extract(text)
 const rest=text.replace(s[0],' ').replace(/\bpino\s*[a-z]?\d+\b/i,' ').replace(/\s+/g,' ').trim()
 const m=rest.match(/^(?:o |na |no |a |, )*fio\s+(.+?)\s*(?:\b(?:da|do|na|no|de)\s+)?(?:[,:=-]\s*|(?:é |faz |serve (?:pra|para) |tem a função de )|(?=(?:aciona|alimenta|liga|comanda|controla|sinaliza|manda|envia|leva|recebe|vai|indica|ativa|desliga|atERRA|dá|retorna|fornece|faz)\b))(.+)$/i)
 let id=m?.[1]?.trim(),fn=m?.[2]?.trim(),used=false
 if(ai&&socket(ai.socket)===socket(s[1])&&text.endsWith(ai.fn)&&key(text).includes('fio '+key(ai.wire))&&(!id||wire(id)===wire(ai.wire))&&(!fn||ai.fn.endsWith(fn))){
  id=ai.wire;fn=ai.fn;used=true
 }
 if(!id||!fn||fn.length<3||/^(tal|qual|que|x+x+)$/.test(key(id))||!wire(id).split('/').every((x,i)=>colors.test(x)||(!i&&/^[a-z]*\d+[\w.-]*$/.test(x)))||/\b(tomada|conector|pino|fio)\b/i.test(fn))stop()
 return {id,fn,pin,plug:s[1],text,used}
}
export function plan(note,all,model,vehicle,author){
 const {id,fn,pin,plug,text}=note
 const local=all.filter(v=>!v.removed&&v.model===model&&(v.vehicle||'')===(vehicle||''))
 const unique=list=>{if(list.length>1)stop('Encontrei mais de uma correspondência. Confira as fichas na árvore antes de alterar.');return list[0]}
 const make=(kind,name,type)=>({id:uid(),rev:0,kind,name,type,model,vehicle,author,files:[],review:'Em investigação',source:'Relato de oficina',notes:text})
 const conn=unique(local.filter(v=>v.kind==='part'&&v.type==='Conector'&&socket(v.name)===socket(plug)))
 const c=conn||make('part',socket(plug).toUpperCase(),'Conector')
 const edges=local.filter(v=>v.kind==='link'&&[v.from,v.to].includes(c.id))
 const other=e=>local.find(v=>v.id===(e.from===c.id?e.to:e.from))
 const pinKey=e=>e.from===c.id?'pin1':'pin2'
 const same=v=>v&&[v.wire,v.name,[v.color,v.stripe].filter(Boolean).join('/')].some(x=>wire(x)===wire(id))
 const hits=edges.filter(e=>same(e)||same(other(e)))
 const edge=unique(pin?hits.filter(e=>!e[pinKey(e)]||key(e[pinKey(e)])===key(pin)):hits)
 if(pin&&edges.some(e=>e!==edge&&key(e[pinKey(e)])===key(pin)))stop('Esse pino já tem outra ligação. Confira a tomada na árvore.')
 const prior=edge&&other(edge)
 if(edge&&(!prior||prior.type!=='Fio'||!same(prior)||local.some(e=>e.kind==='link'&&e!==edge&&[e.from,e.to].includes(prior.id))))stop('Essa ligação envolve outros componentes. Revise a ficha na árvore.')
 const [color,stripe]=wire(id).split('/')
 const attrs={wire:id,...(colors.test(color)?{color,stripe:stripe||''}:{}),system:c.system||''}
 const w=prior||{...make('part','Fio '+id,'Fio'),...attrs}
 const l=edge||{...make('link',fn),...attrs,from:c.id,to:w.id}
 const update=v=>({...v,fn,author,review:'Em investigação',notes:v.rev||v===prior||v===edge?[v.notes,'Relato de oficina • '+text].filter(Boolean).join('\n'):text})
 const cards=[...(!conn?[c]:[]),update(w),{...update(l),name:l.name===l.fn?fn:l.name,...(pin?{[pinKey(l)]:pin}:{})}]
 const unchanged=edge&&[w,l].every(v=>key(v.fn)===key(fn))&&(!pin||key(l[pinKey(l)])===key(pin))
 return {cards:unchanged?[]:cards,connector:c.id,wire:w.id,old:edge&&(l.fn||w.fn||l.name),protected:[w,l].some(v=>v.review==='Validado'),summary:[c.name,pin&&'Pino '+pin,w.name,fn].filter(Boolean).join(' · ')}
}

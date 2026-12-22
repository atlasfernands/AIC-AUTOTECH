export const kinds={model:'Modelo',vehicle:'Veículo',board:'Central',part:'Componente',link:'Conexão',incident:'Ocorrência',guide:'Procedimento',doc:'Documento',setup:'Configurações'}
export const reviews=['Em investigação','Validado','Não cadastrado'],states=['Aberto','Em investigação','Aguardando','Resolvido','Reincidente'],types=['Fusível','Relé','Diodo','Módulo','Conector','Pino','Sensor','Fio','Emenda','Alimentação','Massa','Atuador','Outro']
export const baseSteps=['Identificar veículo e sistema','Registrar sintomas e códigos de falha','Verificar alimentação e aterramento','Conferir fusíveis e relés','Inspecionar conectores e chicote','Registrar medições conforme o manual','Confirmar a causa','Validar o reparo e registrar a solução']
export const checks=(s=baseSteps)=>s.map(text=>({text,result:'Pendente',note:'',condition:''}))
export const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
export const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date())
export const fmt=s=>s?s.slice(0,10).split('-').reverse().join('/'):'Sem data'
export const src=id=>'/api/files?id='+encodeURIComponent(id)
export const uid=()=>crypto.randomUUID()
export const collect=list=>Object.fromEntries(list.map(v=>[v.id,v]))
export const clean=s=>s.split('\n').map(x=>x.trim()).filter(Boolean)
export const join=(...s)=>s.filter(Boolean).join(' · ')
export const label=v=>v?join(v.name,v.euro):'Não cadastrado'
export const unique=a=>[...new Set(a.filter(Boolean))].sort()
export const refs=['model','vehicle','part','from','to','board','doc','guide']
export function match(v,d,q){
 const m=d[v.model],text=norm(JSON.stringify([Object.values(v),kinds[v.kind],...refs.map(k=>d[v[k]]?.name),m?.brand,m?.body,m?.euro,m?.engine,m?.chassis]).replace(/["{},:]/g,' '))
 return norm(q).trim().split(/\s+/).every(x=>text.includes(x))
}
export function reason(a,b){
 const names={vehicle:'mesmo veículo',model:'mesmo modelo',system:'mesmo sistema',part:'mesmo componente',module:'mesmo módulo',test:'mesmo teste',repair:'mesma solução'}
 const r=Object.keys(names).filter(k=>a[k]&&a[k]===b[k]&&a[k]!=='pendente').map(k=>names[k])
 if(a.dtc&&b.dtc&&norm(a.dtc).split(/[\s,;]+/).some(i=>i&&norm(b.dtc).split(/[\s,;]+/).includes(i)))r.push('código em comum')
 if(norm(a.name+' '+(a.symptoms||'')).split(/\W+/).some(i=>i.length>4&&norm(b.name+' '+(b.symptoms||'')).includes(i)))r.push('sintomas semelhantes')
 return r
}
export function connectionSides(id,links){
 return {incoming:links.filter(e=>!e.removed&&e.to===id),outgoing:links.filter(e=>!e.removed&&e.from===id)}
}
export function trace(start,links,closed=[]){
 const seen=new Set([start]),edges=new Set(),rows=[]
 function walk(id,depth,edge,repeat){
  rows.push({id,depth,edge,repeat})
  if(closed.includes(id)||repeat)return
  links.filter(e=>e.from===id||e.to===id).forEach(e=>{
   if(edges.has(e.id))return
   edges.add(e.id)
   const next=e.to===id?e.from:e.to,visited=seen.has(next)
   seen.add(next);walk(next,depth+1,e,visited)
  })
 }
 if(start)walk(start,0)
 return rows
}
export function valid(c){
 if(!c||!Object.hasOwn(kinds,c.kind)||typeof c.name!=='string'||!c.name.trim()||typeof c.id!=='string'||!/^[a-zA-Z0-9_-]{1,90}$/.test(c.id)||c.id in Object.prototype||!Number.isSafeInteger(c.rev)||c.rev<0||JSON.stringify(c).length>110000)return false
 if(c.review==='Validado'&&!c.source?.trim()&&!c.files?.length)return false
 if(c.kind==='link'&&(!c.from||!c.to||c.from===c.to))return false
 if(c.kind==='incident'&&(!c.vehicle||!c.date))return false
 if(c.files&&(!Array.isArray(c.files)||c.files.some(f=>!f||typeof f.name!=='string'||typeof f.type!=='string'||!/^(ref[0-4]|[a-f0-9-]{36})$/.test(f.id))))return false
 if(c.kind==='setup'&&(!c.user?.trim()||c.id!=='global'))return false
 return true
}
export const layouts={
 A:['- 03K03 30K04 30K11 01K01 -','30K12 03K02 30K07 10K01 22K06 10K13',
 '15F10 01F03 01F14 30F04 13F03','05F01 22F07 04F20 30F06 15F31','01F18 01F20 01F21 30F08 15F30','30F15 24F01 05F02 30F10 15F29','33F02 01F41 33F01 04F19 13F01','60F01 - 60F02 30F01 13F02',
 '33K02 30K01 30V04 03V01 13V09 13V08 01V01 13V07 01F02 30F05 30F07 30F09 30F11 30F12',
 '30K06 14K03 11K02 30K20 30K05 24K02','33K06 47K09 14K01 33K07 30K02 30K03'],
 B:['- 31K22 15K08 15K06 01K06 -','- 24K03 15K09 22K07 10K15 -',
 '- - 03V02 08F38 01F60','- - 14V05 - 01F58','- - 14V04 - 01F57','- - 14V03 - 01F56','- - 14V02 - 01F59','- - 14V01 - -',
 '10K06 22K04 - 20F04 20F03 75F01 22F01 20F01 47V04 47V03 47V02 47V01 63V01 22V01',
 '20K06 13K06 01K27 01K26 13K09 20K13','13K03 22K03 22K05 01K25 22K08 13K08']
}
export const extra={A:['12K04','12F08'],B:['15K19','60A04','20V06','02F06','15F07']}
export const position=(r,c)=>r<2?'Topo · '+(r+1)+'ª linha · coluna '+(c+1):r<8?'Bloco central · coluna '+(c+1)+' · posição '+(r-1):r===8?'Faixa inferior · posição '+(c+1):'Base · '+(r-8)+'ª linha · coluna '+(c+1)
export function photoXY(v){
 const points={'12K04':[649,198],'12F08':[391,230],'20V06':[486,334],'15K19':[184,469],'60A04':[834,421],'02F06':[545,1278],'15F07':[573,1278]}
 if(!v.slot)return points[v.name]?[points[v.name][0]/11.52,points[v.name][1]/15.36]:null
 const [r,c]=v.slot.split('-').map(Number),b=v.board==='B'
 const [x,y]=r<2?[b?242+c*103:248+c*99,(b?622:386)+r*58-(b?c*3:0)]:r<8?[b?264+c*124:253+c*121,(b?774:534)+(r-2)*28-(b?c*4:0)]:r===8?[c<2?(b?265:254)+c*94:(b?440:427)+(c-2)*29+(c>7?23:0),(b?1010:759)-(b?c*2:0)]:[261+c*97,(b?1104:860)+(r-9)*56-(b?c*4:0)]
 return [x/11.52,y/15.36]
}

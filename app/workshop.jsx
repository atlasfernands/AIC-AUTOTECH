'use client'
import {parseNote,plan} from './wiring.js'
import React,{useState as state,useEffect,useRef,createContext,useContext} from 'react'
import {LayoutDashboard,BusFront,CarFront,Search,Plus,Network,Stethoscope,BookOpen,FolderOpen,History,Star,Menu,X,Settings2,PanelLeft,LoaderCircle,ChevronRight,Cpu,ChevronsUpDown,ChevronDown,ChevronLeft,CalendarDays,ScanLine,LockKeyhole,Check,FileText,Boxes,ClipboardList,Paperclip,Image as Picture,ShieldCheck,Clock3,Info,Activity,SlidersHorizontal,Pencil,Cable,CircleDot,MapPin,Move,Save,Trash2,GitCompare,Upload,Download,GitFork} from 'lucide-react'
import {kinds,reviews,states,types,checks,norm,day,fmt,src,uid,collect,clean,join,label,unique,refs,match,reason,trace,connectionSides,valid,layouts,extra,position,photoXY} from './domain'
import {fuseReference} from './fuse-reference.js'
const Context=createContext(null), useApp=()=>useContext(Context)
async function api(url,opts={}){
 const res=await fetch('/api/'+url,{cache:'no-store',...opts,headers:{'X-Autotech':'1',...opts.headers}})
 const p=await res.json().catch(()=>null)
 if(!res.ok||!p)throw Error(p?.error||'Falha ao acessar a oficina. Verifique a conexão e tente novamente.')
 return p
}
function Fuse({size=20}){return <svg width={size} height={size} viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinejoin="round" strokeLinecap="round" aria-hidden><rect x="3" y="3" width="18" height="12" rx="2"/><path d="M6 15v6h3v-6m6 0v6h3v-6M6 9h3l1-2 3 4 1-2h4"/></svg>}
const ic={vehicle:BusFront,model:Boxes,part:Cpu,guide:BookOpen,doc:FileText,incident:ClipboardList,link:GitFork,board:Fuse,setup:Settings2}
const menus=[
 ['home','Visão geral',LayoutDashboard],['fleet','Minha frota',BusFront],['incidents','Diagnósticos',Stethoscope],['records','Histórico',History],
 ['box','Caixa de fusíveis',Fuse],['tree','Árvore elétrica',Network],['parts','Módulos e sensores',Cpu],['guides','Procedimentos',BookOpen],['docs','Documentos',FolderOpen],
 ['favorites','Favoritos',Star],['settings','Configurações',Settings2]]
function Logo(){return <div className="logo"><svg viewBox="0 0 44 41" width="35" height="38" fill="currentColor" aria-hidden><path d="M0 37 19 3h10l15 34H33L23 14 10 37Z"/><path d="m13 37 6-10h10l-6 10Z"/></svg><b>AIC</b><span>AutoTech</span></div>}
function Status({v}){return <span className={'pill '+(['Resolvido','Validado','Aprovado'].includes(v)?'green':v==='Em investigação'?'amber':['Reincidente','Reprovado'].includes(v)?'red':['Aguardando','Aberto'].includes(v)?'blue':'')}>{v||'Não cadastrado'}</span>}
function Fav({v}){const {fav,toggle}=useApp(),on=fav.includes(v.id)
 return <button className={'icon '+(on?'lime':'')} onClick={()=>toggle(v.id)} title={on?'Remover dos favoritos':'Adicionar aos favoritos'} aria-pressed={on}><Star size={18} fill={on?'currentColor':'none'}/></button>}
function Row({v,action,sub,badge,source=false}){
 const {view,d}=useApp(), Icon=ic[v.kind]||FileText
 return <div className="listrow"><button className="entry" onClick={action||(()=>view(v))}><span className="ico"><Icon size={20}/></span><span className="flex1"><strong>{v.name}</strong><small>{sub||join(v.type||v.system||kinds[v.kind],v.fn||v.dtc||v.engine,d[v.vehicle]?.name,v.model&&label(d[v.model]),d[v.board]?.name)}</small>{source&&<small>{v.source||'Fonte não cadastrada'}</small>}</span>{badge}<ChevronRight size={17} className="muted"/></button><Fav v={v}/></div>
}
function Empty({children,action,text,icon:I=Boxes}){return <div className="empty"><I size={28}/><p>{children}</p>{action&&<Add onClick={action}>{text}</Add>}</div>}
function Note({children}){return <div className="note"><Info size={18}/><span>{children}</span></div>}
function ModelButton(){const {open,m,vehicle}=useApp(),I=m.vehicleType==='Ônibus'?BusFront:CarFront
 return <button className="btn modelbtn" onClick={()=>open('models')}><I size={19}/><span className="ell">{join(vehicle?.name,label(m))}</span><ChevronDown size={16}/></button>}
function Section({title,children,actions}){return <section className="panel"><div className="sectionhead"><h2>{title}</h2>{actions}</div>{children}</section>}
function Actions({children,scope}){return <div className="actions">{scope?<ModelButton/>:<span/>}<div className="line wrap">{children}</div></div>}
function Query({value,change,placeholder,focus}){return <div className="searchbox"><Search size={18}/><input aria-label={placeholder} value={value} autoFocus={focus} onChange={e=>change(e.target.value)} placeholder={placeholder}/>{value&&<button className="icon" onClick={()=>change('')} aria-label="Limpar"><X size={16}/></button>}</div>}
function Select({options,value,change,label,empty='Todos',required=false,disabled=false}){
 return <div className="select"><select aria-label={label||empty} value={value||''} onChange={e=>change(e.target.value)} required={required} disabled={disabled}>{empty!==false&&<option value="">{empty}</option>}{options.map(o=>Array.isArray(o)?<option key={o[0]} value={o[0]}>{o[1]}</option>:<option key={o} value={o}>{o}</option>)}</select><ChevronDown size={16}/></div>}
function Tabs({options,value,change}){return <div className="toggles">{options.map(v=><button type="button" key={v} aria-pressed={v===value} onClick={()=>change(v)}>{v}</button>)}</div>}
function Add({onClick,children,alt}){const {canEdit}=useApp();if(!canEdit)return null;return <button type="button" className={'btn '+(alt?'':'primary')} onClick={onClick}><Plus size={17}/>{children}</button>}
function Modal({title,children,wide=false,foot,dirty=false}){
 const {pop}=useApp(),ref=useRef(null)
 function close(){if(!dirty||confirm('Descartar as alterações ainda não salvas?'))pop()}
 useEffect(()=>{const d=ref.current;d.showModal();return()=>d.close()},[])
 return <dialog ref={ref} className={wide?'wide':''} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}} aria-label={title}><div className="dialog"><header><h2>{title}</h2><button className="icon" onClick={close} title="Fechar"><X size={21}/></button></header><div className="content">{children}</div>{foot&&<footer>{foot}</footer>}</div></dialog>
}
function Files({files,remove}){
 const {open}=useApp()
 if(!files?.length)return null
 return <div className="files">{files.map((f,i)=><div key={i} className="line"><button className="attachment" type="button" onClick={()=>f.type==='application/pdf'?window.open(src(f.id),'_blank','noopener'):open('image',f)}>{f.type.startsWith('image/')?<img alt="" src={src(f.id)}/>:<FileText size={22}/>}<span className="ell">{f.name}</span></button>{remove&&<button type="button" className="icon" onClick={()=>remove(i)} aria-label="Remover anexo"><X size={15}/></button>}</div>)}</div>
}
function Preview({v}){const [zoom,z]=state(false)
 return <Modal title={v.name} wide foot={<><button className="btn" onClick={()=>z(!zoom)}>{zoom?'Ajustar à tela':'Ampliar'}</button><a className="btn primary" href={src(v.id)} download={v.name}>Baixar imagem</a></>}><div className="photoview"><img alt={v.name} src={src(v.id)} onClick={()=>z(!zoom)} style={{width:zoom?'max(155%,1152px)':'100%',cursor:zoom?'zoom-out':'zoom-in'}}/></div></Modal>}
function Safety(){return <div className="safety"><ShieldCheck size={19}/><span>Confira o esquema da variante. Evite curtos e preserve as proteções. Meça resistência apenas com o circuito desenergizado e capacitores descarregados conforme o fabricante. <a href="https://www.fluke.com/en-in/learn/blog/digital-multimeters/how-to-measure-resistance" rel="noreferrer" target="_blank">Referência Fluke</a></span></div>}
function New(){
 const {create,pop}=useApp()
 return <Modal title="Novo registro"><div className="newgrid">{['incident','vehicle','model','board','part','link','guide','doc'].map(k=>{const Icon=ic[k];return <button key={k} onClick={()=>{pop();create(k)}}><Icon size={22}/>{kinds[k]}</button>})}</div></Modal>}
function Shell(){
 const {page,go,open,setup,scope,params,canEdit}=useApp()
 const [side,setSide]=state(false),[shrink,setShrink]=state(false)
 const date=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric',timeZone:'America/Sao_Paulo'}).replace(/^./,c=>c.toUpperCase())
 useEffect(()=>{setSide(false);window.scrollTo({top:0})},[page,params])
 const initials=setup.user.split(' ').filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()
 const nav=(a,b)=>menus.slice(a,b).map(([k,l,I])=><button key={k} title={l} aria-current={page===k?'page':undefined} onClick={()=>go(k)}><I size={20}/><span>{l}</span></button>)
 const Body=({home:Home,fleet:Fleet,box:Box,tree:Tree,incidents:Incidents,records:Records,favorites:Records,settings:Backup})[page]||Library
 return <div className={'shell '+(side?'open ':'')+(shrink?'shrink':'')}>
 {side&&<button className="shade" onClick={()=>setSide(false)} aria-label="Fechar menu"/>}
 <aside><button className="brand" onClick={()=>go('home')}><Logo/></button>
 <nav><h4>Oficina</h4>{nav(0,4)}<h4>Base técnica</h4>{nav(4,9)}<div className="divider"/>{nav(9,10)}</nav>
 <div className="sidefoot"><nav>{nav(10,11)}</nav><button className="profile" onClick={()=>go('settings')} title="Minha oficina"><span className="avatar">{initials}</span><span className="flex1 ell"><b>{setup.user}</b><small>Oficina privada</small></span><ChevronsUpDown size={16}/></button></div></aside>
 <main><div className="top"><div className="topinner">
 <button className="icon desktop" title="Alternar menu" onClick={()=>setShrink(!shrink)}><PanelLeft size={20}/></button>
 <button className="icon mobile" aria-label="Abrir menu" onClick={()=>setSide(true)}><Menu size={23}/></button><button onClick={()=>go('home')} className="mobile"><Logo/></button>
 <button className="topsearch" aria-label="Busca rápida" onClick={()=>open('search')}><Search size={19}/><span>Buscar veículo, componente, fio, código...</span><kbd>Ctrl K</kbd></button>
 {canEdit&&<button className="btn primary new" onClick={()=>open('new')} aria-label="Novo registro"><Plus size={20}/><span>Novo registro</span></button>}
 </div></div><div className="container"><div className="title"><h1>{menus.find(e=>e[0]===page)[1]}</h1>{page==='home'&&<span><CalendarDays size={16}/>{date}</span>}</div>
 <Body key={page+scope+JSON.stringify(params)}/></div></main></div>
}
export default function Workshop({account}){
 const canEdit=account.role==='admin'
 const [d,set]=state({}),[scope,setScope]=state('torino'),[loc,route]=state({page:'home',params:{}}),[stack,layers]=state([])
 const [error,err]=state(''),[message,msg]=state(''),[recent,hist]=state([])
 const all=Object.values(d).filter(v=>!v.removed),items=k=>all.filter(v=>v.kind===k),models=items('model'),vehicles=items('vehicle'),vehicle=vehicles.find(v=>v.id===scope),m=models.find(v=>v.id===(vehicle?.model||scope))||models[0],setup=d.global,fav=setup?.fav||[]
 const [localFav,setLocalFav]=state([])
 useEffect(()=>{if(!canEdit){try{setLocalFav(JSON.parse(localStorage.getItem('aic-reader-fav:'+account.email)||'[]'))}catch{}}},[canEdit,account.email])
 const belongs=v=>v.vehicle?v.vehicle===vehicle?.id:v.model===m.id
 const toast=s=>{msg(s);setTimeout(()=>msg(''),3300)}
 function remember(id){setScope(id);try{localStorage.setItem('aic-model',id)}catch{}}
 function go(page,params={}){
  layers([]);route({page,params});if(params.scope)remember(params.scope)
  const hash='#'+page+(Object.keys(params).length?'?'+new URLSearchParams(params):'')
  if(window.location.hash!==hash)window.history.pushState({},'',hash)
  window.scrollTo({top:0})
 }
 const choose=id=>go(loc.page,{scope:id})
 function open(type,v){if(!canEdit&&['new','edit'].includes(type))return;layers(s=>[...s,{type,v,key:uid()}])}
 function pop(){layers(s=>s.slice(0,-1))}
 useEffect(()=>{
  function sync(){
   const [p,q]=window.location.hash.slice(1).split('?'),params=Object.fromEntries(new URLSearchParams(q||''))
   route({page:menus.some(m=>m[0]===p)?p:'home',params})
   if(params.scope)remember(params.scope)
   layers([])
  }
  try{setScope(localStorage.getItem('aic-model')||'torino');hist(JSON.parse(localStorage.getItem('aic-recent')||'[]'))}catch{}
  sync()
  api('records').then(data=>{if(!data.global)throw Error('Não foi possível abrir a base.');set(data)}).catch(e=>err(e.message))
  function keys(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open('search')}if(e.key==='Escape'&&!document.querySelector('dialog[open]'))document.querySelector('.shade')?.click()}
  window.addEventListener('popstate',sync);window.addEventListener('keydown',keys)
  return()=>{window.removeEventListener('popstate',sync);window.removeEventListener('keydown',keys)}
 },[])
 async function save(cards,message='Registro salvo'){
  if(!canEdit)throw Error('Esta conta é somente para consulta.')
  const result=await api('records',{method:'POST',body:JSON.stringify(cards)})
  set(prev=>({...prev,...collect(result)}));if(message)toast(message);return result
 }
 function create(kind,props={}){
  if(!canEdit)return
  const common={id:uid(),name:'',rev:0,kind,review:'Em investigação',author:setup.user,files:[]}
  if(kind!=='model')common.model=m.id
  if(!['model','vehicle'].includes(kind)&&vehicle)common.vehicle=vehicle.id
  if(kind==='model')common.vehicleType='Ônibus'
  if(kind==='part')common.type=props.board?'Fusível':'Módulo'
  if(kind==='incident')Object.assign(common,{date:day(),checks:checks(),state:'Aberto',measures:[]})
  if(kind==='doc')common.date=day()
  open('edit',{...common,...props})
 }
 function view(v){
  if(!v)return
  const ids=[v.id,...recent.filter(x=>x!==v.id)].slice(0,30)
  hist(ids);try{localStorage.setItem('aic-recent',JSON.stringify(ids))}catch{}
  open('detail',v)
 }
 const toggle=id=>{const list=canEdit?fav:localFav,next=list.includes(id)?list.filter(k=>k!==id):[...list,id];if(!canEdit){setLocalFav(next);try{localStorage.setItem('aic-reader-fav:'+account.email,JSON.stringify(next))}catch{};return}return save([{...setup,fav:next}],'').catch(e=>toast(e.message))}
 if(!setup)return <div className="loading"><Logo/>{error?<><p>{error}</p><button className="btn" onClick={()=>window.location.reload()}>Tentar novamente</button><a href="/entrar">Voltar para entrar</a></>:<LoaderCircle className="spin"/>}</div>
 const layersByType={detail:Detail,past:Detail,edit:Edit,models:Models,search:SearchPage,new:New,history:Versions,image:Preview,compare:Compare}
 return <Context.Provider value={{d,all,items,models,vehicles,m,scope,vehicle,belongs,save,go,choose,open,create,view,pop,toast,...loc,fav:canEdit?fav:localFav,toggle,setup,recent,canEdit,account}}>
 <Shell/>{stack.map(({type,v,key})=>{const Pane=layersByType[type];return <Pane key={key} v={['detail','history'].includes(type)?d[v.id]||v:v} past={type==='past'}/>})}
 {message&&<div role="status" className="toast">{message}</div>}</Context.Provider>
}
const quick=[[Cpu,'Módulos','FR, MR e centrais','parts','blue','Módulo'],[Activity,'Sensores','Sinais e medições','parts','purple','Sensor'],[Cable,'CAN e OBD','Redes e códigos','guides','orange','CAN'],[FolderOpen,'Documentos','Fotos e PDFs','docs','mint','']]
function Hero(){
 const {m,models,vehicle,open,choose,go,scope}=useApp()
 const car=m.vehicleType!=='Ônibus',pic=m.id==='x5'?'/x5.webp':car?'':'/torino.webp'
 const list=models.filter(v=>v.id!=='pendente'||m.id==='pendente')
 const next=i=>choose(list[(list.indexOf(m)+i+list.length)%list.length].id)
 const I=car?CarFront:BusFront
 return <section className="hero"><div className="gridbg"/>
 <div className="herotxt"><div className="eyebrow"><I size={17}/>{vehicle?'Veículo selecionado':'Modelo selecionado'}</div>
 <button className="heromodel" onClick={()=>open('models')} title="Trocar modelo"><span>{vehicle?vehicle.name:m.name}</span><ChevronDown size={23}/></button>
 <div className="metas">{[m.brand,vehicle?m.name:m.coach,car?m.engine:'',vehicle?.year||m.year].filter(Boolean).filter((s,i,a)=>a.indexOf(s)===i).map(x=><span key={x}>{x}</span>)}{m.euro&&<em>{m.euro}</em>}</div>
 <div className="heroactions"><button className="btn primary" onClick={()=>go('box',{scope})}><Fuse size={19}/>Caixa de fusíveis</button><button className="btn alt" onClick={()=>go('tree',{scope})}><Network size={19}/>Árvore elétrica</button></div></div>
 <div className="heroart">{pic?<img key={m.id} src={pic} alt={car?'Ilustração técnica de um SUV':'Ilustração técnica de ônibus urbano'}/>:<CarFront strokeWidth={.55} size={175}/>}</div>
 <div className="carousel"><button title="Modelo anterior" onClick={()=>next(-1)}><ChevronLeft size={17}/></button><span>{String(list.indexOf(m)+1).padStart(2,'0')} <i>/</i> {String(list.length).padStart(2,'0')}</span><button title="Próximo modelo" onClick={()=>next(1)}><ChevronRight size={17}/></button></div></section>
}
function CaseRow({v}){
 const {d,view}=useApp(),I=d[d[v.vehicle]?.model]?.vehicleType==='Ônibus'?BusFront:CarFront
 return <button className="caserow" onClick={()=>view(v)}><span className="caseid"><I size={18}/>{d[v.vehicle]?.name}</span><span className="flex1"><strong>{v.name}</strong><small>{join(fmt(v.date),v.dtc||v.system)}</small></span><Status v={v.state}/><ChevronRight className="muted" size={16}/></button>
}
function Summary(){
 const {setup,go}=useApp(),a=Number(setup.e5)||0,b=Number(setup.e6)||0,n=a+b,frac=n?a/n*100:0
 return <Section title="Frota Mercedes" actions={<button className="link" onClick={()=>go('fleet')}>Ver frota</button>}>
 <div className="summary"><div className="donut"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="51" pathLength="100" stroke={n?'var(--sky)':'var(--border)'}/>{a>0&&<circle cx="60" cy="60" r="51" pathLength="100" stroke="var(--lime)" strokeDasharray={(b?Math.max(.3,frac-.9):100)+' 100'}/>}</svg><div><b>{n}</b><small>ônibus</small></div></div>
 <div className="legend"><div><i/>Euro 5<b>{a}</b></div><div><i/>Euro 6<b>{b}</b></div></div></div></Section>
}
function Home(){
 const {items,go,recent,fav,d,create}=useApp(),cases=items('incident').sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4)
 return <div className="home"><Hero/>
 <WiringNote/>
 <div className="quick"><h2>Acesso rápido</h2><div className="shortcuts">{quick.map(([I,n,sub,page,color,type])=><button key={n} onClick={()=>go(page,{type})}><span className={'tile '+color}><I size={24}/></span><span><strong>{n}</strong><small>{sub}</small></span><ChevronRight size={17}/></button>)}</div></div>
 <div className="homegrid"><Section title="Ocorrências recentes" actions={<button className="link" onClick={()=>go('incidents')}>Ver todas</button>}>{cases.map(v=><CaseRow key={v.id} v={v}/>)}{!cases.length&&<Empty action={()=>create('incident')} text="Nova ocorrência">Nenhuma ocorrência registrada.</Empty>}</Section><Summary/></div>
 {[recent,fav].map((ids,i)=>ids.length>0&&<Section key={i} title={i?'Favoritos':'Consultas recentes'} actions={<button className="link" onClick={()=>go(i?'favorites':'records',{tab:'Consultas'})}>Ver mais</button>}>{ids.slice(0,3).map(id=>d[id]&&!d[id].removed&&<Row key={id} v={d[id]}/>)}</Section>)}
 </div>
}
function Models(){
 const {models,vehicles,scope,choose,pop,create,d}=useApp(),[q,set]=state('')
 return <Modal title="Selecionar modelo ou veículo" foot={<><Add onClick={()=>{pop();create('model')}}>Novo modelo</Add><Add alt onClick={()=>{pop();create('vehicle')}}>Novo veículo</Add></>}>
 <Query placeholder="Procurar modelo ou prefixo" value={q} change={set}/>
 {[models,vehicles].map((list,i)=><div key={i} className="choices"><h4>{i?'Veículos':'Modelos'}</h4>{list.filter(v=>match(v,d,q)).map(v=>{
 const m=i?d[v.model]:v,I=m?.vehicleType==='Ônibus'?BusFront:CarFront
 return <button key={v.id} onClick={()=>choose(v.id)} className={'entry '+(v.id===scope?'lime':'')}><I size={21}/><span className="flex1"><strong>{label(v)}</strong><small>{join(m?.brand,i?label(m):m?.coach,m?.year)}</small></span>{v.id===scope&&<Check size={17}/>}</button>
 })}</div>)}</Modal>
}
function SearchPage(){
 const {all,models,vehicles,recent,d,go,view}=useApp()
 const [q,set]=state(''),[f,filter]=state({}),[more,expand]=state(false),[limit,lim]=state(45)
 const active=q.trim()||Object.values(f).some(Boolean)
 const opt=(key,l,values)=><Select key={key} value={f[key]} change={v=>filter({...f,[key]:v})} options={values} empty={l}/>
 const model=v=>v.kind==='model'?v:d[v.model]
 const hits=active?all.filter(v=>v.kind!=='setup'&&match(v,d,q)&&Object.entries(f).every(([k,val])=>!val||(k==='model'?model(v)?.id:k==='status'?v.state||v.review:['chassis','body','year','euro'].includes(k)?v[k]||model(v)?.[k]:v[k])===val)).sort((a,b)=>Number(norm(b.name).includes(norm(q)))-Number(norm(a.name).includes(norm(q)))):recent.map(id=>d[id]).filter(v=>v&&!v.removed)
 return <Modal title="Busca rápida" wide><div className="stack">
 <Query placeholder="Veículo, fio, conector, código ou função" value={q} change={set} focus/>
 <div className="filters">{opt('model','Todos os modelos',models.map(m=>[m.id,label(m)]))}{opt('system','Todos os sistemas',unique(all.map(v=>v.system)))}<button className={'btn '+(more?'alt':'')} onClick={()=>expand(!more)}><SlidersHorizontal size={16}/>Filtros</button>{active&&<button className="link" onClick={()=>{filter({});set('')}}>Limpar</button>}</div>
 {more&&<div className="filters">{opt('kind','Tipo de registro',Object.entries(kinds).filter(([k])=>k!=='setup'))}{[['chassis','Chassi'],['body','Carroceria'],['year','Ano'],['euro','Geração']].map(([k,l])=>opt(k,l,unique([...models,...vehicles].map(v=>v[k]))))}{opt('status','Situação',unique([...reviews,...states]))}</div>}
 <h4>{active?hits.length+(hits.length===1?' resultado':' resultados'):'Consultas recentes'}</h4></div>
 {!hits.length&&<Empty icon={Search}>{active?'Nenhum registro para esses filtros.':'Pesquise em toda a oficina. Experimente “buzina”, “ST4” ou “relé”.'}</Empty>}
 {hits.slice(0,limit).map(v=><Row key={v.id} v={v} source action={()=>v.kind==='part'&&v.board?go('box',{scope:v.vehicle||v.model,board:v.board,part:v.id}):view(v)}/>)}{hits.length>limit&&<button className="btn" onClick={()=>lim(limit+45)}>Ver mais resultados</button>}
 </Modal>
}
function Fleet(){
 const {models,vehicles,go,view,create,d,setup,open,params}=useApp()
 const [tab,change]=state(params.tab||'Modelos'),[q,set]=state(''),[euro,e]=state(''),[m,model]=state('')
 const is=tab==='Modelos',vals=(is?models:vehicles).filter(v=>match(v,d,q)&&(!m||m===v.model)&&(!euro||(is?v:d[v.model])?.euro===euro))
 return <div className="stack"><Actions><Add alt onClick={()=>create('model')}>Novo modelo</Add><Add onClick={()=>create('vehicle')}>Novo veículo</Add></Actions>
 <Note>Frota informada de {+setup.e5 + +setup.e6} ônibus Mercedes-Benz. Há {vehicles.filter(v=>d[v.model]?.vehicleType==='Ônibus').length} prefixos cadastrados individualmente. <button className="link" onClick={()=>open('edit',setup)}>Ajustar totais</button></Note>
 <div className="filters"><Tabs options={['Modelos','Veículos']} value={tab} change={s=>{change(s);model('')}}/><Query placeholder="Modelo, prefixo, chassi..." value={q} change={set}/><Select value={euro} options={unique(models.map(x=>x.euro))} empty="Geração" change={e}/>{!is&&<Select value={m} options={models.map(x=>[x.id,label(x)])} change={model} empty="Todos os modelos"/>}</div>
 <div className="cardgrid">{vals.map(v=>{const m=is?v:d[v.model],I=m.vehicleType==='Ônibus'?BusFront:CarFront
 return <div className="panel fleetcard" key={v.id}><div className="line"><span className="ico"><I size={25}/></span><div className="flex1"><h3>{v.name}</h3><small>{join(m.brand,is?m.coach:m.name,m.euro,m.engine)}</small></div><Fav v={v}/></div>
 <div className="line wrap"><button className="btn" onClick={()=>go('home',{scope:v.id})}>Selecionar</button><button className="link" onClick={()=>view(v)}>Ver ficha</button></div></div>
 })}</div>{!vals.length&&<Empty>Nenhum resultado para esses filtros.</Empty>}</div>
}
function Library(){
 const {params,items,models,d,page,create,m:current,go}=useApp()
 const is=page==='parts',guide=page==='guides',kind=is?'part':guide?'guide':'doc'
 const [q,set]=state(''),[m,setM]=state(params.model||''),[t,type]=state(params.type||'')
 const list=items(kind),options=is?types:guide?['CAN','OBD','Sensores','Regeneração','Tacógrafo']:[]
 const filtered=list.filter(v=>match(v,d,q)&&(!m||v.model===m||!v.model)&&(!t||(is?v.type===t:t==='CAN'?['Linha CAN','OBD','CAN'].includes(v.system):v.system===t)))
 const text=is?'Novo componente':guide?'Novo procedimento':'Novo documento'
 const action=()=>create(kind,{model:m||(guide?'':current.id),vehicle:'',...(is?{type:t||'Módulo'}:guide?{system:t==='CAN'?'Linha CAN':t}: {})})
 return <div className="stack"><Actions><Add onClick={action}>{text}</Add></Actions>
 <div className="filters"><Query value={q} change={set} placeholder="Pesquisar na biblioteca"/><Select empty="Todos os modelos" value={m} change={setM} options={models.map(x=>[x.id,label(x)])}/>{!!options.length&&<Select value={t} change={type} options={unique([...options,...list.map(v=>is?v.type:v.system)]).map(k=>[k,k==='CAN'?'CAN e OBD':k])} empty={is?'Todos os componentes':'Todos os sistemas'}/>}</div>
 {is&&<Note>As anotações do FR e do MR ficam em “Mercedes a identificar” até a conferência do chassi. <button className="link" onClick={()=>go('tree',{scope:'pendente',part:'fr'})}>Abrir árvore do FR</button></Note>}
 <Section title={filtered.length+(filtered.length===1?' registro':' registros')}>{filtered.map(v=><Row key={v.id} v={v} source badge={<Status v={v.review}/>}/>)}{!filtered.length&&<Empty action={action} text={text}>Nenhum registro para esta seleção.</Empty>}</Section>
 {is&&t==='Sensor'&&<Section title="Procedimentos de sensores">{items('guide').filter(v=>v.system==='Sensores'&&(!v.model||!m||v.model===m)).map(v=><Row key={v.id} v={v}/>)}</Section>}</div>
}
function Records(){
 const {page,params,d,recent,fav,open}=useApp(),[tab,t]=state(params.tab||'Alterações'),[q,set]=state('')
 const logs=page==='records'&&tab==='Alterações'
 const list=(logs?Object.values(d).filter(v=>v.changed&&v.kind!=='setup').sort((a,b)=>b.changed.localeCompare(a.changed)):(page==='favorites'?fav:recent).map(id=>d[id])).filter(v=>v&&(logs||!v.removed)&&match(v,d,q)&&(!params.model||params.model===v.model||v.id===params.model))
 return <div className="stack"><div className="filters">{page==='records'&&<Tabs options={['Alterações','Consultas']} value={tab} change={t}/>}<Query value={q} change={set} placeholder="Localizar registro"/></div>
 <section className="panel">{list.map(v=><Row key={v.id} v={v} {...(logs?{sub:(v.removed?'Removido · ':'')+kinds[v.kind]+' · '+new Date(v.changed).toLocaleString('pt-BR')+' · Revisão '+v.rev,action:()=>open('history',v)}:{})}/>)}{!list.length&&<Empty icon={page==='favorites'?Star:Clock3}>{page==='favorites'?'Use a estrela nas fichas para guardar seus favoritos.':'As consultas e alterações aparecem aqui conforme você usa a oficina.'}</Empty>}</section></div>
}
const hues={'Fusível':'blue','Relé':'mint','Diodo':'orange','Outro':'purple'}
function Diagram({board,parts,hits,chosen,pick}){
 const piece=(v,key)=>v?<button key={key} title={join(v.name,v.amps&&v.amps+' A',v.fn)} onClick={()=>pick(v)} className={'piece '+(hues[v.type]||'purple')+(v===chosen?' selected':'')+(hits.includes(v)?'':' mutedpart')}><b>{v.name}</b>{v.type==='Fusível'&&<small>{v.amps?v.amps+' A':'—'}</small>}</button>:<span key={key} className="piece blank"/>
 return <><div className="schematic"><div className="schematicinner">
 <div className="wires"><span/><span/><span/><span/><span/><span/><span/></div>
 {layouts[board.id].map((row,i)=><div className={'track track'+i} key={i}>{row.split(' ').map((n,j)=>{const key=i+'-'+j;return piece(parts.find(v=>v.slot===key),key)})}</div>)}
 </div></div>
 <div className="keyline"><span className="blue">F · Fusível</span><span className="mint">K · Relé</span><span className="orange">V · Diodo</span><small>Chicote à esquerda</small></div>
 {['Externo','Alternativo',''].map(t=>{const vals=parts.filter(v=>!v.slot&&(v.alternative||'')===t);return vals.length>0&&<div key={t} className="extras"><small>{t==='Alternativo'?'* Montagem alternativa':t?'Acima da central':'Novas posições'}</small>{vals.map(v=>piece(v,v.id))}</div>})}</>
}
function Markers({board,parts,chosen,pick,hits}){
 const {save,create,open}=useApp()
 const photo=board.files?.find(f=>f.type.startsWith('image/'))
 const [tool,set]=state(''),[error,err]=state(''),[busy,wait]=state(false),built=!!layouts[board.id]&&photo?.id.startsWith('ref')
 async function place(e){
  if(!tool||busy)return
  const rect=e.currentTarget.getBoundingClientRect()
  const coords={x:+(100*(e.clientX-rect.left)/rect.width).toFixed(2),y:+(100*(e.clientY-rect.top)/rect.height).toFixed(2)}
  if(tool==='new')create('part',{board:board.id,...coords})
  else if(chosen){try{wait(true);await save([{...chosen,...coords}],'Posição salva')}catch(e){err(e.message)}finally{wait(false)}}
  set('')
 }
 return <div className="stack"><div className="line wrap">{!tool?<><button className="btn" onClick={()=>set('new')}><MapPin size={16}/>Marcar novo</button>{chosen&&<button className="btn" onClick={()=>set('move')}><Move size={16}/>Posicionar {chosen.name}</button>}{photo&&<button className="link" onClick={()=>open('image',photo)}>Foto original</button>}</>:<><small>Toque no local {tool==='new'?'do novo componente':'de '+chosen?.name}.</small><button className="link" onClick={()=>set('')}>Cancelar</button></>}</div>
 {error&&<p className="error">{error}</p>}
 <div className="mapper"><div className={'surface '+(photo?'':'emptygrid')+(tool?' placing':'')} onClick={place}>
 {photo&&<img src={src(photo.id)} alt={board.name}/>}
 {parts.map(v=>{const xy=v.x==null?(built&&photoXY(v)):[v.x,v.y];if(!xy)return null
 return <button key={v.id} title={join(v.name,v.fn)} aria-label={v.name} onClick={e=>{if(!tool){e.stopPropagation();pick(v)}}} style={{left:xy[0]+'%',top:xy[1]+'%'}} className={'marker '+(v.id===chosen?.id?'pinactive ':hits.includes(v)?'':'mutedpart ')+(built?'dotpin':'')}>{built?'':v.name}</button>})}
 </div></div>
 {parts.some(v=>v.x==null&&(!built||!photoXY(v)))&&<small>Selecione um item da lista para marcar sua posição.</small>}</div>
}
function Box(){
 const {items,m,scope,params,belongs,create,view,open,go}=useApp()
 const boards=items('board').filter(belongs)
 const [id,select]=state(params.board||''),[part,set]=state(params.part||''),[q,search]=state(''),[type,filter]=state(''),[mode,setMode]=state('Diagrama')
 const board=boards.find(v=>v.id===id)||boards[0],built=!!layouts[board?.id]
 const parts=items('part').filter(v=>belongs(v)&&v.board===board?.id&&!!board)
 const fits=v=>(!type||v.type===type)&&match(v,{},q)
 const hits=parts.filter(fits).sort((a,b)=>Number(b.type==='Fusível')-Number(a.type==='Fusível')||a.name.localeCompare(b.name))
 const chosen=hits.find(v=>v.id===part)||hits[0]
 const orphan=items('part').filter(v=>belongs(v)&&!v.board&&['Fusível','Relé','Diodo'].includes(v.type)&&fits(v))
 function pick(v){set(v.id);if(!hits.includes(v)){filter('');search('')}if(window.innerWidth<800)view(v)}
 const more=()=>create('part',{board:board?.id||'',type:type||'Fusível'})
 return <div className="stack">
 <Actions scope><Add alt={!!board} onClick={()=>create('board')}>Nova central</Add>{board&&<Add onClick={more}>Componente</Add>}</Actions>
 {!board?<section className="panel"><Empty icon={Fuse} text="Cadastrar central" action={()=>create('board')}>Ainda não há caixa cadastrada para {m.name}. Adicione uma foto ou monte um desenho pelas posições.</Empty></section>:<>
 <div className="filters boardtabs">{boards.map(b=><button key={b.id} className={'btn '+(b===board?'alt':'')} onClick={()=>{select(b.id);set('');search('');filter('');setMode('Diagrama')}}>{b.name}</button>)}<button className="icon" onClick={()=>open('edit',board)} title="Editar central"><Pencil size={17}/></button><div className="flex1"/><Tabs value={mode} options={built?['Diagrama','Foto','Lista']:['Diagrama','Lista']} change={setMode}/></div>
 <div className="filters"><Query value={q} change={search} placeholder="Buscar por código ou função"/><Select value={type} empty="Todos os tipos" options={unique(parts.map(v=>v.type))} change={filter}/><small>{hits.length} de {parts.length} componentes</small></div>
 {mode!=='Lista'&&<div className="boardgrid"><section className="panel mapblock"><div className="maphead"><h2>{board.name}</h2><button className="link" onClick={()=>view(board)}>{board.source||'Ver central'}</button></div>
 {built&&mode==='Diagrama'?<Diagram {...{board,parts,hits,chosen,pick}}/>:<Markers key={board.id} {...{board,parts,hits,chosen,pick}}/>}
 {board.notes&&<small className="boardnotes">{board.notes}</small>}</section>
 <section className="panel selection">{chosen?<><div className="line"><span className={'tile '+hues[chosen.type]}><Fuse size={22}/></span><div className="flex1"><h2>{chosen.name}</h2><small>{chosen.type}</small></div><Fav v={chosen}/></div>
 <h3>{chosen.fn||'Função a confirmar'}</h3>
 <dl>{[['Corrente',chosen.amps?chosen.amps+' A':chosen.type==='Fusível'?'A confirmar':''],['Sistema',chosen.system],['Posição',chosen.pos],['Observações',chosen.notes]].filter(([,v])=>v).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><Status v={chosen.review}/>
 <button className="btn primary" onClick={()=>go('tree',{scope,part:chosen.id})}><Network size={18}/>Árvore elétrica</button><button className="btn" onClick={()=>view(chosen)}>Ver ficha completa</button></>:<Empty>Nenhum componente encontrado.</Empty>}</section>
 </div>}
 <Section title="Funções dos componentes" actions={<button className="link" onClick={()=>view(board)}>Dados da central</button>}>
 {hits.map(v=><button key={v.id} onClick={()=>{set(v.id);view(v)}} className={'partline '+(v===chosen?'activepart':'')}><b className={hues[v.type]||'purple'}>{v.name}</b><span>{v.fn||'Função a confirmar'}</span><small>{v.amps?v.amps+' A':v.type==='Fusível'?'A confirmar':v.type}</small><ChevronRight size={16}/></button>)}
 {!hits.length&&<Empty action={more} text="Componente">Nenhum componente para esta seleção.</Empty>}
 </Section></>}
 {orphan.length>0&&<Section title="Sem posição confirmada">{orphan.map(v=><Row v={v} key={v.id}/>)}</Section>}
 </div>
}
function FuseFlow({fuse,links,focus}){
 const {d,view,go,scope}=useApp(),sides=connectionSides(fuse.id,links),ref=fuseReference(fuse)
 const context=ref?.peerIds.map(id=>d[id]).filter(v=>v&&!v.removed&&!links.some(e=>(e.from===fuse.id&&e.to===v.id)||(e.to===fuse.id&&e.from===v.id)))||[]
 const labels=[
  {title:'De onde vem',sub:'Entrada do fusível',rows:sides.incoming,peer:'from',pin:'pin1',own:'pin2',hint:fuse.origin,label:ref?.input},
  {title:'Para onde vai',sub:'Saída do fusível',rows:sides.outgoing,peer:'to',pin:'pin2',own:'pin1',hint:fuse.dest,label:ref?.output},
 ]
 return <section className="panel fuse-flow" aria-label={'Caminho do fio de '+fuse.name}>
 <div className="sectionhead"><div><h2>Caminho do fio de {fuse.name}</h2><p>{join(fuse.amps&&fuse.amps+' A',fuse.fn)||'Função a confirmar'}</p></div>
 {fuse.board&&<button className="btn" onClick={()=>go('box',{scope,board:fuse.board,part:fuse.id})}><Fuse size={17}/>Voltar à caixa</button>}</div>
 <div className="fuse-paths">{labels.map(({title,sub,rows,peer,pin,own,hint,label})=><div className="fuse-path" key={title}>
 <h3>{title}</h3><small>{sub}</small>
 {rows.length?<ul>{rows.map(e=>{const node=d[e[peer]],color=[e.color,e.stripe].filter(Boolean).join('/'),name=node&&!node.removed?node.name:e[peer+'Name']||'Ponto não cadastrado'
 return <li key={e.id}><div className="fuse-wire-head"><div><strong>{name}</strong><small>{join(e[pin]&&'Terminal '+e[pin],e[own]&&'No fusível: '+e[own],color,e.gauge&&e.gauge+' mm²',e.signal)}</small></div><Status v={e.review}/></div>
 <div className="fuse-wire-actions"><button type="button" className="link" onClick={()=>view(e)}>Ver ligação</button>{node&&!node.removed&&<button type="button" className="link" onClick={()=>focus(node.id)}>Seguir a partir daqui</button>}</div></li>})}</ul>:<p className="fuse-missing">{ref?'Fio, pino ou conector ainda não rastreados.':'Ligação não cadastrada.'}</p>}
 {label&&<div className="fuse-label"><small>Na etiqueta ZGS 015</small><strong>{label}</strong></div>}
 {ref&&!label&&!rows.length&&!hint&&<small>A etiqueta não identifica a linha ou o ponto de alimentação.</small>}
 {hint&&<small className="fuse-hint">Anotação da ficha: {hint}</small>}</div>)}</div>
 {ref&&<div className="fuse-reference">
 {context.length>0&&<div className="fuse-wire-actions"><small>Relés de função relacionada (sem ligação fio a fio confirmada):</small>{context.map(v=><button key={v.id} type="button" className="link" onClick={()=>focus(v.id)}>{v.name}</button>)}</div>}
 <div className="fuse-wire-actions">{d[ref.doc]&&!d[ref.doc].removed&&<button type="button" className="link" onClick={()=>view(d[ref.doc])}>Ver etiqueta das centrais</button>}{ref.optional&&<small>Verifique se esta montagem ou variante está presente no veículo.</small>}</div>
 </div>}</section>
}
function Tree(){
 const {items,d,m,params,belongs,create,view,go}=useApp()
 const parts=items('part').filter(belongs),links=items('link').filter(belongs)
 const [root,select]=state(params.part||''),[q,set]=state(''),[closed,collapse]=state([]),[filter,choose]=state('')
 const start=parts.find(v=>v.id===root)||parts.find(v=>v.name==='FR')||parts.find(v=>links.some(l=>[l.to,l.from].includes(v.id)))||parts[0]
 const hits=links.filter(l=>q&&match(l,d,q))
 const found=parts.filter(v=>(!filter||v.type===filter)&&(match(v,d,q)||hits.some(l=>l.from===v.id||l.to===v.id))).sort((a,b)=>Number(b.type==='Módulo')-Number(a.type==='Módulo'))
 const tree=trace(start?.id,links,closed)
 const focus=id=>{select(id);collapse([])}
 const newLink=id=>create('link',{from:id||start?.id||''})
 const modules=parts.filter(v=>v.type==='Módulo')
 return <div className="stack"><Actions scope><Add alt onClick={()=>create('part')}>Componente</Add><Add onClick={()=>newLink()}>Nova conexão</Add></Actions>
 <WiringNote focus={id=>{focus(id);set('');choose('')}}/>
 {start?.type==='Fusível'&&<FuseFlow fuse={start} links={links} focus={focus}/>}
 {m.brand==='Mercedes-Benz'&&<div className="filters"><small>Módulos</small>{['FR','MR'].map(n=>{const v=modules.find(v=>norm(v.name)===norm(n));return v?<button key={n} className="btn" onClick={()=>focus(v.id)}><Cpu size={17}/>{n}</button>:<Add alt key={n} onClick={()=>create('part',{name:n,type:'Módulo',system:n})}>Cadastrar {n}</Add>})}
 {m.id!=='pendente'&&<button className="link" onClick={()=>go('tree',{scope:'pendente',part:'fr'})}>Consultar FR sem chassi confirmado</button>}</div>}
 <div className="treegrid"><section className="panel nodes"><h2>Pontos elétricos</h2><Query value={q} change={set} placeholder="Fio, cor, pino ou código"/><Select options={unique(parts.map(v=>v.type))} value={filter} change={choose} empty="Todos os tipos"/>
 <div className="scrollnodes">{found.map(v=><button key={v.id} className={v===start?'active':''} onClick={()=>focus(v.id)}><strong>{v.name}</strong><small>{join(v.type,v.fn)}</small></button>)}
 {!found.length&&<Empty action={()=>create('part')} text="Cadastrar ponto">Nenhum ponto encontrado.</Empty>}</div></section>
 <div className="stack"><Section title={start?'Circuito de '+start.name:'Conexões'} actions={<button className="link" onClick={()=>collapse([])}>Expandir tudo</button>}>
 <div className="treeview">{tree.map(({id,depth,edge,repeat},i)=>{
 const v=d[id];if(!v)return null
 const branched=links.some(l=>l.id!==edge?.id&&(l.from===id||l.to===id))&&!repeat
 return <div key={i} className="branch" style={{marginLeft:Math.min(depth,8)*22}}>{edge&&<button className={'wire '+(hits.includes(edge)?'lime':'')} onClick={()=>view(edge)}><Cable size={16}/><span>{join(edge.name,[edge.color,edge.stripe].filter(Boolean).join('/'))}<small>{[d[edge.from]?.name,edge.pin1,'até',d[edge.to]?.name,edge.pin2].filter(Boolean).join(' ')}</small></span><Pencil size={14}/></button>}
 <div className="node">{branched?<button className="icon" title={closed.includes(id)?'Expandir':'Recolher'} onClick={()=>collapse(p=>p.includes(id)?p.filter(k=>k!==id):[...p,id])}>{closed.includes(id)?<ChevronRight size={17}/>:<ChevronDown size={17}/>}</button>:<CircleDot size={17}/>}
 <button className="flex1 nodetxt" onClick={()=>view(v)}><b>{v.name}</b><small>{join(v.type,repeat&&'já exibido',v.fn)}</small></button>
 {i>0&&<button className="icon" title="Seguir a partir daqui" onClick={()=>focus(id)}><Network size={17}/></button>}<button className="icon" title="Adicionar ramificação" onClick={()=>newLink(id)}><Plus size={19}/></button></div></div>})}
 {tree.length<=1&&<Empty icon={Network} action={()=>newLink()} text="Nova conexão">{start?.type==='Fusível'?'O circuito indicado na etiqueta aparece acima. O desenho dos fios depende das ligações cadastradas.':start?'Ainda não há ligações cadastradas neste ponto.':'Crie a primeira ligação com dois pontos novos ou existentes.'}</Empty>}</div>
 </Section><Note>Toque em um ponto para ver sua ficha ou no fio para revisar a conexão. Só aparecem as ligações registradas. Cores e trajetos de campo exigem confirmação no veículo.</Note></div></div></div>
}
const captions={name:'Nome',user:'Responsável da oficina',e5:'Total de ônibus Euro 5',e6:'Total de ônibus Euro 6',brand:'Fabricante do chassi',vehicleType:'Tipo de veículo',model:'Modelo',chassis:'Modelo do chassi',vin:'VIN / nº do chassi',year:'Ano',body:'Carroceria',coach:'Encarroçadora',euro:'Fase de emissões',engine:'Motor',harness:'Versão do chicote',systems:'Sistemas instalados',vehicle:'Veículo',part:'Componente',board:'Central',doc:'Documento de referência',type:'Tipo',date:'Data',system:'Sistema',fn:'Função',amps:'Corrente nominal (A)',pos:'Posição física',origin:'Origem da alimentação',dest:'Destino',pins:'Conectores e pinos',wire:'Identificação do fio',color:'Cor principal',stripe:'Listra',gauge:'Bitola (mm²)',signal:'Tipo de sinal',volts:'Tensão de referência (V)',ohms:'Resistência de referência (Ω)',condition:'Condição do teste',terminals:'Bobina, contatos e terminais',polarity:'Polaridade',ground:'Referência de massa',from:'Origem',to:'Destino',pin1:'Pino de origem',pin2:'Pino de destino',km:'Quilometragem',state:'Situação',symptoms:'Sintomas',dtc:'Códigos de falha',module:'Módulo de origem',context:'Contexto e quadro congelado',test:'Testes realizados',hypothesis:'Hipóteses',cause:'Causa confirmada',repair:'Solução ou reparo',supplies:'Peças utilizadas',result:'Validação do reparo',author:'Responsável',review:'Validação da informação',source:'Fonte ou evidência',notes:'Observações',edition:'Revisão do documento',steps:'Etapas do procedimento',limits:'Pontos de teste, valores e condições',protocol:'Protocolo e aplicação',warnings:'Cuidados e restrições',next:'Próxima manutenção',at:'Hora de início',end:'Hora de término',codeStatus:'Estado e frequência do código',address:'Localização',figure:'Orientação do desenho',alt:'Montagem alternativa',quantity:'Grandeza',unit:'Unidade',point:'Ponto de teste',instrument:'Instrumento',expected:'Valor esperado',value:'Valor medido',evidence:'Evidência',description:'Descrição do código',expiry:'Próxima revisão',detail:'Diferenças em relação ao modelo',guide:'Procedimento utilizado'}
const measure=['quantity','unit','point','ground','condition','instrument','expected','value','evidence']
function Measurements({list,change}){
 const units={'Tensão':'V','Resistência':'Ω','Corrente':'A','Temperatura':'°C','Pressão':'mbar','Frequência':'Hz'}
 return <div className="stack"><div className="line spread"><h3>Medições</h3><Add alt onClick={()=>change([...list,{quantity:'Tensão',unit:'V'}])}>Adicionar medição</Add></div>
 {list.map((v,i)=><div key={i} className="subform"><div className="line spread"><b>Medição {i+1}</b><button type="button" className="icon" title="Remover medição" onClick={()=>change(list.filter((_,j)=>i!==j))}><Trash2 size={17}/></button></div>
 <div className="formgrid">{measure.map(k=><label key={k}>{captions[k]}{['value','unit','point'].includes(k)?' *':''}<input value={v[k]||''} list={k==='quantity'?'grandezas':undefined} required={['value','unit','point'].includes(k)} inputMode={['expected','value'].includes(k)?'decimal':'text'} onChange={e=>{const val=e.target.value;change(list.map((m,j)=>i===j?{...m,[k]:val,...(k==='quantity'&&units[val]?{unit:units[val]}:{})}:m))}}/></label>)}</div></div>)}
 <datalist id="grandezas">{Object.keys(units).map(t=><option key={t}>{t}</option>)}</datalist></div>
}
function Checklist({list,change}){
 const complete=list.filter(v=>v.result!=='Pendente').length
 function patch(i,attrs){change(list.map((r,j)=>i===j?{...r,...attrs}:r))}
 return <div className="stack"><div className="line spread"><h3>Checklist guiado</h3><small>{complete} de {list.length} etapas</small></div>
 <progress value={complete} max={list.length||1}/>{list.map((s,i)=><div className="checkitem" key={i}>
 <div className="line"><span className="stepno">{i+1}</span><input aria-label={'Etapa '+(i+1)} value={s.text} required placeholder="Descreva o teste" onChange={e=>patch(i,{text:e.target.value})}/><button type="button" className="icon" title="Remover etapa" onClick={()=>change(list.filter((_,j)=>i!==j))}><X size={16}/></button></div>
 {i>0&&s.condition&&<small>{s.condition==='Reprovado'?'Se a etapa anterior falhar':'Se a etapa anterior for aprovada'}{list[i-1].result!==s.condition?' · condição não atendida':''}</small>}
 <div className="line wrap"><Select options={['Pendente','Aprovado','Reprovado','Não se aplica']} value={s.result} change={v=>patch(i,{result:v})} label="Resultado" empty={false}/>{i>0&&<Select value={s.condition} options={[['Aprovado','Se a anterior passar'],['Reprovado','Se a anterior falhar']]} empty="Sempre" change={v=>patch(i,{condition:v})}/>}<input placeholder="Resultado ou observação" aria-label="Resultado observado" value={s.note||''} onChange={e=>patch(i,{note:e.target.value})}/></div></div>)}
 <Add alt onClick={()=>change([...list,...checks([''])])}>Adicionar etapa</Add></div>
}
function Edit({v:initial}){
 const {all,d:data,models,vehicles,save,go,view,pop}=useApp()
 const [d,set]=state(initial),[busy,wait]=state(false),[error,err]=state(''),[pending,queue]=state([])
 const k=d.kind,exists=!!data[d.id],st=k==='setup',inc=k==='incident',field=v=>set(p=>({...p,...v}))
 const heading=exists?'Editar '+kinds[k].toLowerCase():'Cadastrar '+kinds[k].toLowerCase()
 const forScope=v=>v.model===d.model&&(!v.vehicle||v.vehicle===d.vehicle)
 const parts=all.filter(v=>v.kind==='part'&&forScope(v)),boards=all.filter(v=>v.kind==='board'&&forScope(v))
 const docOpts=all.filter(v=>v.kind==='doc'&&(!v.model||forScope(v))).map(v=>[v.id,v.name])
 const partOpts=parts.map(v=>[v.id,join(v.name,v.type,data[v.board]?.name)])
 const locked=exists&&['board','part','link'].includes(k)&&all.some(v=>[v.board,v.from,v.to,v.part].includes(d.id))
 function update(key,value){
  const x={[key]:value}
  if(key==='model')Object.assign(x,{vehicle:'',part:'',board:'',from:'',to:'',doc:'',x:null,y:null,slot:''})
  if(key==='board'){Object.assign(x,{slot:'',x:null,y:null,alternative:''});if(data[value]?.vehicle)x.vehicle=data[value].vehicle}
  if(key==='type'&&value!=='Fusível')x.amps=''
  if(key==='slot'){const [i,j]=value.split('-').map(Number);Object.assign(x,{pos:value?position(i,j):'',alternative:'',x:null,y:null})}
  if(key==='vehicle'){if(!inc||data[value]?.model!==d.model)Object.assign(x,{part:'',board:'',from:'',to:'',doc:''});if(inc)x.model=data[value]?.model||''}
  if(key==='guide'){
   if(d.checks?.some(r=>r.result!=='Pendente'||r.note)&&!confirm('Substituir as etapas e seus resultados?'))return
   x.checks=value&&data[value]?.steps?checks(clean(data[value].steps)):checks()
   if(value)x.system=data[value].system
  }
  field(x)
 }
 function input(key,opts={}){
  const {title=captions[key],required=false,wide=false,options,empty='Selecionar',placeholder='',type='text',disabled=false}=opts
  return <label key={key} className={wide||type==='area'?'full':''}>{title}{required?' *':''}
  {options?<Select value={d[key]} label={title} options={options} change={v=>update(key,v)} empty={empty} required={required} disabled={disabled}/>:type==='area'?<textarea rows={key==='steps'?6:3} required={required} value={d[key]||''} placeholder={placeholder} onChange={e=>update(key,e.target.value)}/>:<input type={type} disabled={disabled} required={required} min={type==='number'?0:undefined} step={type==='number'?1:undefined} value={d[key]??''} list={key==='system'?'sistemas':undefined} maxLength={key==='name'?120:600} onChange={e=>update(key,e.target.value)} placeholder={placeholder}/>}</label>
 }
 const fields=s=>s.split(' ').map(f=>f.startsWith('*')?input(f.slice(1),{type:'area'}):input(f))
 const select=(key,options,empty,required=false,title,disabled=false)=>input(key,{options,empty,title,required,disabled})
 const stepsOpts=all.filter(v=>v.kind==='guide'&&(!v.model||forScope(v))&&v.steps).map(v=>[v.id,v.name])
 const modelOpts=models.map(m=>[m.id,label(m)])
 const vopts=vehicles.filter(v=>inc||v.model===d.model).map(v=>[v.id,join(v.name,label(data[v.model]))])
 const systems=unique(all.map(v=>v.system).concat(['Linha CAN','OBD','Sensores','Regeneração','Partida','Carroceria','Elétrica','Iluminação','Motor','Freios']))
 async function submit(e){
  e.preventDefault()
  if(busy)return
  wait(true);err('')
  try{
   const copy={...d,name:d.name.trim(),files:[...(d.files||[])]},extra=[]
   const fail=s=>{throw new Error(s)}
   if(!copy.name)fail('Informe uma identificação.')
   if(k==='link'){
    for(const x of ['from','to'])if(copy[x]==='new'){
     const node={kind:'part',id:uid(),rev:0,name:copy[x+'Name']?.trim(),type:copy[x+'Type']||'Conector',model:d.model,vehicle:d.vehicle||'',system:d.system,review:'Em investigação',source:d.source,author:d.author}
     if(!node.name)fail('Informe a identificação dos pontos.')
     extra.push(node);copy[x]=node.id
    }
    if(copy.from===copy.to)fail('Escolha dois pontos diferentes.')
   }
   if(k==='vehicle'&&vehicles.some(v=>v.id!==d.id&&norm(v.name)===norm(copy.name)))fail('Já há um veículo com essa identificação.')
   if(k==='part'&&d.board&&parts.some(v=>v.id!==d.id&&v.board===d.board&&((d.slot&&d.slot===v.slot)||norm(d.name)===norm(v.name))))fail('Essa posição ou esse código já existe nesta central.')
   if(d.review==='Validado'&&!d.source?.trim()&&!copy.files.length&&!pending.length)fail('Identifique a fonte ou anexe uma evidência para validar.')
   if(inc&&d.state==='Resolvido'&&(!d.repair?.trim()||!d.result?.trim()))fail('Informe a solução e a validação do reparo para encerrar o caso.')
   for(const f of pending){
    if(k==='board'&&!f.type.startsWith('image/'))fail('O mapa da central precisa de uma foto. Guarde PDFs em Documentos.')
    const res=await api('files',{method:'POST',headers:{'content-type':f.type},body:f})
    copy.files.push({...res,name:f.name})
   }
   const [result]=await save([copy,...extra])
   pop()
   if(!exists){
    if(k==='model'||k==='vehicle')go('fleet',{tab:k==='vehicle'?'Veículos':'Modelos',scope:result.id})
    else if(k==='board'||(k==='part'&&result.board))go('box',{scope:result.vehicle||result.model,board:result.board||result.id,part:k==='part'?result.id:''})
    else if(k==='link'||k==='part')go('tree',{scope:result.vehicle||result.model,part:result.from||result.id})
    else view(result)
   }
  }catch(e){err(e.message||'Falha ao salvar. Tente novamente.')}finally{wait(false)}
 }
 const newNode=x=>d[x]==='new'&&<>{input(x+'Name',{title:'Novo ponto de '+(x==='from'?'origem':'destino'),required:true})}{select(x+'Type',types,'Conector',false,'Tipo do ponto')}</>
 const boardLayout=layouts[d.board]
 const nameLabel={vehicle:'Prefixo ou identificação',model:'Nome do modelo',part:'Código ou identificação',incident:'Título da ocorrência',link:'Nome da ligação',guide:'Título do procedimento',doc:'Título do documento',board:'Nome da central'}[k]
 const dirty=d!==initial||pending.length>0
 return <Modal title={heading} dirty={dirty} wide={!st} foot={<>{error&&<span role="alert" className="error flex1">{error}</span>}<button className="btn" type="button" disabled={busy} onClick={()=>{if(!dirty||confirm('Sair sem salvar?'))pop()}}>Cancelar</button><button className="btn primary" type="submit" form={'form-'+d.id} disabled={busy}>{busy?<LoaderCircle className="spin" size={18}/>:<Save size={17}/>} {busy?'Salvando…':'Salvar'}</button></>}>
 <form id={'form-'+d.id} className="stack form" onSubmit={submit}>
 {st?<div className="formgrid">{input('user',{required:true,wide:true,title:'Nome de exibição'})}{['e5','e6'].map(id=>input(id,{type:'number',required:true}))}</div>:<>
 <div className="formgrid">{input('name',{title:nameLabel,required:true,wide:true,placeholder:k==='board'?'Ex. Central A':''})}
 {!inc&&k!=='model'&&select('model',modelOpts,['doc','guide'].includes(k)?'Todos os modelos':'Selecione o modelo',!['doc','guide'].includes(k),undefined,locked)}
 {inc&&select('vehicle',vopts,'Selecione o veículo',true)}
 {inc&&input('date',{type:'date',required:true})}
 {d.model&&!inc&&!['model','vehicle'].includes(k)&&select('vehicle',vopts,'Todo o modelo',false,'Aplicação',locked)}
 {locked&&<small className="full">Este registro tem vínculos. Para alterar a aplicação, desvincule-os primeiro.</small>}
 {k==='model'&&<>{select('vehicleType',['Ônibus','Automóvel','Caminhão','Utilitário','Outro'],false,true)}{input('brand',{required:true})}{fields('chassis coach body year engine euro harness systems')}</>}
 {k==='vehicle'&&fields('vin year harness systems *detail')}
 {!['model','vehicle'].includes(k)&&input('system',{required:inc||k==='guide'})}
 {k==='part'&&<>{select('type',types,false,true)}{select('board',boards.map(v=>[v.id,v.name]),'Fora da caixa')}{boardLayout&&select('slot',boardLayout.flatMap((r,i)=>r.split(' ').map((_,j)=>[i+'-'+j,position(i,j)]).filter(([key])=>!parts.some(p=>p.board===d.board&&p.slot===key&&p.id!==d.id))),'Sem posição fixa',false,'Posição no desenho')}{fields('pos alt')}{d.type==='Fusível'&&input('amps',{placeholder:'Ex. 7,5'})}{input('fn',{wide:true})}
 {d.type==='Relé'&&input('terminals',{wide:true})}{d.type==='Diodo'&&input('polarity')}{fields('origin dest pins wire color stripe gauge signal volts ohms condition ground address')}{select('doc',docOpts,'Sem documento')}</>}
 {k==='board'&&fields('address figure edition')}
 {k==='link'&&<>{select('from',[['new','+ Novo ponto de origem'],...partOpts],'Selecionar ponto',true)}{newNode('from')}{input('pin1')}{select('to',[['new','+ Novo ponto de destino'],...partOpts],'Selecionar ponto',true)}{newNode('to')}{input('pin2')}{fields('wire color stripe gauge fn signal volts ohms condition')}{select('doc',docOpts,'Sem documento')}</>}
 {inc&&<>{select('state',states,false,true)}{input('km')}{select('part',partOpts,'Sem componente')}{fields('dtc module codeStatus *symptoms *context *test *hypothesis')}{norm(d.system).includes('regener')&&<>{input('at',{type:'time'})}{input('end',{type:'time'})}{input('next',{type:'date'})}</>}</>}
 {k==='guide'&&<>{select('part',partOpts,'Sem componente')}{fields('protocol module dtc description *symptoms *hypothesis *limits')}{input('steps',{type:'area',title:'Etapas do checklist, uma por linha',required:true})}{fields('*warnings')}{select('doc',docOpts,'Sem documento')}{input('expiry',{type:'date'})}</>}
 {k==='doc'&&<>{input('date',{type:'date'})}{input('edition')}{select('part',partOpts,'Sem componente')}</>}
 </div>
 {inc&&<><Safety/><Measurements list={d.measures||[]} change={measures=>field({measures})}/>
 {select('guide',stepsOpts,'Checklist da oficina',false,'Aplicar procedimento (substitui etapas)')}
 <Checklist list={d.checks||[]} change={checks=>field({checks})}/>
 <h3>Conclusão</h3><div className="formgrid">{fields('*cause *repair supplies *result')}</div></>}
 <div className="formgrid">{fields('*notes')}{select('review',reviews,false)}{input('author')}{input('source',{wide:true})}</div>
 <div className="line spread wrap"><h3>{k==='board'?'Foto da central':'Fotos e anexos'}</h3><label className="btn upload"><Paperclip size={16}/>Anexar arquivo<input type="file" multiple accept={k==='board'?'image/*':'image/*,application/pdf'} onChange={e=>{queue([...pending,...Array.from(e.target.files||[])]);e.target.value=''}}/></label></div>
 <small>{k==='board'?'A primeira imagem serve de fundo para marcar as posições. ':''}Até 4 MB por arquivo. Acesso privado.</small>
 <Files files={d.files} remove={i=>field({files:d.files.filter((_,j)=>j!==i)})}/>{pending.map((v,i)=><div className="line" key={i}><span className="ell flex1">{v.name}</span><button className="icon" type="button" onClick={()=>queue(pending.filter((_,j)=>j!==i))} title="Remover"><X size={17}/></button></div>)}
 <datalist id="sistemas">{systems.map(x=><option key={x} value={x}/>)}</datalist>
 </>}</form></Modal>
}
function Detail({v,past}){
 const {canEdit}=useApp()
 const {d,all,go,open,create,save,pop,view,m,scope,vehicle}=useApp()
 const [error,err]=state('')
 const inc=v.kind==='incident',isModel=['vehicle','model'].includes(v.kind),isPart=v.kind==='part',isLink=v.kind==='link',isBoard=v.kind==='board'
 const scopeId=isModel?v.id:v.vehicle||v.model,model=v.kind==='model'?v:d[v.model]||m
 const args={scope:scopeId,...(isPart?{part:v.id}:{}),...(isBoard||v.board?{board:v.board||v.id}:{})}
 const related=all.filter(o=>o.id!==v.id&&(o.part===v.id||o.from===v.id||o.to===v.id||o.doc===v.id||o.guide===v.id||(v.kind==='vehicle'&&o.vehicle===v.id)||(v.kind==='model'&&o.model===v.id&&o.kind==='vehicle')))
 const linksToMe=related.length||all.some(o=>o.board===v.id||o.model===v.id)
 const removable=!['torino','pendente','x5','A','B','global'].includes(v.id)
 const change=async mode=>{
  if(mode==='remove'&&linksToMe){err('O registro tem vínculos. Edite ou desvincule os itens relacionados antes de removê-lo.');return}
  if(mode==='remove'&&!confirm('Remover '+v.name+'? As versões anteriores serão preservadas.'))return
  try{await save([{...v,...(mode==='remove'?{removed:true}:{state:'Reincidente'})}]);if(mode==='remove'){pop();if(v.id===scope)go('home',{scope:'torino'})}}catch(e){err(e.message)}
 }
 const filter=v.kind==='model'?{model:v.id}:{vehicle:v.id}
 const fields=Object.keys(captions).filter(k=>!['state','review','name','steps'].includes(k)&&(v[k]||k==='amps'&&v.type==='Fusível'||k==='fn'&&isPart))
 return <Modal title={kinds[v.kind]+(past?' · Versão anterior':'')} wide foot={past?<small>Registro de leitura</small>:<>
 <button title="Histórico de versões" className="btn" onClick={()=>open('history',v)}><History size={17}/>Versões</button>
 {canEdit&&removable&&<button className="icon danger" title="Remover registro" onClick={()=>change('remove')}><Trash2 size={17}/></button>}
 <span className="flex1"/>{canEdit&&<button className="btn primary" onClick={()=>open('edit',v)}><Pencil size={16}/>Editar</button>}</>}>
 <div className="stack">
 <div className="line spread"><h2 className="detailtitle">{v.name}</h2>{!past&&<Fav v={v}/>}</div>
 <div className="line wrap">{inc&&<Status v={v.state}/>}<Status v={v.review}/><small>{v.changed?new Date(v.changed).toLocaleString('pt-BR'):'Acervo inicial'}</small></div>{error&&<p className="error">{error}</p>}
 {!past&&<div className="line wrap">
 {(isModel||isBoard||v.board)&&<button className="btn" onClick={()=>go('box',args)}><Fuse size={17}/>Caixa de fusíveis</button>}
 {(isModel||isPart||isLink)&&<button className={v.type==='Fusível'?'btn primary':'btn'} onClick={()=>go('tree',{...args,...(isLink?{part:v.from}:{})})}><Network size={17}/>Árvore elétrica</button>}
 {isPart&&<Add alt onClick={()=>create('link',{model:v.model,vehicle:v.vehicle||'',from:v.id})}>Conexão</Add>}
 {isModel&&[['home','Visão geral'],['parts','Módulos','Módulo'],['parts','Sensores','Sensor'],['incidents','Diagnósticos'],['guides','CAN e OBD','CAN'],['docs','Documentos'],['records','Histórico']].map(([p,l,type])=><button key={l} className="btn" onClick={()=>go(p,{scope:scopeId,model:model.id,...(p==='incidents'?filter:{}),type:type||''})}>{l}</button>)}
 {isModel&&model.vehicleType==='Ônibus'&&<button className="btn" onClick={()=>go('incidents',{...filter,system:'Regeneração'})}>Regeneração</button>}
 {inc&&<><button className="btn" onClick={()=>open('compare',v)}><GitCompare size={17}/>Comparar</button>{v.state==='Resolvido'&&<button className="btn" onClick={()=>change('reopen')}>Reabrir</button>}</>}
 {v.kind==='guide'&&v.steps&&<button className="btn" onClick={()=>create('incident',{model:v.model||m.id,vehicle:v.vehicle||(v.model&&v.model!==m.id?'':vehicle?.id),system:v.system,guide:v.id,checks:checks(clean(v.steps))})}><ClipboardList size={17}/>Usar checklist</button>}
 {(isPart||v.kind==='vehicle')&&<Add alt onClick={()=>create('incident',{vehicle:v.kind==='vehicle'?v.id:v.vehicle||'',model:v.model,part:isPart?v.id:'',system:v.system})}>Ocorrência</Add>}
 </div>}
 {v.kind==='guide'&&<Safety/>}
 <dl className="facts">{fields.map(k=><div key={k} className={String(v[k]).length>60?'full':''}><dt>{captions[k]}</dt><dd>{refs.includes(k)&&d[v[k]]?<button className="link" onClick={()=>view(d[v[k]])}>{label(d[v[k]])}</button>:['date','next','expiry'].includes(k)?fmt(v[k]):v[k]||'Não cadastrado'}</dd></div>)}</dl>
 {isPart&&v.doc==='zgs'&&<Note>Transcrição da etiqueta. Confirme a montagem e o valor nominal na documentação do veículo. <button className="link" onClick={()=>view(d.zgs)}>Conferir fotos</button></Note>}
 {v.steps&&<div><h3>Etapas</h3><ol>{clean(v.steps).map((s,i)=><li key={i}>{s}</li>)}</ol></div>}
 {inc&&<><h3>Medições · {v.measures?.length||0}</h3>{v.measures?.map((r,i)=><dl className="facts" key={i}>{Object.keys(r).map(k=><div key={k}><dt>{captions[k]}</dt><dd>{r[k]}</dd></div>)}</dl>)}
 <h3>Checklist · {(v.checks||[]).filter(r=>r.result!=='Pendente').length}/{v.checks?.length||0}</h3>
 <div>{v.checks?.map((r,i)=><div key={i} className="checkresult"><div className="flex1">{r.text}{r.condition&&<small>Se o resultado anterior for “{r.condition}”</small>}{r.note&&<small>{r.note}</small>}</div><Status v={r.result}/></div>)}</div>
 {canEdit&&!past&&<button className="btn" onClick={()=>open('edit',v)}>Atualizar diagnóstico e checklist</button>}</>}
 <Files files={v.files}/>
 {!past&&related.length>0&&<div><h3>Registros relacionados</h3>{related.map(x=><Row key={x.id} v={x}/>)}</div>}
 </div></Modal>
}
function Versions({v}){
 const {open,save,pop,all,canEdit}=useApp(),[list,set]=state([]),[error,err]=state('')
 useEffect(()=>{api('records?history='+v.id).then(set).catch(e=>err(e.message))},[v.id])
 async function recover(old){
  if(!confirm('Recuperar esta versão? A atual continuará no histórico.'))return
  if(refs.some(k=>old[k]&&!all.some(v=>v.id===old[k]))){err('Recupere os registros vinculados antes de restaurar esta versão.');return}
  try{await save([{...old,rev:v.rev,removed:false}]);pop()}catch(e){err(e.message)}
 }
 return <Modal title="Histórico de versões"><h3>{v.name}</h3>{error&&<p className="error">{error}</p>}{list.map((c,i)=><div className="version" key={c.rev}><button className="flex1" onClick={()=>open('past',c)}><strong>{c.removed?'Removido':c.rev?'Revisão '+c.rev:'Registro inicial'}{!i?' · Atual':''}</strong><small>{c.changed?new Date(c.changed).toLocaleString('pt-BR'):c.source||'Acervo inicial'}</small></button>{canEdit&&i>0&&!c.removed&&<button className="btn" onClick={()=>recover(c)}>Recuperar</button>}</div>)}</Modal>
}
function Incidents(){
 const {d,items,models,vehicles,params,create,open}=useApp(),list=items('incident').sort((a,b)=>b.date.localeCompare(a.date))
 const [q,set]=state(''),[m,model]=state(params.model||''),[s,sys]=state(params.system||''),[t,status]=state(''),[vid,veh]=state(params.vehicle||'')
 const filtered=list.filter(v=>(!m||v.model===m||d[v.vehicle]?.model===m)&&(!t||v.state===t)&&(!s||v.system===s)&&(!vid||v.vehicle===vid)&&match(v,d,q))
 const fresh=()=>create('incident',{...(vid?{vehicle:vid,model:d[vid].model}:m?{model:m,vehicle:''}:{}),system:s})
 return <div className="stack"><Actions><button className="btn" onClick={()=>sys(s==='Regeneração'?'':'Regeneração')}>{s==='Regeneração'?'Todos os sistemas':'Regeneração'}</button>{list.length>1&&<button className="btn" onClick={()=>open('compare',filtered[0]||list[0])}><GitCompare size={17}/>Comparar casos</button>}<Add onClick={fresh}>Nova ocorrência</Add></Actions>
 <div className="filters"><Query value={q} change={set} placeholder="Falha, código ou solução"/><Select options={models.map(v=>[v.id,label(v)])} value={m} change={model} empty="Todos os modelos"/><Select value={vid} change={veh} options={vehicles.map(v=>[v.id,v.name])} empty="Todos os veículos"/><Select value={s} change={sys} options={unique(list.map(v=>v.system))} empty="Todos os sistemas"/><Select options={states} value={t} change={status} empty="Situação"/></div>
 <Section title={filtered.length+(filtered.length===1?' ocorrência':' ocorrências')} actions={<small>{filtered.filter(v=>v.state!=='Resolvido').length} em aberto</small>}>{filtered.map(v=><CaseRow key={v.id} v={v}/>)}{!filtered.length&&<Empty text="Nova ocorrência" action={fresh}>Nenhuma ocorrência nesta seleção.</Empty>}</Section>
 {s==='Regeneração'&&<Note>Registre a data da próxima manutenção na ficha. Cada modelo mantém seu histórico de intervenções e resultados.</Note>}</div>
}
function Compare({v}){
 const {d,items,view}=useApp(),cases=items('incident'),[first,a]=state(v.id),[second,b]=state('')
 const l=d[first],score=x=>reason(l,x).length+(l.model===x.model&&l.model!=='pendente'?10:0)
 const choices=cases.filter(x=>x.id!==first).sort((x,y)=>score(y)-score(x)),r=choices.find(x=>x.id===second)||choices[0]
 const options=c=>c.map(x=>[x.id,join(d[x.vehicle]?.name,x.name,fmt(x.date))])
 if(!r)return <Modal title="Comparar casos"><Empty>Cadastre outra ocorrência para comparar.</Empty></Modal>
 const lines=['vehicle','model','date','system','state','module','part','dtc','symptoms','test','measures','cause','repair','result']
 const value=(v,k)=>k==='measures'?v.measures?.map(o=>[o.point,o.value,o.unit,o.condition].filter(Boolean).join(' ')).join('\n'):k==='date'?fmt(v.date):refs.includes(k)?label(d[v[k]]):v[k]
 return <Modal title="Comparar casos" wide><div className="stack">
 <div className="pair"><Select label="Primeiro caso" options={options(cases)} value={l.id} change={s=>{a(s);b('')}} empty={false}/><Select label="Segundo caso" options={options(choices)} value={r.id} change={b} empty={false}/></div>
 <Note>{reason(l,r).join(' · ')||'Sem correspondência direta'}. {l.model===r.model&&l.model!=='pendente'?'':'Compatibilidade de chassi a confirmar. '}Semelhanças não confirmam a causa.</Note>
 <div className="pair">{[l,r].map(v=><button className="link" key={v.id} onClick={()=>view(v)}>{v.name}</button>)}</div>
 {lines.map(k=><div className="compare" key={k}><small>{captions[k]||'Medições'}</small><div className="pair"><span>{value(l,k)||'—'}</span><span>{value(r,k)||'—'}</span></div></div>)}</div></Modal>
}
function asData(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob)})}
function ReaderAccess(){
 const [list,set]=state([]),[email,change]=state(''),[note,say]=state(''),[busy,wait]=state(false),[invite,setInvite]=state('')
 const reload=()=>api('access').then(set)
 useEffect(()=>{reload().catch(e=>say(e.message))},[])
 async function update(action,value){
  wait(true);say('');setInvite('')
  try{const result=await api('access',{method:'POST',body:JSON.stringify({action,email:value})});setInvite(result.code||'');change('');await reload();say(result.code?'Convite criado para '+value+'. Vence em 7 dias.':action==='approve'?'Acesso de consulta liberado.':'Acesso removido.')}
  catch(e){say(e.message)}finally{wait(false)}
 }
 return <Section title="Pessoas autorizadas"><div className="stack inset aic-access">
 <p>Envie o código apenas para a pessoa aprovada. Ela cria a conta com o e-mail que você cadastrou. Só você pode editar.</p>
 <form className="line wrap" onSubmit={e=>{e.preventDefault();update('approve',email)}}><label className="flex1">E-mail da pessoa<input type="email" required value={email} onChange={e=>change(e.target.value)}/></label><button className="btn primary" disabled={busy}>Autorizar consulta</button></form>
 {list.map(v=><div className="line spread" key={v.email}><span>{v.email} · {v.status}</span>{v.status==='Revogado'?<button className="btn" disabled={busy} onClick={()=>update('approve',v.email)}>Autorizar</button>:<button className="btn" disabled={busy} onClick={()=>update('revoke',v.email)}>Revogar</button>}</div>)}
 {note&&<p role="status">{note}</p>}{invite&&<label>Código de convite<input value={invite} readOnly onFocus={e=>e.target.select()}/></label>}</div></Section>
}
function Backup(){
 const {d,setup,open,save,canEdit,account}=useApp()
 const [progress,set]=state(''),[busy,b]=state(false)
 async function download(){
  b(true);set('Reunindo fichas…')
  try{
   const records=Object.values(d),history={},assets={}
   for(const v of records)if(v.rev>0)history[v.id]=await api('records?history='+v.id)
   for(const v of [...records,...Object.values(history).flat()])for(const f of (v.files||[])){
    if(assets[f.id])continue
    set('Incluindo '+f.name)
    const res=await fetch(src(f.id));if(!res.ok)throw Error('Anexo indisponível. Tente novamente.')
    assets[f.id]=await asData(await res.blob())
   }
   const url=URL.createObjectURL(new Blob([JSON.stringify({format:'AIC-1',records,history,assets})],{type:'application/json'}))
   const a=document.createElement('a');a.href=url;a.download='AutoTech-'+day()+'.json';document.body.appendChild(a);a.click();a.remove()
   setTimeout(()=>URL.revokeObjectURL(url),60000)
   set('Cópia gerada com '+records.length+' fichas e '+Object.keys(assets).length+' anexos.')
  }catch(e){set(e.message)}finally{b(false)}
 }
 async function restore(f){
  b(true);set('Verificando cópia…')
  try{
   const pack=JSON.parse(await f.text())
   if(pack.format!=='AIC-1'||!Array.isArray(pack.records)||!pack.records.every(valid))throw Error('Formato de cópia inválido.')
   const records=pack.records.filter(v=>JSON.stringify(d[v.id])!==JSON.stringify(v))
   if(!records.length){set('A base já está atualizada.');return}
   if(!confirm('Importar a versão salva de '+records.length+' fichas? Alterações atuais permanecem no histórico.')){set('Importação cancelada.');return}
   const mapped={}
   for(const v of records){
    v.rev=d[v.id]?.rev||0
    for(const file of v.files||[]){
     if(file.id.startsWith('ref'))continue
     if(!mapped[file.id]){
      const asset=pack.assets?.[file.id];if(typeof asset!=='string'||!asset.startsWith('data:'))throw Error('Um anexo está ausente da cópia.')
      const blob=await (await fetch(asset)).blob()
      const uploaded=await api('files',{method:'POST',headers:{'content-type':blob.type},body:blob})
      mapped[file.id]=uploaded.id
     }
     file.id=mapped[file.id]
    }
   }
   for(let i=0;i<records.length;i+=60){set('Importando fichas '+(i+1)+' a '+Math.min(i+60,records.length));await save(records.slice(i,i+60),'')}
   set('Importação concluída.')
  }catch(e){set('Importação interrompida. '+e.message)}finally{b(false)}
 }
 return <div className="stack"><Section title="Minha oficina" actions={canEdit&&<button className="btn" onClick={()=>open('edit',setup)}><Pencil size={16}/>Editar</button>}><dl className="facts inset"><div><dt>Nome de exibição</dt><dd>{setup.user}</dd></div><div><dt>Acesso</dt><dd>Privado · {canEdit?'Administrador':'Somente consulta'}</dd></div><div><dt>Frota Euro 5</dt><dd>{setup.e5} ônibus</dd></div><div><dt>Frota Euro 6</dt><dd>{setup.e6} ônibus</dd></div></dl></Section>
 {canEdit&&<Section title="Cópia de segurança"><div className="stack inset"><p>Exporte fichas, versões e anexos em um arquivo JSON. Guarde a cópia em local privado. A importação recupera as últimas fichas do arquivo e mantém o histórico atual da oficina.</p>
 <div className="line wrap"><button className="btn primary" disabled={busy} onClick={download}><Download size={17}/>Exportar base</button><label className="btn upload"><Upload size={17}/>Importar cópia<input type="file" accept=".json" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)restore(f);e.target.value=''}}/></label></div>
 {progress&&<Note>{progress}</Note>}</div></Section>}
 {canEdit&&<ReaderAccess/>}
 <Section title="Sessão"><div className="line wrap inset"><span>{account.email}</span><button className="btn" onClick={async()=>{await api('session',{method:'POST',body:JSON.stringify({action:'logout'})});location.replace('/entrar')}}>Sair</button></div></Section>
 <Section title="Acesso pelo iPhone"><div className="inset"><p>No Safari, abra Compartilhar e escolha “Adicionar à Tela de Início”. Use a mesma conta para acessar as fichas salvas. A consulta precisa de internet.</p></div></Section></div>
}

function WiringNote({focus}){
 const {m,vehicle,setup,all,save,go,view,d,canEdit}=useApp()
 const [value,write]=state(''),[busy,wait]=state(false),[result,show]=state(null)
 if(!canEdit)return null
 async function apply(){
  if(busy||!value.trim())return
  wait(true);show(null)
  try{
   const note=await parseNote(value)
   const p=plan(note,all,m.id,vehicle?.id,setup.user)
   if(p.cards.length){
    if(p.protected&&!confirm('A ligação está validada. Função atual: '+p.old+'\n'+p.summary+'\nAplicar e voltar para “Em investigação”?'))return
    await save(p.cards,'')
   }
   show({...p,mode:note.used?'IA local':'Leitura por regras',status:!p.cards.length?'Já registrado':p.old?'Atualizado':'Cadastrado'})
   write('')
   if(focus)focus(p.connector)
  }catch(e){show({error:e.message})}finally{wait(false)}
 }
 return <section className="panel wiring">
 <div className="wiringTop"><h2><Cable size={20}/> Atualizar por texto</h2>{!focus&&<ModelButton/>}</div>
 <div className="wiringInput"><textarea aria-label="Descreva a ligação" rows={2} maxLength={420} disabled={busy} value={value} onChange={e=>{write(e.target.value);show(null)}} placeholder="Exemplo fictício: o fio 7 da tomada X1 aciona a lâmpada."/>
 <button className="btn primary" disabled={busy||!value.trim()} onClick={apply}>{busy?<LoaderCircle className="spin" size={17}/>:<Save size={17}/>}{busy?'Lendo…':'Aplicar ao mapa'}</button></div>
 <small>Uma ligação por vez · O relato fica em investigação até a validação.</small>
 <div aria-live="polite">{result&&(result.error?<p role="alert">{result.error}</p>:<div className="wiringDone"><strong>{result.status} · {result.mode}</strong><div>{result.summary}</div><div className="line wrap"><button className="link" onClick={()=>view(d[result.wire])}>Ver ficha</button>{!focus&&<button className="link" onClick={()=>go('tree',{scope:vehicle?.id||m.id,part:result.connector})}>Ver na árvore</button>}</div></div>)}</div>
 </section>
}

import {checks,collect,layouts,extra,position} from './domain.js'
import {legend} from './legend.js'
const items=[]
function add(kind,id,name,details){items.push({kind,id,name,rev:0,source:'Base de demonstração',review:'Em investigação',...details})}
const mb={brand:'Mercedes-Benz',vehicleType:'Ônibus'},e5={...mb,euro:'Euro 5'},source='Etiqueta ZGS 015 · 21/11/2014'
add('setup','global','Minha oficina',{e5:'0',e6:'0',user:'Oficina'})
add('model','torino','Torino 07',{...e5,coach:'Marcopolo',body:'Torino 07',notes:'Centrais A e B da etiqueta ZGS 015. A data da etiqueta não indica o ano do chassi.'})
add('model','neobus','Neobus',{...e5,coach:'Neobus'})
add('model','apache5','Apache',{...e5,coach:'CAIO',body:'Apache'})
add('model','apache6','Apache',{...mb,coach:'CAIO',body:'Apache',euro:'Euro 6'})
add('model','x5','X5 E53',{brand:'BMW',vehicleType:'Automóvel',chassis:'E53',engine:'M54 · 3.0i',year:'2005',body:'X5'})
add('model','pendente','Mercedes a identificar',{...mb,notes:'Registros de campo sem correspondência de chassi confirmada. Confira a aplicação antes de associar um mapa.'})
add('doc','zgs','Torino 07 · Legenda ZGS 015',{model:'torino',files:[],source,edition:'ZGS 015',date:'2014-11-21',system:'Elétrica',notes:'Chicote à esquerda. Asterisco indica montagem conforme necessidade. A presença na legenda não garante instalação no veículo.'})
for(const [i,b] of ['A','B'].entries())add('board',b,'Central '+b,{model:'torino',source,system:'Elétrica',files:[],notes:'Chicote à esquerda · '+(i?'quadro inferior':'quadro superior')+'. '+(i?'20V06 pode substituir 03V02. O bloco inferior tem alternativa com 02F06 e 15F07.':'12K04 pode substituir 22K06. 12F08 pode substituir 01F41. Parte da alternativa da primeira coluna ficou fora da foto.')})
const notes={'30F06':'Amperagem encoberta pela dobra na legenda. Conferir no original.','13V08':'O código aparece no mapa, mas a linha da legenda está danificada. Confirmar função.','12K04':'Alternativa a 22K06.','12F08':'Alternativa a 01F41.','20V06':'Alternativa a 03V02.','15F07':'Alternativa do bloco inferior B. Ver foto.','02F06':'Alternativa do bloco inferior B. Ver foto.'}
for(const line of legend.split('\n')){
 const [code,amps,fn]=line.split('|'),type={K:'Relé',V:'Diodo',F:'Fusível',A:'Outro'}[code[2]]
 let board='',pos='',slot='',alternative=''
 for(const b of ['A','B']){
  layouts[b].forEach((row,i)=>{const j=row.split(' ').indexOf(code);if(j>=0){board=b;pos=position(i,j);slot=i+'-'+j}})
  if(extra[b].includes(code)){board=b;alternative=['15K19','60A04'].includes(code)?'Externo':'Alternativo';pos=alternative==='Externo'?'Externo · acima da central':'* Montagem alternativa'}
 }
 const system=/freio|ABS/i.test(fn)?'Freios':/articula/i.test(fn)?'Articulação':/câmbio|retarder|eixo/i.test(fn)?'Transmissão':/fuel|combustível/i.test(fn)?'Combustível':({'30':'Iluminação','10':'Partida','03':'Emergência','33':'Carroceria','15':'Arrefecimento','04':'Gerenciamento de frota','05':'Diagnose','17':'Pós-tratamento','31':'Motor','14':'Retarder','20':'Freios','24':'Pneumática','47':'Freios','60':'Instrumentação','63':'Freios'})[code.slice(0,2)]||'Alimentação'
 add('part','t'+code,code,{type,amps,fn,board,slot,pos:pos||'Somente na legenda · posição a confirmar',alternative,model:'torino',system,source,doc:'zgs',notes:notes[code]||''})
}
const fr={model:'pendente',system:'FR',source:'Diagrama FR Mercedes v0.1 · pág. 1 · 04/12/2026',doc:'frpdf'}
add('doc','frpdf','Diagrama FR · ST1 a ST4',{...fr,doc:'',files:[],date:'2026-12-04',edition:'0.1',notes:'As tomadas A a D da referência pública não têm correspondência comprovada com ST1 a ST4.'})
add('part','fr','FR',{...fr,type:'Módulo',fn:'Registro de campo · aplicação a confirmar',notes:'Não associar ST1–ST4 a A–D pela ordem. Pinagem pendente.'})
add('part','mr','MR',{model:'pendente',system:'MR',type:'Módulo',review:'Não cadastrado',notes:'Identificar conectores e pinos no chassi correto.'})
for(let i=1;i<=4;i++){
 const n='ST'+i
 add('part',n,n,{...fr,type:'Conector',fn:'Tomada do FR',notes:'Pinos a confirmar.'})
 add('link','fr'+n,'Tomada '+n,{...fr,from:'fr',to:n,fn:'Vínculo de conector · sem pinagem'})
}
for(const [i,[from,name,color,stripe]] of [['ST1','Partida','Verde',''],['ST4','Neutro','Amarelo','Verde'],['ST4','Neutro','Cinza','Roxo']].entries()){
 const to='fio'+i
 add('part',to,'Fio '+[color,stripe].filter(Boolean).join(' / '),{...fr,type:'Fio',fn:name,color,stripe,notes:'Extremidade e pino a confirmar.'})
 add('link','l'+i,name,{...fr,from,to,color,stripe,fn:name,notes:'Observação de cor. Pino, sentido do sinal e destino ainda desconhecidos.'})
}
add('part','tacovel','Sensor de velocidade do tacógrafo',{model:'pendente',type:'Sensor',system:'Tacógrafo',fn:'Sinal de velocidade',notes:'Anotação de campo sobre tacógrafo de disco Euro 5. Tomada amarela, sensor de 24 V e fio 7 citados na coleta. Aplicação e pinagem a confirmar.',source:'AIC AutoTech · anotações de campo, seção 8'})
const guides=[
 ['Linha CAN','Mapear a rede e os módulos','Identificar segmento, gateway e versão do esquema|Registrar os módulos presentes e os que não respondem|Localizar CAN-H, CAN-L, derivações e terminações no diagrama aplicável|Registrar pontos de medição e condições do fabricante|Anexar relatório e comparar com veículo da mesma configuração'],
 ['OBD','Registrar códigos e quadro congelado','Confirmar compatibilidade do scanner com o veículo e a tensão do sistema|Salvar o relatório original e o quadro congelado|Transcrever código completo, módulo, estado e frequência|Distinguir código genérico, código de fabricante e SPN/FMI|Conferir descrição e testes no manual da variante'],
 ['Sensores','Conferir a ficha do sensor','Identificar referência e aplicação do sensor|Localizar alimentação, massa e sinal no esquema correto|Registrar valores previstos, condição e unidade|Anexar leitura e comparar com a referência da mesma variante'],
 ['Regeneração','Acompanhar regeneração e manutenção','Registrar prefixo, chassi, fase de emissões e hodômetro|Anotar avisos, códigos e condições iniciais|Documentar horários, leituras, interrupções e resultado|Registrar manutenção preventiva e próxima revisão conforme o fabricante'],
 ['Tacógrafo','Tacógrafo de disco · Euro 5','Identificar marca, versão e diagrama do equipamento|Conferir na documentação as anotações de tomada amarela, fio 7 e sensor de velocidade de 24 V|Registrar evidência sem alterar lacres ou calibração'],
 ['OBD','BMW X5 · Leitura por módulo','Confirmar versão E53 e motor M54|Registrar quais módulos o scanner alcançou|Guardar código BMW literal e relatório original|Associar o código genérico apenas se houver correspondência documentada']]
guides.forEach(([system,name,steps],i)=>add('guide','g'+i,name,{system,part:i===4?'tacovel':'',steps:steps.split('|').join('\n'),model:i===5?'x5':i===4?'pendente':'',source:'Roteiro da oficina · conferir com documentação da variante',notes:'Roteiro de registro. Consulte o manual aplicável antes de executar testes.'}))
export const seeds=collect(items)

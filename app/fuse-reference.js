import {legend} from './legend.js'

// ZGS 015 names the protected circuit and, where printed, the line (KL).
// These are reference labels, not new graph edges or verified terminal assignments.
const labels=Object.fromEntries(legend.split('\n').map(line=>line.split('|')).filter(([code])=>code[2]==='F').map(([code,,fn])=>[code,fn]))
const lines={'15':'KL.15 · pós-chave','30':'KL.30 · positivo permanente','58':'KL.58 · iluminação'}
const optional=new Set(['01F03','01F56','01F57','01F58','01F59','01F60','02F06','12F08','13F01','13F02','13F03','15F07','15F29','15F30','15F31','17F12','22F01','22F07'])
const related={
 '01F02':['01K01','10K13'],
 '01F14':['10K06'],
 '01F18':['31K22'],
 '08F38':['13K09'],
 '12F08':['12K04'],
 '15F07':['15K06'],
 '15F29':['15K08','15K09'],
 '15F30':['15K08','15K09'],
 '15F31':['15K19'],
 '20F01':['20K06'],
 '22F01':['13K03','22K03','22K04','22K05'],
 '22F07':['22K06'],
 '24F01':['24K03'],
 '30F01':['30K01'],
 '30F09':['30K05'],
 '30F10':['30K05'],
 '30F11':['30K03'],
 '30F12':['30K02'],
 '33F02':['33K02','33K06','33K07'],
}
const destinations={
 '01F02':'Circuito de distribuição pós-chave',
 '30F06':'Iluminação da linha KL.58',
}
export function fuseReference(fuse){
 if(fuse?.type!=='Fusível'||fuse.model!=='torino'||fuse.id!=='t'+fuse.name||!Object.hasOwn(labels,fuse.name)) return null
 const fn=labels[fuse.name],terminal=fn.match(/\bKL\.\s*(15|30|58)\b/)?.[1]
 return {
  input:terminal?lines[terminal]:null,
  output:destinations[fuse.name]||fn.replace(/,\s*sinal KL\.\s*(?:15|30|58)$/i,''),
  optional:optional.has(fuse.name)||!!fuse.alternative,
  peerIds:(related[fuse.name]||[]).map(code=>'t'+code),
  doc:'zgs',
 }
}

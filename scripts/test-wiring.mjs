import assert from 'node:assert/strict'
import {seeds} from '../app/seed.js'
import {valid} from '../app/domain.js'
import {parseNote,plan} from '../app/wiring.js'
const all=Object.values(seeds)
const note=await parseNote('Fio amarelo com listra verde da tomada ST4 faz sinal de teste')
const update=plan(note,all,'pendente','','Teste')
assert.deepEqual(update.cards.map(x=>x.id),['fio1','l1'])
assert(update.cards.every(valid))
assert.equal(plan(note,all,'torino','','Teste').cards.length,3)
const raw='fio 7 da tomada X1 pino 3 aciona a lâmpada'
const n=await parseNote(raw)
const p=plan(n,all,'torino','v1','Teste')
assert(p.cards.every(valid))
assert.equal(p.cards[2].pin1,'3')
assert.equal(plan(n,p.cards,'torino','v1','Teste').cards.length,0)
assert.equal(plan(n,p.cards,'torino','v2','Teste').cards.length,3)
assert.throws(()=>plan({...n,id:'8'},p.cards,'torino','v1','Teste'))
assert.throws(()=>plan(n,[...p.cards,p.cards[0]],'torino','v1','Teste'))
assert(plan({...n,fn:'outra'},p.cards.map(x=>({...x,review:'Validado'})),'torino','v1','Teste').protected)
for(const s of ['fio 7','fio 7 da tomada X1','fio 7 da tomada X1 faz isso?',raw+' e fio 8 liga a luz'])await assert.rejects(parseNote(s))
globalThis.LanguageModel={availability:async()=>'available',create:async()=>({prompt:async()=>JSON.stringify({wire:'7',socket:'X1',fn:'aciona a lâmpada'}),destroy(){}})}
assert((await parseNote(raw)).used)
console.log('OK')

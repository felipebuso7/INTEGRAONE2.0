import test from 'node:test'
import assert from 'node:assert/strict'
import {summarize} from '../src/governance.js'
test('Concluir tarefa ou aprovar arquivo não avalia questão',()=>{
 const g=summarize({tasks:[{status:'done'}],items:[{id:1}],files:[{item:1,status:'approved'}]})
 assert.equal(g.rows[0].light,'Cinza')
 assert.equal(g.metrics[0].percent,100)
 assert.equal(g.metrics[1].percent,null)
})
test('Reavaliação, vínculo compartilhado e exclusão aprovada não duplicam base',()=>{
 const g=summarize({items:[{id:1},{id:2},{id:3}],files:[{id:1,item:1,status:'approved'}],history:[
 {kind:'assessment',item:1,data:{result:'no'}},{kind:'assessment',item:1,data:{result:'yes'}},
 {kind:'assessment',item:2,data:{result:'yes'}},{kind:'link',item:2,data:{file:1}},
 {kind:'approval',item:3,data:{result:'na'}}]})
 assert.deepEqual(g.rows.map(x=>x.light),['Verde','Verde','Não aplicável'])
 assert.equal(g.metrics[2].denominator,1)
 assert.equal(g.metrics[1].denominator,2)
})
test('Evidência vencida e impedimento crítico prevalecem sobre avaliação positiva',()=>{
 const g=summarize({items:[{id:1,clause:'4'},{id:2,clause:'4'}],documents:[{item:1,status:'approved',expires:'2000-01-01'}],nc:[{item:2,severity:'critical'}],history:[{kind:'assessment',item:1,data:{result:'yes'}}]})
 assert.equal(g.rows[0].light,'Amarelo')
 assert.equal(g.clauses['4'],'Vermelho')
 assert.equal(g.metrics[2].percent,0)
})

test('Conformidade usa todo o escopo e exige evidência vigente',()=>{
 const g=summarize({items:[{id:1},{id:2},{id:3},{id:4}],files:[
  {item:1,status:'approved'},{item:2,status:'approved',expires:'2000-01-01'}
 ],history:[
  {kind:'assessment',item:1,data:{result:'yes'}},{kind:'assessment',item:2,data:{result:'yes'}},
  {kind:'approval',item:4,data:{result:'na'}}
 ]})
 assert.equal(g.metrics[4].denominator,3)
 assert.equal(g.metrics[4].numerator,2)
 assert.equal(g.metrics[5].numerator,1)
 assert.equal(g.metrics[5].percent,33.3)
})

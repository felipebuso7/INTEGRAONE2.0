import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {coverage,seedSql,validateSeed} from '../scripts/iso-seed.mjs';

const model=JSON.parse(await readFile(new URL('../seeds/programas/ppqg-megia/2027/criterios-v1.0.json',import.meta.url),'utf8'));

test('PPQG 2027 preserva critérios, itens, quadro de pontos e estado editorial',()=>{
  assert.deepEqual(validateSeed(model),[]);
  assert.equal(model.kind,'award');
  assert.equal(model.scoring.criteria.length,8);
  const items=model.items.filter(row=>row.clause);
  assert.equal(items.length,25);
  for(const [index,criterion] of model.scoring.criteria.entries()){
    assert.equal(items.filter(row=>row.clause.startsWith((index+1)+'.')).reduce((sum,row)=>sum+row.maximumPoints,0),criterion.maximum);
  }
  assert.equal(coverage(model).length,13);
  assert.ok(model.items.every(row=>row.status==='RASCUNHO'&&row.needsReview&&row.deadlineDays===null));
  assert.equal(model.sourceFiles.filter(file=>file.cycle===2027).length,1);
  const sql=seedSql(model);
  assert.match(sql,/rollback;\s*$/);
  assert.doesNotMatch(sql,/gi_catalog\('publish'/);
});

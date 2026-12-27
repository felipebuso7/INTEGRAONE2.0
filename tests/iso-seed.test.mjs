import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateSeed,coverage,seedSql} from '../scripts/iso-seed.mjs';

const seed=JSON.parse(await readFile(new URL('../seeds/normas/iso-iec-20000-1/2018-amd1-2024.json',import.meta.url),'utf8'));
test('Piloto cobre todas as fases e gera ensaio reversível',()=>{
  assert.deepEqual(validateSeed(seed),[]);
  assert.equal(coverage(seed).length,11);
  assert.equal(coverage(seed).flatMap(row=>row.missing).length,0);
  assert.match(seedSql(seed),/rollback;\s*$/);
  assert.doesNotMatch(seedSql(seed),/gi_catalog\('publish'/);
});
test('Lacuna, obrigação sem fonte, prazo não aprovado e dependência cíclica são rejeitados',()=>{
  const broken=structuredClone(seed);
  Object.assign(broken.items[0],{diagnosis:'',classification:'OBRIGACAO_DA_NORMA',deadlineDays:7,dependencies:[broken.items[0].id]});
  const errors=validateSeed(broken).join(' ');
  for(const pattern of [/diagnosis/,/referência licenciada/,/aguardar aprovação/,/cíclica/])assert.match(errors,pattern);
  assert.equal(coverage(broken)[0].missing.length,1);
  assert.throws(()=>seedSql(broken));
});

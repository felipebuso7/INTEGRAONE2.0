import {readFile,writeFile} from 'node:fs/promises';
import {validateSeed,seedSql,coverage} from './iso-seed.mjs';

const args=process.argv.slice(2);
const [manifest='seeds/normas/manifest.json',output]=args;
const commit=args[2]==='--commit';
if(args.length>3||(args[2]&&!commit))throw new Error('Uso: node scripts/catalog-seed-batch.mjs [manifest.json] [saida.sql] [--commit]');
const files=JSON.parse(await readFile(manifest,'utf8'));
if(!Array.isArray(files)||!files.length||new Set(files).size!==files.length)throw new Error('Manifesto vazio ou com arquivos repetidos.');
const models=[],errors=[],codes=new Set();
for(const file of files){
  try{
    const seed=JSON.parse(await readFile(file,'utf8'));
    const issues=validateSeed(seed);
    if(/^(PNQS|PPQG)\b/i.test(seed.code||'')&&seed.kind!=='award')issues.push('Programas de excelência exigem categoria award.');
    if(issues.length)throw new Error(issues.join(' | '));
    const code=seed.code.trim().toUpperCase();
    if(codes.has(code))throw new Error('Código repetido no manifesto.');
    codes.add(code);
    models.push({file,seed});
  }catch(error){errors.push({arquivo:file,erro:error.message});}
}
if(errors.length){
  console.error(JSON.stringify(errors,null,2));
  process.exitCode=1;
}else{
  console.table(models.map(({seed})=>({codigo:seed.code,categoria:seed.kind==='award'?'Programa de excelência':'Norma ISO',fases:coverage(seed).length,itens:seed.items.length,status:'RASCUNHO · A VALIDAR'})));
  if(output){
    const statements=models.map(({file,seed})=>seedSql(seed,{origin:file}).replace(/^begin;\n/,'').replace(/rollback;\s*$/,''));
    await writeFile(output,'begin;\n'+statements.join('\n')+(commit?'commit;':'rollback;')+'\n',{flag:'wx'});
  }
}

import fs from 'node:fs';
import {loadMigrationInventory} from './db-inventory.mjs';
import {projectRoot} from './load-project-env.mjs';
import {join} from 'node:path';
const {migrations}=await loadMigrationInventory();
const doc=name=>join(projectRoot,'docs',name);
const evidence=fs.readFileSync(doc('reconciliacao-autenticada.md'),'utf8').split(/\r?\n/);
const rows=['# IntegraOne · Matriz de reconciliação','',evidence[2],'',
'Base local sem histórico de execução conectado. A coluna local indica o arquivo disponível, não sua aplicação. O histórico remoto abaixo é public.integralone_migration_history. O histórico oficial supabase_migrations.schema_migrations e o catálogo nativo estão sem confirmação em todas as linhas.',
'','As referências sugerem ordem de revisão. Elas apontam para a primeira definição local de tabelas e funções citadas, sem garantir ordem topológica para SQL dinâmico, sobrecargas, dados e alterações de colunas. O resultado HTTP cobre apenas as consultas discriminadas no relatório autenticado.','',
'|Arquivo local|Histórico remoto da aplicação|HTTP A/B agrupado|Definições anteriores citadas|Operações para revisar|','|---|---|---|---|---|'];
const objects=[],owners=new Map(),find=(sql,re)=>[...new Set([...sql.matchAll(re)].map(m=>m[1]))];
for(const m of migrations){
 const {version:v,filename:f,sql:raw,checksum}=m;
 const row=evidence.find(s=>s.startsWith('|'+f+'|'));
 if(!row?.endsWith('|'+checksum+'|'))throw Error('Atualize a coleta para '+v);
 const sql=raw.replace(/--[^\n]*/g,'').replace(/\s+/g,' ');
 const tables=find(sql,/create table (?:if not exists )?((?:public\.)?\w+)/gi);
 const deps=[...new Set(m.objects.map(o=>owners.get(o)).filter(Boolean))].sort();
 for(const o of [...tables,...m.functions])if(!owners.has(o.replace('public.','')))owners.set(o.replace('public.',''),v);
 const i=evidence.indexOf('### '+v);
 const codes=i<0?[]:[...new Set(evidence.slice(i+1).join('\n').split('### ')[0].split('\n').filter(s=>s.includes(' → ')).map(s=>s.split(' → ')[1]))];
 rows.push('|'+[f,row.split('|')[2],codes.join(', ')||'Sem sonda específica',deps.join(', ')||'—',m.review.join(', ')||'—'].join('|')+'|');
 const detail=['### '+f];
 for(const [label,re] of [
 ['Tabelas criadas',/create table (?:if not exists )?([\w.]+)/gi],
 ['Tabelas alteradas',/alter table (?:if exists )?((?:\w+\.)?(?:%I|\w+))/gi],
 ['Colunas adicionadas',/add column (?:if not exists )?(\w+)/gi],
 ['Índices',/create (?:unique )?index (?:if not exists )?([\w.]+)/gi],
 ['Constraints nomeadas',/\bconstraint (?!if |trigger )(\w+)/gi],
 ['Referências de FK',/references ([\w.]+(?:\s*\([\w, ]+\))?)/gi],
 ['Triggers',/create (?:or replace )?(?:constraint )?trigger (\w+)/gi],
 ['Funções',/create (?:or replace )?function ([\w.]+)/gi],
 ['RLS habilitada',/alter table (?:if exists )?([\w.]+) enable row level security/gi],
 ['Policies',/create policy ("[^"]+"|[\w]+)(?: on )?/gi],
 ['Storage',/(storage\.(?:objects|buckets))/gi]]){
   const list=find(sql,re).map(name=>name.trim().replace('%I','[nome dinâmico]'));if(list.length)detail.push('- '+label+' — '+list.join(', '));
 }
 objects.push(...detail,'');
}
rows.push('','## Objetos esperados pelo SQL local','',
'Extração estática para revisão. Não comprova presença, assinatura, validade ou privilégios no servidor. Nomes gerados em laços e colunas internas de CREATE TABLE exigem conferência no arquivo original.','',...objects);
fs.writeFileSync(doc('sprint3-matriz.md'),rows.join('\n'));
console.log('Linhas reconciliadas',migrations.length);

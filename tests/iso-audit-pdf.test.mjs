import test from 'node:test';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {auditPlanPdf} from '../src/iso-audit-pdf.js';

test('Plano tem assinatura PDF e suporta cronograma em várias páginas',async()=>{
 const audit={title:'Ensaio de plano de auditoria',audit_type:'external',certification_body:'Organismo de ensaio'};
 const plan={objective:'Verificar a implementação dos controles',scope:'Sistema de gestão de serviços',
   criteria:'Referencial e procedimentos aprovados',methodology:'Amostragem documental e entrevistas',
   team:'Equipe de auditoria',leader:'Auditor líder',processes:'Atendimento e qualidade',
   resources:'Sala 2 e acesso aos registros',ppe:'Não aplicável',escort:'Supervisão',auditeeSigner:'Gestor de operações',
   schedule:Array.from({length:30},(_,index)=>({date:'2026-12-28',time:'09:00',activity:'Analisar amostra '+(index+1),auditee:'Gestão de serviços',place:'Sala de reuniões'}))};
 const pdf=await auditPlanPdf(audit,plan);
 assert.match(pdf.subarray(0,20).toString(),/^%PDF-/);
 assert.ok(pdf.length>2000);
 if(process.env.ISO_AUDIT_PDF_TEST_OUTPUT)await writeFile(process.env.ISO_AUDIT_PDF_TEST_OUTPUT,pdf);
});

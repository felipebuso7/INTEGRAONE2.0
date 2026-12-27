import { test } from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { previewCatalogImport } from '../src/catalog-import.js';

const encoded=value=>Buffer.from(value).toString('base64');

test('CSV mantém campos citados e detecta duplicidade na prévia',async()=>{
  const input='Fase;Cláusula;Requisito;Descrição\nPlanejamento;4.1;Revisar escopo;"Limites; processos"\nPlanejamento;4.1;REVISAR ESCOPO;Duplicado';
  const preview=await previewCatalogImport('matriz.csv',encoded(input));
  assert.equal(preview.rows[0].descricao,'Limites; processos');
  assert.equal(preview.errors[0].line,3);
  assert.equal((await previewCatalogImport('matriz.csv',encoded(input))).digest,preview.digest);
});

test('XLSX lê a primeira aba e registra erro no prazo inválido',async()=>{
  const book=new ExcelJS.Workbook();
  const sheet=book.addWorksheet('Requisitos');
  sheet.addRows([['Fase','Cláusula','Requisito','Prazo'],['Planejamento','4.1','Revisar escopo',-2]]);
  const preview=await previewCatalogImport('matriz.xlsx',encoded(await book.xlsx.writeBuffer()));
  assert.equal(preview.rows.length,1);
  assert.match(preview.errors[0].message,/Prazo/);
});

test('CSV exige cabeçalhos e XLSX recusa estrutura inválida',async()=>{
  const preview=await previewCatalogImport('matriz.csv',encoded('fase,requisito\nA,B'));
  assert.match(preview.errors[0].message,/clausula/);
  await assert.rejects(previewCatalogImport('arquivo.xlsx',encoded('não é uma planilha')),/inválido/);
});

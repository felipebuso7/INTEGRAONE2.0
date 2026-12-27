import { createHash } from 'node:crypto';
import ExcelJS from 'exceljs';

const required=['fase','clausula','requisito'];
const optional=['descricao','pergunta','evidencia','documento','responsavel','aprovador','prazo','aceite','fonte'];

export async function previewCatalogImport(name,encoded){
  if(typeof name!=='string'||typeof encoded!=='string'||encoded.length>700000||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)||!(/\.(xlsx|csv)$/i.test(name)))throw new Error('Selecione um XLSX ou CSV de até 500 KB.');
  const bytes=Buffer.from(encoded,'base64');
  if(bytes.length>512000)throw new Error('Arquivo acima de 500 KB.');
  if(/\.xlsx$/i.test(name)){
    // Bound total inflated size before handing the workbook to the parser.
    let eocd=-1;
    for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){
      if(bytes.readUInt32LE(i)===0x06054b50&&i+22+bytes.readUInt16LE(i+20)===bytes.length){eocd=i;break;}
    }
    if(eocd<0)throw new Error('Arquivo XLSX inválido.');
    const entries=bytes.readUInt16LE(eocd+10);
    let offset=bytes.readUInt32LE(eocd+16),total=0;
    if(entries>256)throw new Error('Planilha excede o limite de componentes.');
    for(let i=0;i<entries;i++){
      if(offset+46>eocd||bytes.readUInt32LE(offset)!==0x02014b50)throw new Error('Arquivo XLSX inválido.');
      total+=bytes.readUInt32LE(offset+24);
      if(total>8000000)throw new Error('Planilha descompactada acima do limite.');
      offset+=46+bytes.readUInt16LE(offset+28)+bytes.readUInt16LE(offset+30)+bytes.readUInt16LE(offset+32);
    }
  }
  const book=new ExcelJS.Workbook();
  const xlsx=/\.xlsx$/i.test(name);
  if(xlsx)await book.xlsx.load(bytes);
  else{
    const { Readable }=await import('node:stream');
    const csv=bytes.toString('utf8').replace(/^\uFEFF/,'');
    const head=csv.split(/\r?\n/,1)[0];
    await book.csv.read(Readable.from([csv]),{parserOptions:{delimiter:head.includes(';')?';':','},map:value=>value});
  }
  const sheet=book.worksheets[0];
  if(!sheet||sheet.rowCount>501||sheet.columnCount>30)throw new Error('Use a primeira aba com até 500 linhas de dados e 30 colunas.');
  const key=text=>text.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
  const columns=Object.create(null);
  const errors=[],rows=[],seen=new Set();
  sheet.getRow(1).eachCell((cell,index)=>{
    const header=key(cell.text);
    if(columns[header])errors.push({line:1,message:'Cabeçalho repetido: '+header});
    columns[header]=index;
  });
  for(const field of required)if(!columns[field])errors.push({line:1,message:'Coluna obrigatória ausente: '+field});
  if(!errors.length)sheet.eachRow((row,line)=>{
    if(line===1)return;
    const record=Object.fromEntries([...required,...optional].map(field=>[field,columns[field]?row.getCell(columns[field]).text.trim():'']));
    if(Object.values(record).every(value=>!value))return;
    if(Object.values(columns).some(i=>['formula','sharedFormula'].some(k=>k in Object(row.getCell(i).value))))errors.push({line,message:'Substitua fórmulas por valores.'});
    if(required.some(field=>record[field].length<2))errors.push({line,message:'Preencha fase, cláusula e requisito com pelo menos dois caracteres.'});
    if(Object.values(record).some(value=>value.length>500))errors.push({line,message:'Cada campo deve ter até 500 caracteres.'});
    if(record.prazo&&(!/^\d+$/.test(record.prazo)||Number(record.prazo)>3650))errors.push({line,message:'Prazo deve ser um inteiro entre 0 e 3650.'});
    const identity=required.map(field=>key(record[field])).join('\u001f');
    if(seen.has(identity))errors.push({line,message:'Requisito repetido na mesma fase e cláusula.'});
    seen.add(identity);
    rows.push(record);
  });
  if(!rows.length&&!errors.length)errors.push({line:1,message:'O arquivo não contém requisitos.'});
  return {rows,errors,digest:createHash('sha256').update(JSON.stringify(rows)).digest('hex')};
}

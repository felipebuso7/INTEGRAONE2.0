import PDFDocument from 'pdfkit';

export function auditPlanPdf(audit, plan){
 return new Promise((resolve,reject)=>{
  const doc=new PDFDocument({size:'A4',margin:36,bufferPages:true,info:{Title:'Plano de Auditoria',Author:'IntegraOne'}});
  const chunks=[];
  doc.on('data',chunk=>chunks.push(chunk));
  doc.on('error',reject);
  doc.on('end',()=>resolve(Buffer.concat(chunks)));
  const width=523,left=36,green='#103832',ink='#17332E';
  const text=value=>String(value??'A definir');
  const ensure=height=>{if(doc.y+height>780)doc.addPage();};
  function section(label,value){
   ensure(44);
   doc.font('Helvetica-Bold').fontSize(10).fillColor(green).text(label);
   doc.moveTo(left,doc.y+2).lineTo(left+width,doc.y+2).strokeColor('#128065').stroke();
   doc.moveDown(.4).font('Helvetica').fontSize(9).fillColor(ink).text(text(value),{width,lineGap:2}).moveDown(.7);
  }
  doc.roundedRect(left,36,width,90,5).fill(green);
  doc.font('Helvetica-Bold').fontSize(10).fillColor('#C5E7DB').text('INTEGRAONE',50,50);
  doc.fontSize(20).fillColor('#FFFFFF').text('Plano de Auditoria',50,66);
  doc.font('Helvetica').fontSize(10).text(text(audit.title),50,94,{width:490,height:24,ellipsis:true});
  doc.x=left;doc.y=140;
  const periods=plan.schedule.map(slot=>slot.date).sort();
  section('Identificação', (audit.audit_type==='external'?'Auditoria externa · '+text(audit.certification_body):'Auditoria interna')+
    '\nPeríodo: '+periods[0]+' a '+periods.at(-1));
  for(const [label,key] of [['Objetivo','objective'],['Escopo','scope'],['Critérios e referenciais','criteria'],['Metodologia','methodology'],
    ['Equipe auditora','team'],['Auditor líder','leader'],['Processos auditados','processes']])section(label,plan[key]);
  const widths=[66,50,185,110,112];
  function scheduleRow(values,heading){
   const y=doc.y;
   doc.font(heading?'Helvetica-Bold':'Helvetica').fontSize(heading?8:9);
   const height=Math.max(...values.map((value,index)=>doc.heightOfString(text(value),{width:widths[index]-10})))+10;
   if(!heading&&y+height>780){
    doc.addPage();
    scheduleRow(['Data','Horário','Processo / atividade','Auditado','Local'],true);
    doc.font('Helvetica').fontSize(9);
   }
   const top=doc.y;
   if(heading)doc.rect(left,top,width,height).fill('#E7F1EE');
   let x=left;
   values.forEach((value,index)=>{doc.fillColor(ink).text(text(value),x+5,top+5,{width:widths[index]-10});x+=widths[index];});
   doc.x=left;doc.y=top+height;
   doc.moveTo(left,doc.y).lineTo(left+width,doc.y).strokeColor('#C6D8D2').stroke();
  }
  section('Cronograma','Atividades, participantes e locais.');
  scheduleRow(['Data','Horário','Processo / atividade','Auditado','Local'],true);
  for(const slot of plan.schedule)scheduleRow([slot.date,slot.time,slot.activity,slot.auditee,slot.place],false);
  doc.moveDown();
  section('Logística','Sala e recursos: '+text(plan.resources)+'\nEPI: '+text(plan.ppe)+'\nAcompanhante: '+text(plan.escort));
  ensure(64);
  const y=doc.y+22;
  doc.moveTo(left,y).lineTo(left+245,y).moveTo(left+278,y).lineTo(left+width,y).strokeColor(green).stroke();
  doc.fontSize(8).text('Auditor líder · '+text(plan.leader),left,y+5,{width:245});
  doc.text('Representante do auditado · '+text(plan.auditeeSigner),left+278,y+5,{width:245});
  const pages=doc.bufferedPageRange();
  for(let i=0;i<pages.count;i++){
    doc.switchToPage(i+pages.start);
    const bottom=doc.page.margins.bottom;
    doc.page.margins.bottom=0;
    doc.fontSize(8).fillColor(green).text('IntegraOne · Plano de Auditoria   |   '+(i+1)+' / '+pages.count,left,805,{width,align:'right',lineBreak:false});
    doc.page.margins.bottom=bottom;
  }
  doc.end();
 });
}

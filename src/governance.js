export function governance(data, now = new Date()) {
  const {items,files,documents,nc,tasks,rites,history} = data
  const today=now.toISOString().slice(0,10)
  const cutoff=new Date(now)
  cutoff.setUTCDate(now.getUTCDate()+Number(history.findLast(h=>h.kind==='rules')?.data.warningDays||0))
  const warning=cutoff.toISOString().slice(0,10)
  const active=nc.filter(n=>n.status!=='resolved')
  const evidence=[...documents,...files].map(e=>({...e,valid:e.status==='approved'&&(!e.expires||e.expires>=today)}))
  const evaluated=new Map(),trend=[]
  const applicableIds=new Set(items.map(i=>i.id))
  for(const h of history){
    if(!['assessment','approval'].includes(h.kind)||!applicableIds.has(h.item))continue
    evaluated.set(h.item,h)
    const scope=[...evaluated.values()].filter(x=>['yes','partial','no'].includes(x.data.result))
    trend.push({date:h.at,numerator:scope.filter(x=>x.data.result==='yes').length,denominator:scope.length})
  }
  const rows=items.map(item=>{
    const h=evaluated.get(item.id),result=h?.data.result||'unknown'
    const links=history.filter(x=>x.item===item.id&&x.kind==='link')
    const records=evidence.filter(e=>e.item===item.id||links.some(x=>[x.data.file,x.data.document].includes(e.id)&&(!x.data.expires||x.data.expires>=today)))
    const covered=records.some(e=>e.valid&&(!e.expires||e.expires>warning))
    const issues=active.filter(n=>n.item===item.id)
    const insufficient=history.some(x=>x.item===item.id&&x.kind==='finding'&&x.data.category==='insufficient'&&x.id>(h?.id||0))
    const light=result==='no'||issues.some(n=>['critical','major'].includes(n.severity))?'Vermelho':
      result==='na'?'Não aplicável':['unknown','pending_na'].includes(result)?'Cinza':
      result==='yes'&&covered&&!issues.length&&!insufficient?'Verde':'Amarelo'
    return {...item,result,light,covered,records,process:h?.data.process,unit:h?.data.unit}
  })
  const clauses=Object.create(null)
  const order=['Não aplicável','Verde','Cinza','Amarelo','Vermelho']
  for(const r of rows)if(!(r.clause in clauses)||order.indexOf(r.light)>order.indexOf(clauses[r.clause]))clauses[r.clause]=r.light
  const scope=rows.filter(r=>r.result!=='na'),rated=scope.filter(r=>['yes','partial','no'].includes(r.result))
  const yes=rated.filter(r=>r.light==='Verde')
  const due=rites.filter(r=>r.due&&new Date(r.due)<=now&&!['cancelled','archived'].includes(r.status))
  const ratio=(name,a,b)=>({name,numerator:a.length,denominator:b.length,percent:b.length?Math.round(1000*a.length/b.length)/10:null,records:a,base:b})
  const metrics=[
    ratio('Tarefas obrigatórias concluídas',tasks.filter(t=>t.status==='done'),tasks),
    ratio('Validados entre avaliados',yes,rated),
    ratio('Evidências válidas e aprovadas',evidence.filter(e=>e.valid),evidence),
    ratio('Ritos realizados no prazo',due.filter(r=>r.finished&&new Date(r.finished)<=new Date(r.due)),due),
    ratio('Cobertura de avaliação',rated,scope),ratio('Conformidade validada no escopo',yes,scope),
    ratio('Requisitos com evidência vigente fora da janela de revisão',scope.filter(r=>r.covered),scope)]
  const groups={
    'Sem avaliação':scope.filter(r=>!rated.includes(r)),
    'Não conformes':scope.filter(r=>r.result==='no'),
    'Não conformidades abertas':active,
    'Ações vencidas':active.filter(n=>n.due&&n.due<today),
    'Documentos a revisar':documents.filter(d=>d.status!=='approved'||d.expires&&d.expires<=warning),
    'Ritos vencidos':due.filter(r=>!r.finished),
    'Repetição de achados por questão':nc.filter((n,index)=>n.item&&nc.findIndex(x=>x.item===n.item)<index)
  }
  return {metrics,groups,trend,rows,clauses}
}

export function summarize(data){
  if(!data)return null
  for(const key of ['items','files','documents','tasks','rites','nc','people','history'])data[key]??=[]
  return {...data,...governance(data)}
}

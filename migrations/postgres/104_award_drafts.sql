-- Internal preparation tasks, not a reproduction of official scoring criteria.
do $award$
declare x record; a record; m uuid; v uuid; p uuid; c uuid; previous uuid;
begin
 for x in select * from jsonb_to_recordset($sources$[
 {
  "code": "PNQS 2026",
  "title": "Prêmio Nacional de Qualidade em Saneamento",
  "source": "https://pnqs.com.br/wp-content/uploads/2026/02/Regulamento-PNQS-2026-v1.2.pdf",
  "date": "2026-03-30",
  "notice": "ABES / CNQA · PNQS 2026 · regulamento v1.2",
  "summary": "ABES / CNQA, ciclo 2026. Versão inicial em 10/02 e revisão em 30/03. AMEGSA, SQF e SQR por nível e enquadramento no saneamento. Conferir elegibilidade no SINP e histórico de reconhecimento. Inscrição II/III até 22/05 e B/I até 26/06. Sumário de gestão e lista de verificação até 12/06 ou 19/07 conforme faixa. Cases IGS, PEOS e PGA com inscrição até 14/08 e envio até 20/09. Conferir curso e taxa. Avaliação de processos e resultados pelo MEGSA, visita e banca. Níveis B/I/II/III de 125/250/500/1000 pontos. Confirmar pesos por item e categoria no caderno aplicável antes de pontuar.",
  "focus": "desempenho dos serviços de saneamento e resultados para usuários",
  "docs": "Sumário de gestão, lista de verificação e comprovantes do SINP ou formulário de case",
  "method": "MEGSA e nível de candidatura ou roteiro de cases IGS, PEOS ou PGA"
 },
 {
  "code": "PPQG 2026",
  "title": "Prêmio Paulista de Qualidade da Gestão",
  "source": "https://www.ipeg.org.br/wp-content/uploads/2026/Documentos/PPQG%20MEGIA%202026%20Regulamento%20v1.2.pdf",
  "date": "2026-02-05",
  "notice": "IPEG · PPQG 2026 · regulamento v1.2",
  "summary": "IPEG, ciclo 2026, primeira publicação em 05/02. AMGSP convencional com ficha de elegibilidade até 26/06 e relatório de gestão e taxa até 24/07. Via Jornada, verificar certificação, ficha até 17/09 e relatório sintético até 24/09. MIG exige prática recente e benefício para parte interessada paulista. Submissão do case com comprovante até 04/09 pelo cronograma, confirmar conflito com a data de taxa de 10/09. Examinadores e juízes avaliam práticas e resultados. MEGIA, item de resultados com 30% operacionais, 70% estratégicos B/I ou 60% mais até dez pontos percentuais II/III conforme regras da p.32. Não extrapolar para MIG. https://www.ipeg.org.br/wp-content/uploads/2026/PublicacoesGratuitas/Criterios%20PPQG%20MEGIA%202026%20v1.2.pdf",
  "focus": "benefícios às partes interessadas e evolução dos resultados da gestão",
  "docs": "Relatório de gestão e ficha de elegibilidade ou formulário MIG e comprovante",
  "method": "MEGIA por nível ou critérios do tema MIG"
 }
]$sources$)
 as t(code text,title text,source text,date date,notice text,summary text,focus text,docs text,method text)
 loop
  if exists(select from public.standards where scope='global' and upper(trim(code))=x.code) then raise exception 'Programa já existente'; end if;
  insert into public.standards(scope,code,name,status) values('global',x.code,x.title,'inactive') returning id into m;
  insert into public.gi_editions(model,revision,kind,title,summary,source,notice,notice_date)
   values(m,1,'award',x.title,x.summary,x.source,x.notice,x.date) returning id into v;
  previous:=null;
  for a in select * from (values
   (1,'Diagnóstico','Elegibilidade','Qual a modalidade aplicável à unidade?','Ficha de enquadramento com restrições','Gestor do sistema de gestão'),
   (2,'Preparação','Governança','Quem responde por cada entrega?','Cronograma, titulares e suplentes','Alta liderança do cliente'),
   (3,'Coleta de evidências','Resultados','Quais dados demonstram '||x.focus||'?','Série de indicadores com fonte, período e responsável','Responsável operacional'),
   (4,'Autoavaliação','Pontuação','Qual avaliação é sustentada pela amostra?','Memória de cálculo por item, escala e referência oficial','Analista de qualidade'),
   (5,'Análise de lacunas','Consistência','Onde faltam provas ou resultados comparáveis?','Matriz de lacunas por critério e impacto','Consultor'),
   (6,'Plano de melhoria','Tratamento','Como tratar as lacunas prioritárias?','Plano com prazo, responsável e medida de eficácia','Gestor do sistema de gestão'),
   (7,'Revisão documental','Completude','A documentação corresponde à modalidade? ',x.docs,'Analista de qualidade'),
   (8,'Simulação de avaliação','Rastreabilidade','A equipe consegue demonstrar a prática e seu resultado?','Amostra conferida, entrevistas e comentários do avaliador','Auditor interno'),
   (9,'Preparação da inscrição','Submissão','Que versão foi conferida e protocolada?',x.docs||' e protocolo','Gestor do sistema de gestão'),
   (10,'Avaliação externa','Parecer','Quais conclusões foram comunicadas pela entidade?','Parecer oficial com registro dos comentários','Consultor'),
   (11,'Plano pós-avaliação','Aprendizado','Como verificar a eficácia das ações após o parecer?','Ações vinculadas ao parecer, indicadores e datas de revisão','Alta liderança do cliente')
  ) as b(pos,phase,topic,question,proof,role_name)
  loop
   insert into public.gi_nodes(edition,kind,title,position) values(v,'phase',a.phase,a.pos) returning id into p;
   insert into public.gi_nodes(edition,parent,kind,title,position) values(v,p,'criterion',a.topic,1) returning id into c;
   insert into public.gi_nodes(edition,parent,kind,title,position,summary,interpretation,evidence,response,acceptance,responsible,deadline,source,note,dependency)
   values(v,c,'requirement',trim(a.question),1,'Verificar '||x.focus,x.method,a.proof,'text_evidence','Conferir modalidade, período, autoria e rastreabilidade de '||a.proof,a.role_name,7,x.source,'Preparação interna. Aguardando validação da categoria e da escala oficial.',previous) returning id into previous;
  end loop;
  insert into public.gi_log(model,edition,action,details) values(m,v,'award_104',jsonb_build_object('source',x.source,'phases',11));
 end loop;
end $award$;

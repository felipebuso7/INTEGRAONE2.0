-- Seed administrativo idempotente para ISO/IEC 20000-1.
--
-- A migration não cria dados em nenhum tenant automaticamente. Ela disponibiliza
-- uma função transacional que deve ser chamada pelo administrador autenticado,
-- informando o tenant e a identidade que executará o cadastro. O conteúdo é
-- consultivo, resumido e não reproduz texto protegido da norma.

create or replace function public.seed_iso_20000_1_model(
  p_organization_id uuid,
  p_created_by uuid
) returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_standard public.standards%rowtype;
  v_version_id uuid;
  v_phase_id uuid;
  v_clause_id uuid;
  v_requirement_id uuid;
  v_item_id uuid;
  v_role_id uuid;
  v_responsible_role_id uuid;
  v_validator_role_id uuid;
  v_clause_order integer;
  v_item_ids jsonb := '{}'::jsonb;
  v_phases jsonb := $json$[
    {"code":"KICKOFF","name":"Kickoff","description":"Diagnóstico inicial, alinhamento e definição do escopo.","sort_order":1},
    {"code":"PLANEJAMENTO","name":"Planejamento","description":"Governança, recursos, riscos e controles do SMS.","sort_order":2},
    {"code":"IMPLANTACAO","name":"Implantação","description":"Processos de gestão e operação de serviços.","sort_order":3},
    {"code":"KIT_PRE_AUDITORIA","name":"Pré-auditoria","description":"Consolidação, auditoria interna e prontidão.","sort_order":4},
    {"code":"KIT_AUDITORIA","name":"Kit de auditoria","description":"Conferência do conjunto de evidências.","sort_order":5},
    {"code":"AUDITORIA","name":"Auditoria","description":"Consulta independente, conclusão e histórico.","sort_order":6}
  ]$json$;
  v_rows jsonb := $json$[
    {"code":"20000-CTX-01","phase":"KICKOFF","clause":"CONTEXTO","clause_title":"Contexto do SMS","title":"Contexto organizacional","question":"Quais fatores internos e externos influenciam o SMS?","evidence":"Análise de contexto aprovada","response":"text","role":"sms_owner","validator":"consultant","days":10,"criterion":"Contexto, escopo e premissas registrados","depends":null,"weight":2,"review":"annual"},
    {"code":"20000-CTX-02","phase":"KICKOFF","clause":"ESCOPO","clause_title":"Escopo do SMS","title":"Escopo pretendido","question":"Quais serviços, localidades, interfaces e exclusões fazem parte do escopo?","evidence":"Escopo proposto e limites","response":"text","role":"sms_owner","validator":"consultant","days":10,"criterion":"Escopo testável e coerente com os serviços","depends":"20000-CTX-01","weight":2,"review":"annual"},
    {"code":"20000-CTX-03","phase":"KICKOFF","clause":"SERVICOS","clause_title":"Serviços prestados","title":"Serviços e clientes","question":"Quais serviços são prestados, para quais clientes e em quais níveis de criticidade?","evidence":"Lista de clientes, serviços e criticidade","response":"checklist","role":"service_manager","validator":"consultant","days":10,"criterion":"Serviços, clientes e criticidade identificados","depends":"20000-CTX-02","weight":2,"review":"annual"},
    {"code":"20000-CTX-04","phase":"KICKOFF","clause":"STAKEHOLDERS","clause_title":"Partes interessadas","title":"Partes interessadas","question":"Quem influencia ou é afetado pelo SMS e quais necessidades são relevantes?","evidence":"Matriz de partes interessadas","response":"upload","role":"process_owner","validator":"consultant","days":15,"criterion":"Necessidades, responsabilidades e acompanhamento definidos","depends":"20000-CTX-01","weight":1,"review":"annual"},
    {"code":"20000-CTX-05","phase":"KICKOFF","clause":"USUARIOS","clause_title":"Usuários e unidades","title":"Usuários, unidades e locais","question":"Quais usuários, unidades, locais e equipes participam da prestação dos serviços?","evidence":"Mapa de unidades, usuários e equipes","response":"upload","role":"quality_analyst","validator":"consultant","days":15,"criterion":"Populações, locais e interfaces relevantes identificados","depends":"20000-CTX-03","weight":1,"review":"annual"},
    {"code":"20000-CTX-06","phase":"KICKOFF","clause":"FORNECEDORES","clause_title":"Fornecedores e ferramentas","title":"Fornecedores e ferramentas","question":"Quais fornecedores, plataformas e ferramentas suportam os serviços críticos?","evidence":"Inventário de fornecedores e ferramentas","response":"checklist","role":"supplier_manager","validator":"consultant","days":15,"criterion":"Dependências externas e donos identificados","depends":"20000-CTX-03","weight":1,"review":"annual"},
    {"code":"20000-CTX-07","phase":"KICKOFF","clause":"PROCESSOS","clause_title":"Processos existentes","title":"Processos atuais","question":"Quais processos já existem e quais são executados de forma informal?","evidence":"Mapa inicial de processos","response":"upload","role":"process_owner","validator":"consultant","days":15,"criterion":"Processos atuais, lacunas e prioridades registrados","depends":"20000-CTX-05","weight":1,"review":"annual"},
    {"code":"20000-CTX-08","phase":"KICKOFF","clause":"OPERACAO","clause_title":"Histórico operacional","title":"Incidentes e interrupções","question":"Quais incidentes, interrupções e problemas relevantes ocorreram recentemente?","evidence":"Amostra de registros de incidentes","response":"upload","role":"it_operations","validator":"consultant","days":15,"criterion":"Histórico relevante e causas conhecidas relacionados ao SMS","depends":"20000-CTX-07","weight":1,"review":"quarterly"},
    {"code":"20000-CTX-09","phase":"KICKOFF","clause":"NIVEIS","clause_title":"Níveis de serviço","title":"Níveis acordados","question":"Quais níveis de serviço, metas e formas de medição foram acordados?","evidence":"Contratos, SLAs ou indicadores existentes","response":"upload","role":"service_manager","validator":"consultant","days":15,"criterion":"Metas e fontes de medição identificadas","depends":"20000-CTX-03","weight":2,"review":"quarterly"},
    {"code":"20000-CTX-10","phase":"KICKOFF","clause":"RISCOS","clause_title":"Riscos iniciais","title":"Riscos e oportunidades","question":"Quais riscos podem afetar a entrega e quais oportunidades devem ser tratadas?","evidence":"Registro inicial de riscos e oportunidades","response":"checklist","role":"process_owner","validator":"consultant","days":20,"criterion":"Risco, tratamento, dono e prazo registrados","depends":"20000-CTX-04","weight":2,"review":"quarterly"},
    {"code":"20000-CTX-11","phase":"KICKOFF","clause":"DOCUMENTOS","clause_title":"Situação documental","title":"Documentos existentes","question":"Quais políticas, procedimentos, registros e evidências já existem?","evidence":"Inventário documental","response":"upload","role":"quality_analyst","validator":"consultant","days":20,"criterion":"Documentos existentes, lacunas e controles identificados","depends":"20000-CTX-07","weight":1,"review":"annual"},
    {"code":"20000-CTX-12","phase":"KICKOFF","clause":"AUDITORIAS","clause_title":"Histórico de auditorias","title":"Auditorias anteriores","question":"Quais auditorias, achados e ações anteriores devem ser considerados?","evidence":"Relatórios e planos de ação anteriores","response":"upload","role":"quality_analyst","validator":"consultant","days":20,"criterion":"Achados relevantes e ações abertas identificados","depends":"20000-CTX-11","weight":1,"review":"annual"},
    {"code":"20000-CTX-13","phase":"KICKOFF","clause":"OBJETIVOS","clause_title":"Objetivos da certificação","title":"Objetivos e motivadores","question":"Quais resultados a organização espera alcançar com a certificação?","evidence":"Objetivos aprovados pela direção","response":"text","role":"sms_owner","validator":"consultant","days":20,"criterion":"Objetivos, benefícios esperados e restrições registrados","depends":"20000-CTX-02","weight":2,"review":"annual"},
    {"code":"20000-CTX-14","phase":"KICKOFF","clause":"DIAGNOSTICO","clause_title":"Diagnóstico inicial","title":"Diagnóstico de maturidade","question":"Qual é o nível atual de maturidade dos processos de gestão de serviços?","evidence":"Resultado do diagnóstico","response":"number","role":"consultant","validator":"sms_owner","days":25,"criterion":"Diagnóstico baseado em evidências e aprovado pelo cliente","depends":"20000-CTX-07","weight":2,"review":"annual"},
    {"code":"20000-CTX-15","phase":"KICKOFF","clause":"ABERTURA","clause_title":"Abertura da implantação","title":"Termo de abertura","question":"Quem participa, quais são as decisões iniciais e qual é o próximo passo?","evidence":"Ata ou termo de abertura","response":"upload","role":"consultant","validator":"sms_owner","days":25,"criterion":"Participantes, decisões, riscos e próximos passos registrados","depends":"20000-CTX-13","weight":1,"review":"none"},
    {"code":"20000-GOV-01","phase":"PLANEJAMENTO","clause":"GOVERNANCA","clause_title":"Liderança e governança","title":"Responsabilidades e autoridade","question":"Quem responde pela eficácia do SMS e quais decisões estão formalmente atribuídas?","evidence":"Matriz de responsabilidades e autoridade","response":"upload","role":"sms_owner","validator":"consultant","days":30,"criterion":"Autoridade, responsabilidades e evidência de decisão definidos","depends":"20000-CTX-15","weight":2,"review":"annual"},
    {"code":"20000-GOV-02","phase":"PLANEJAMENTO","clause":"POLITICA","clause_title":"Política do SMS","title":"Política de gestão de serviços","question":"Qual compromisso organizacional orienta a gestão e a melhoria dos serviços?","evidence":"Política do SMS aprovada","response":"upload","role":"sms_owner","validator":"consultant","days":30,"criterion":"Política aprovada, comunicada e controlada","depends":"20000-GOV-01","weight":2,"review":"annual"},
    {"code":"20000-GOV-03","phase":"PLANEJAMENTO","clause":"OBJETIVOS","clause_title":"Objetivos e indicadores","title":"Objetivos mensuráveis","question":"Quais objetivos, metas e indicadores o SMS precisa alcançar?","evidence":"Plano de objetivos e indicadores","response":"number","role":"sms_owner","validator":"consultant","days":35,"criterion":"Meta, responsável, periodicidade e fonte definidos","depends":"20000-GOV-02","weight":2,"review":"quarterly"},
    {"code":"20000-RSK-01","phase":"PLANEJAMENTO","clause":"RISCOS","clause_title":"Riscos e oportunidades","title":"Tratamento de riscos","question":"Como os riscos e oportunidades do SMS serão avaliados, tratados e acompanhados?","evidence":"Registro e plano de tratamento","response":"checklist","role":"process_owner","validator":"consultant","days":35,"criterion":"Avaliação, tratamento, responsável e prazo registrados","depends":"20000-CTX-10","weight":2,"review":"quarterly"},
    {"code":"20000-RES-01","phase":"PLANEJAMENTO","clause":"RECURSOS","clause_title":"Recursos e competências","title":"Recursos necessários","question":"Quais pessoas, tecnologia, orçamento e fornecedores são necessários?","evidence":"Plano de recursos","response":"upload","role":"sms_owner","validator":"consultant","days":40,"criterion":"Recursos suficientes e lacunas com plano de ação","depends":"20000-GOV-03","weight":1,"review":"annual"},
    {"code":"20000-RES-02","phase":"PLANEJAMENTO","clause":"COMPETENCIAS","clause_title":"Competências","title":"Competências das funções críticas","question":"Quais competências são necessárias para cada função crítica?","evidence":"Matriz de competências e registros","response":"checklist","role":"quality_analyst","validator":"consultant","days":40,"criterion":"Competência, lacuna, ação e avaliação registrados","depends":"20000-RES-01","weight":1,"review":"annual"},
    {"code":"20000-COM-01","phase":"PLANEJAMENTO","clause":"COMUNICACAO","clause_title":"Comunicação","title":"Plano de comunicação","question":"O que deve ser comunicado, para quem, por qual canal e com que frequência?","evidence":"Plano de comunicação","response":"upload","role":"process_owner","validator":"consultant","days":40,"criterion":"Mensagens, públicos, canais e responsáveis definidos","depends":"20000-CTX-04","weight":1,"review":"annual"},
    {"code":"20000-DOC-01","phase":"PLANEJAMENTO","clause":"DOCUMENTACAO","clause_title":"Informação documentada","title":"Controle documental","question":"Como documentos e registros são criados, aprovados, versionados e preservados?","evidence":"Procedimento de controle documental","response":"upload","role":"quality_analyst","validator":"consultant","days":45,"criterion":"Versão, aprovação, acesso e retenção demonstráveis","depends":"20000-CTX-11","weight":2,"review":"annual"},
    {"code":"20000-CAT-01","phase":"IMPLANTACAO","clause":"CATALOGO","clause_title":"Catálogo e portfólio","title":"Catálogo de serviços","question":"Quais serviços são oferecidos e como seu ciclo de vida é controlado?","evidence":"Catálogo e portfólio aprovados","response":"upload","role":"service_manager","validator":"consultant","days":50,"criterion":"Serviços, donos, status e dependências registrados","depends":"20000-CTX-03","weight":2,"review":"quarterly"},
    {"code":"20000-SLA-01","phase":"IMPLANTACAO","clause":"NIVEIS","clause_title":"Níveis de serviço","title":"Acordos e metas","question":"Quais níveis, metas, exceções e formas de medição foram acordados?","evidence":"SLAs, indicadores e relatórios","response":"number","role":"service_manager","validator":"consultant","days":55,"criterion":"Metas mensuráveis, fonte, periodicidade e tratamento de desvio","depends":"20000-CAT-01","weight":2,"review":"quarterly"},
    {"code":"20000-REL-01","phase":"IMPLANTACAO","clause":"CLIENTES","clause_title":"Relacionamento com clientes","title":"Relacionamento e satisfação","question":"Como necessidades, reclamações, comunicação e satisfação são tratados?","evidence":"Processo de relacionamento e registros","response":"checklist","role":"service_manager","validator":"consultant","days":55,"criterion":"Canais, responsáveis, prazos e acompanhamento definidos","depends":"20000-SLA-01","weight":1,"review":"quarterly"},
    {"code":"20000-SUP-01","phase":"IMPLANTACAO","clause":"FORNECEDORES","clause_title":"Fornecedores","title":"Gestão de fornecedores","question":"Como fornecedores críticos são selecionados, monitorados e reavaliados?","evidence":"Critérios e avaliações de fornecedores","response":"upload","role":"supplier_manager","validator":"consultant","days":55,"criterion":"Criticidade, critérios, desempenho e ações registrados","depends":"20000-RSK-01","weight":2,"review":"quarterly"},
    {"code":"20000-DES-01","phase":"IMPLANTACAO","clause":"TRANSICAO","clause_title":"Desenho e transição","title":"Desenho e transição de serviços","question":"Como serviços novos ou alterados são desenhados, testados e transferidos à operação?","evidence":"Plano de desenho e transição","response":"upload","role":"service_manager","validator":"consultant","days":60,"criterion":"Aceite, riscos, papéis e decisão de entrada definidos","depends":"20000-CAT-01","weight":2,"review":"annual"},
    {"code":"20000-DEL-01","phase":"IMPLANTACAO","clause":"ENTREGA","clause_title":"Entrega e suporte","title":"Entrega e suporte","question":"Como a operação entrega e suporta os serviços dentro dos níveis acordados?","evidence":"Procedimentos e registros operacionais","response":"upload","role":"it_operations","validator":"consultant","days":60,"criterion":"Cobertura, escalonamento, registros e metas demonstráveis","depends":"20000-SLA-01","weight":2,"review":"quarterly"},
    {"code":"20000-INC-01","phase":"IMPLANTACAO","clause":"INCIDENTES","clause_title":"Incidentes","title":"Gestão de incidentes","question":"Como incidentes são registrados, priorizados, comunicados e encerrados?","evidence":"Processo e amostra de incidentes","response":"checklist","role":"it_operations","validator":"consultant","days":65,"criterion":"Classificação, prazos, escalonamento e encerramento comprovados","depends":"20000-DEL-01","weight":2,"review":"quarterly"},
    {"code":"20000-REQ-01","phase":"IMPLANTACAO","clause":"REQUISICOES","clause_title":"Requisições","title":"Requisições de serviço","question":"Como requisições são solicitadas, aprovadas, executadas e encerradas?","evidence":"Catálogo de requisições e registros","response":"checklist","role":"it_operations","validator":"consultant","days":65,"criterion":"Fluxo, autorização, atendimento e conclusão evidenciados","depends":"20000-CAT-01","weight":1,"review":"quarterly"},
    {"code":"20000-PRB-01","phase":"IMPLANTACAO","clause":"PROBLEMAS","clause_title":"Problemas","title":"Gestão de problemas","question":"Como causas recorrentes são investigadas e tratadas para evitar repetição?","evidence":"Registros de problemas e causas","response":"upload","role":"it_operations","validator":"consultant","days":70,"criterion":"Causa, ação, risco residual e eficácia verificados","depends":"20000-INC-01","weight":2,"review":"quarterly"},
    {"code":"20000-AVL-01","phase":"IMPLANTACAO","clause":"DISPONIBILIDADE","clause_title":"Disponibilidade","title":"Gestão de disponibilidade","question":"Como disponibilidade é definida, monitorada e revisada?","evidence":"Plano e relatório de disponibilidade","response":"number","role":"it_operations","validator":"consultant","days":70,"criterion":"Meta, medição, exceções e ações de desvio definidos","depends":"20000-SLA-01","weight":1,"review":"quarterly"},
    {"code":"20000-CAP-01","phase":"IMPLANTACAO","clause":"CAPACIDADE","clause_title":"Capacidade","title":"Gestão de capacidade","question":"Como demanda e capacidade são previstas e ajustadas?","evidence":"Análise de capacidade e tendência","response":"number","role":"it_operations","validator":"consultant","days":70,"criterion":"Limiares, previsão, risco e decisão de capacidade","depends":"20000-AVL-01","weight":1,"review":"quarterly"},
    {"code":"20000-CON-01","phase":"IMPLANTACAO","clause":"CONTINUIDADE","clause_title":"Continuidade","title":"Continuidade dos serviços","question":"Como a continuidade é preparada, testada e recuperada?","evidence":"Plano, testes e resultados","response":"checklist","role":"it_operations","validator":"consultant","days":75,"criterion":"Cenários, responsabilidades, tempos e resultados de teste","depends":"20000-RSK-01","weight":2,"review":"annual"},
    {"code":"20000-SEC-01","phase":"IMPLANTACAO","clause":"SEGURANCA","clause_title":"Segurança da informação","title":"Segurança aplicada aos serviços","question":"Como riscos e controles de segurança são incorporados à gestão dos serviços?","evidence":"Avaliação de riscos e controles","response":"checklist","role":"security_owner","validator":"consultant","days":75,"criterion":"Controles, responsáveis, evidências e exceções aprovados","depends":"20000-RSK-01","weight":2,"review":"quarterly"},
    {"code":"20000-CFG-01","phase":"IMPLANTACAO","clause":"CONFIGURACAO","clause_title":"Configuração","title":"Itens de configuração","question":"Quais itens de configuração são críticos e como suas relações são mantidas?","evidence":"Inventário e modelo de configuração","response":"upload","role":"it_operations","validator":"consultant","days":80,"criterion":"Itens críticos, dono, versão e relações mantidos","depends":"20000-DOC-01","weight":1,"review":"quarterly"},
    {"code":"20000-CHG-01","phase":"IMPLANTACAO","clause":"MUDANCAS","clause_title":"Mudanças","title":"Gestão de mudanças","question":"Como mudanças são avaliadas, autorizadas, implementadas e revisadas?","evidence":"Processo e registros de mudanças","response":"checklist","role":"it_operations","validator":"consultant","days":80,"criterion":"Risco, aprovação, plano, resultado e revisão registrados","depends":"20000-CFG-01","weight":2,"review":"quarterly"},
    {"code":"20000-REL-02","phase":"IMPLANTACAO","clause":"RELEASES","clause_title":"Releases","title":"Gestão de releases","question":"Como releases são planejados, testados, comunicados e revertidos?","evidence":"Plano de release e evidências","response":"checklist","role":"it_operations","validator":"consultant","days":85,"criterion":"Aceite, janela, comunicação, rollback e resultado comprovados","depends":"20000-CHG-01","weight":1,"review":"quarterly"},
    {"code":"20000-MON-01","phase":"IMPLANTACAO","clause":"DESEMPENHO","clause_title":"Desempenho e monitoramento","title":"Monitoramento do SMS","question":"Quais indicadores mostram a saúde e o desempenho dos serviços?","evidence":"Painel, relatórios e rotina de análise","response":"number","role":"service_manager","validator":"consultant","days":85,"criterion":"Indicadores, limites, frequência, donos e ações definidos","depends":"20000-SLA-01","weight":2,"review":"quarterly"},
    {"code":"20000-AUD-01","phase":"KIT_PRE_AUDITORIA","clause":"AUDITORIA_INTERNA","clause_title":"Auditoria interna","title":"Programa de auditoria interna","question":"Como o SMS é auditado de forma planejada e independente?","evidence":"Programa, plano, evidências e relatório","response":"upload","role":"quality_analyst","validator":"consultant","days":90,"criterion":"Escopo, critérios, independência, achados e conclusão registrados","depends":"20000-DOC-01","weight":2,"review":"annual"},
    {"code":"20000-REV-01","phase":"KIT_PRE_AUDITORIA","clause":"ANALISE_CRITICA","clause_title":"Análise crítica","title":"Análise crítica pela direção","question":"Como a direção avalia adequação, eficácia, riscos, resultados e decisões?","evidence":"Ata e entradas/saídas da análise crítica","response":"upload","role":"sms_owner","validator":"consultant","days":90,"criterion":"Entradas, decisões, responsáveis e prazos documentados","depends":"20000-MON-01","weight":2,"review":"annual"},
    {"code":"20000-NC-01","phase":"KIT_PRE_AUDITORIA","clause":"NAO_CONFORMIDADES","clause_title":"Não conformidades","title":"Correção e ação corretiva","question":"Como desvios são registrados, corrigidos e verificados?","evidence":"Registro de não conformidade e ação","response":"checklist","role":"quality_analyst","validator":"consultant","days":95,"criterion":"Causa, correção, ação, prazo, dono e eficácia","depends":"20000-AUD-01","weight":2,"review":"quarterly"},
    {"code":"20000-IMP-01","phase":"KIT_PRE_AUDITORIA","clause":"MELHORIA","clause_title":"Melhoria contínua","title":"Oportunidades de melhoria","question":"Como resultados e oportunidades geram melhorias priorizadas?","evidence":"Backlog de melhorias e resultados","response":"checklist","role":"service_manager","validator":"consultant","days":95,"criterion":"Origem, benefício, prioridade, dono e verificação","depends":"20000-NC-01","weight":1,"review":"quarterly"},
    {"code":"20000-KIT-01","phase":"KIT_AUDITORIA","clause":"PRONTIDAO","clause_title":"Prontidão para auditoria","title":"Kit Pré-Auditoria","question":"Todos os requisitos obrigatórios estão aprovados e as pendências tratadas?","evidence":"Kit consolidado e lista de pendências","response":"event","role":"consultant","validator":"auditor","days":100,"criterion":"Nenhum item obrigatório pendente e evidências aprovadas","depends":"20000-AUD-01","weight":2,"review":"none"},
    {"code":"20000-AUD-02","phase":"AUDITORIA","clause":"CONCLUSAO","clause_title":"Auditoria e conclusão","title":"Conclusão da auditoria","question":"O auditor consegue consultar escopo, evidências, decisões e trilha sem alterar registros?","evidence":"Relatório ou ata de auditoria","response":"confirmation","role":"auditor","validator":"sms_owner","days":110,"criterion":"Consulta autorizada, conclusão registrada e histórico íntegro","depends":"20000-KIT-01","weight":2,"review":"none"}
  ]$json$;
  r record;
begin
  if p_organization_id is null or p_created_by is null then
    raise exception using errcode = '22023', message = 'Tenant e administrador são obrigatórios.';
  end if;
  if auth.uid() is distinct from p_created_by or public.active_org_id() is distinct from p_organization_id then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_organization_id::text, 20000));
  if not exists (
    select 1 from public.organization_members m
    where m.organization_id = p_organization_id
      and m.user_id = p_created_by
      and m.status = 'active'
      and coalesce(m.profile_key, m.role_key) = 'admin'
  ) then
    raise exception using errcode = '42501', message = 'A identidade informada não é administradora do tenant.';
  end if;
  select * into v_standard from public.standards
   where organization_id = p_organization_id and scope = 'tenant' and lower(code) = lower('ISO-IEC-20000-1')
   limit 1;
  if v_standard.id is not null then
    return v_standard.id;
  end if;
  insert into public.standards (organization_id, scope, code, name, description, version, status, created_by, updated_by)
  values (p_organization_id, 'tenant', 'ISO-IEC-20000-1', 'ISO/IEC 20000-1', 'Modelo consultivo de gestão de serviços de TI; referências normativas devem ser conferidas na fonte licenciada.', 1, 'active', p_created_by, p_created_by)
  returning * into v_standard;
  insert into public.standard_versions (standard_id, standard_scope, organization_id, version, status, valid_from, snapshot, created_by)
  values (v_standard.id, 'tenant', p_organization_id, 1, 'draft', current_date, jsonb_build_object('seed','096','source_note','Conteúdo resumido e interno; conferir a cópia licenciada antes da publicação.'), p_created_by)
  returning id into v_version_id;
  insert into public.standard_roles (organization_id, code, name, description, created_by, updated_by)
  values
    (p_organization_id,'customer_manager','Gestor do cliente','Gestor do cliente',p_created_by,p_created_by),
    (p_organization_id,'customer_operator','Operacional do cliente','Operacional do cliente',p_created_by,p_created_by),
    (p_organization_id,'project_manager','Gestor do projeto','Gestor do projeto',p_created_by,p_created_by),
    (p_organization_id,'internal_auditor','Auditor interno','Auditor interno',p_created_by,p_created_by),
    (p_organization_id,'lead_auditor','Auditor líder','Auditor líder',p_created_by,p_created_by),
    (p_organization_id,'integral_admin','Administrador da G Integral','Administrador da G Integral',p_created_by,p_created_by),
    (p_organization_id,'sms_owner','Responsável pelo SMS','Gestão e decisão do sistema de gestão de serviços.',p_created_by,p_created_by),
    (p_organization_id,'service_manager','Dono do Serviço','Gestão de catálogo, níveis e desempenho.',p_created_by,p_created_by),
    (p_organization_id,'process_owner','Dono do Processo','Execução e manutenção do processo atribuído.',p_created_by,p_created_by),
    (p_organization_id,'quality_analyst','Analista da Qualidade','Organização documental e registros.',p_created_by,p_created_by),
    (p_organization_id,'it_operations','Operacional de TI','Entrega, suporte e operação dos serviços.',p_created_by,p_created_by),
    (p_organization_id,'security_owner','Gestor de Segurança','Riscos e controles de segurança.',p_created_by,p_created_by),
    (p_organization_id,'supplier_manager','Gestor de Fornecedores','Seleção e desempenho de fornecedores.',p_created_by,p_created_by),
    (p_organization_id,'consultant','Consultor','Interpretação, atribuição e validação.',p_created_by,p_created_by),
    (p_organization_id,'auditor','Auditor','Consulta independente e conclusão.',p_created_by,p_created_by)
  on conflict (organization_id, code) do nothing;
  update public.standard_phases set sort_order=6 where standard_id=v_standard.id and code='AUDITORIA';
  update public.standard_phases set sort_order=5,name='Kit de auditoria' where standard_id=v_standard.id and code='KIT_AUDITORIA';
  for r in select * from jsonb_to_recordset(v_phases) as x(code text, name text, description text, sort_order integer) loop
    select id into v_phase_id from public.standard_phases where standard_id=v_standard.id and organization_id=p_organization_id and code=r.code and status <> 'archived' limit 1;
    if v_phase_id is null then
      insert into public.standard_phases (standard_id, standard_scope, organization_id, code, name, description, sort_order, status, created_by, updated_by)
      values (v_standard.id,'tenant',p_organization_id,r.code,r.name,r.description,r.sort_order,'active',p_created_by,p_created_by) returning id into v_phase_id;
    end if;
  end loop;
  for r in select * from jsonb_to_recordset(v_rows) as x(code text, phase text, clause text, clause_title text, title text, question text, evidence text, response text, role text, validator text, days integer, criterion text, depends text, weight numeric, review text) loop
    select id into v_phase_id from public.standard_phases where standard_id=v_standard.id and organization_id=p_organization_id and code=r.phase and status <> 'archived' limit 1;
    select id into v_clause_id from public.standard_clauses where standard_id=v_standard.id and organization_id=p_organization_id and phase_id=v_phase_id and code=r.clause and status <> 'archived' limit 1;
    if v_clause_id is null then
      select coalesce(max(sort_order),0)+1 into v_clause_order from public.standard_clauses where phase_id=v_phase_id and status <> 'archived';
      insert into public.standard_clauses (standard_id, standard_scope, organization_id, phase_id, code, title, description, sort_order, status, default_deadline_days, created_by, updated_by)
      values (v_standard.id,'tenant',p_organization_id,v_phase_id,r.clause,r.clause_title,'Agrupamento consultivo interno; conferir a referência licenciada.',v_clause_order,'active',r.days,p_created_by,p_created_by) returning id into v_clause_id;
    end if;
    select id into v_responsible_role_id from public.standard_roles where organization_id=p_organization_id and code=r.role and status='active' limit 1;
    select id into v_validator_role_id from public.standard_roles where organization_id=p_organization_id and code=r.validator and status='active' limit 1;
    insert into public.standard_requirements (standard_id, standard_scope, organization_id, clause_id, code, title, description, sort_order, status, default_deadline_days, created_by, updated_by, interpretation_internal, acceptance_criteria, default_weight)
    values (v_standard.id,'tenant',p_organization_id,v_clause_id,r.code,r.title,r.question,(select coalesce(max(sort_order),0)+1 from public.standard_requirements where clause_id=v_clause_id),'active',r.days,p_created_by,p_created_by,r.question,r.criterion,r.weight) returning id into v_requirement_id;
    if v_responsible_role_id is null or v_validator_role_id is null then raise exception 'Perfil do modelo indisponível: %',r.code; end if;
    insert into public.standard_items (default_responsible_role_id,validator_role_id,standard_id, standard_scope, organization_id, requirement_id, code, title, description, sort_order, status, default_deadline_days, created_by, updated_by, response_type, response_kind, is_required, instructions, interpretation_internal, acceptance_criteria, evidence_example, evidence_required, expected_document, review_periodicity, validation_required, default_weight, allows_external_link, approval_required)
    values (v_responsible_role_id,v_validator_role_id,v_standard.id,'tenant',p_organization_id,v_requirement_id,r.code,r.question,r.evidence,1,'active',r.days,p_created_by,p_created_by,case when r.response='text' then 'text_long' when r.response='confirmation' then 'approval' when r.response in ('external_link','task','event') then 'text_long' when r.response='selection' then 'select' else r.response end,case when r.response='text' then 'text' else r.response end,true,r.question,r.question,r.criterion,r.evidence,true,r.evidence,r.review,true,r.weight,r.response='external_link',true) returning id into v_item_id;
    v_item_ids := v_item_ids || jsonb_build_object(r.code, v_item_id);
    if v_responsible_role_id is not null then insert into public.standard_item_role_rules (organization_id, standard_scope, item_id, role_id, rule_type, created_by) values (p_organization_id,'tenant',v_item_id,v_responsible_role_id,'responsible',p_created_by) on conflict do nothing; end if;
    if v_validator_role_id is not null then insert into public.standard_item_role_rules (organization_id, standard_scope, item_id, role_id, rule_type, created_by) values (p_organization_id,'tenant',v_item_id,v_validator_role_id,'approver',p_created_by) on conflict do nothing; end if;
    insert into public.standard_acceptance_criteria (standard_id, standard_scope, organization_id, requirement_id, item_id, code, statement, sort_order, is_required, weight, status, created_by, updated_by)
    values (v_standard.id,'tenant',p_organization_id,v_requirement_id,v_item_id,r.code,r.criterion,1,true,r.weight,'active',p_created_by,p_created_by);
  end loop;
  for r in select * from jsonb_to_recordset(v_rows) as x(code text, phase text, clause text, clause_title text, title text, question text, evidence text, response text, role text, validator text, days integer, criterion text, depends text, weight numeric, review text) loop
    if r.depends is not null then
      v_item_id := (v_item_ids ->> r.code)::uuid;
      v_role_id := (v_item_ids ->> r.depends)::uuid;
      if v_item_id is null or v_role_id is null then raise exception 'Dependência não localizada: %',r.depends; else
        update public.standard_items set depends_on_item_id=v_role_id where id=v_item_id and standard_id=v_standard.id;
        insert into public.standard_item_dependencies (organization_id, standard_scope, item_id, depends_on_item_id, created_by)
        values (p_organization_id,'tenant',v_item_id,v_role_id,p_created_by) on conflict do nothing;
      end if;
    end if;
  end loop;
  insert into public.standard_change_history(standard_id,organization_id,entity_type,entity_id,action,version,changed_by,snapshot)
  values(v_standard.id,p_organization_id,'standard_version',v_version_id,'created',1,p_created_by,jsonb_build_object('phases',v_phases,'requirements',v_rows));
  return v_standard.id;
end;
$$;

revoke all on function public.seed_iso_20000_1_model(uuid, uuid) from public;
grant execute on function public.seed_iso_20000_1_model(uuid, uuid) to authenticated;

comment on function public.seed_iso_20000_1_model(uuid, uuid) is
  'Cria, de forma transacional e idempotente, o modelo consultivo ISO/IEC 20000-1 para um tenant administrador.';

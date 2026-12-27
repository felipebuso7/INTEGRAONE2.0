# Domínio ISO e fronteiras de acesso

| Conceito | Estrutura |
|---|---|
| Norma e edição publicada | standards com escopo global e gi_editions. A edição é identificada independentemente da implantação. |
| Cláusula e requisito | gi_nodes, com chave composta por edição e nó e vínculos limitados à própria edição. |
| Pergunta, evidência e documento modelo | gi_requirement_assets, com tipo explícito e vínculo ao requisito. |
| Modelo de jornada e papéis | gi_journey_models, gi_journey_phases, gi_journey_activities e gi_model_roles. gi_activity_requirements liga a atividade ao conteúdo normativo. |
| Implantação e rastreabilidade da origem | implementations, gi_adoptions e implementation_model_snapshots. O provisionamento é responsável pelo snapshot. |
| Execução | implementation_tasks, implementation_item_responses, implementation_evidence, implementation_documents, implementation_document_versions, implementation_approvals e implementation_events. |
| Auditoria, plano, checklist, constatação e eficácia | iso_audits e iso_audit_entries, com registros por tipo e revisão, sempre sob a implantação e o tenant. |
| NC, PAC e trilha existente | implementation_nonconformities, implementation_action_plans, sgq_records, implementation_history e gi_log. |

A migration 115 depende da 114. Ela preserva o catálogo e os snapshots existentes e bloqueia mudanças no conteúdo publicado inclusive pelo SQL. A retirada de circulação altera apenas o estado da edição. Novas tabelas de autoria e auditoria têm acesso de leitura restrito. Ainda precisam de operações auditadas para editar, copiar e materializar a nova jornada no snapshot, além do vínculo de eficácia ao PAC. Os fluxos existentes continuam usando o catálogo e o histórico atuais.

O Storage usa o bucket privado integralone-documents. A política restritiva de inserção exige prefixo da organização ativa ou, no Portal, o namespace do próprio usuário ou um item da implantação do cliente autenticado. As políticas permissivas existentes continuam necessárias para autorizar a ação.

## Aceite em homologação

Configure E2E_BASE_URL, SUPABASE_URL e SUPABASE_ANON_KEY e as variáveis E2E_USER_A_* e E2E_USER_B_* com EMAIL, PASSWORD, ORG_ID, ISO_ID e DOCUMENT_ID. Use em cada tenant uma implantação de ensaio e um documento privado sem dados reais, com uma versão presente no Storage. Execute npm run test:e2e -- iso-tenant-storage. Para cada lado, o teste exige sucesso no acesso próprio e recusa cruzada de implantação, documento, download e assinatura no Storage. A rota pública também deve recusar o objeto. Não há carga de conteúdo neste ensaio.

# Auditoria completa do módulo de Normas

Data da auditoria: 13/12/2026
Escopo: normas modelo, implantação ISO e integrações comerciais, operacionais, documentais, Agenda, Portal, progresso e segurança.

## Limite da evidência

Esta auditoria foi feita por inspeção somente leitura do código, rotas, migrations e testes locais. Os testes estruturais específicos do núcleo ISO passaram: **40/40**.

Isso comprova a existência e a coerência local das implementações verificadas, mas não comprova o estado do Supabase remoto. A resolução DNS do projeto remoto `ovqjsrtjfonacmegjpzp.supabase.co` falhou em tentativas anteriores; portanto migrations, RLS, Storage e isolamento ainda não podem ser declarados homologados em cloud.

## Mapa de aderência ao objetivo

| Objetivo | Classificação atual | Evidência local | Gap ou risco |
|---|---|---|---|
| 1. Administrador cadastra norma | **Funcionando localmente** | `src/standards.js`, `src/standards-ui.js`, permissões `standards.manage` | Validar no Supabase remoto e confirmar o perfil real do administrador. |
| 2. Administrador cria estrutura padrão | **Funcionando localmente** | `ensureDefaultPhases`; fases Kickoff, Planejamento, Implantação, Kit Auditoria e Auditoria | A criação é protegida contra concorrência no código, mas o trigger/migration remoto ainda não foi confirmado. |
| 3. Requisitos por fase | **Funcionando localmente** | hierarquia `standard_phases → clauses → requirements → items` | Há duas camadas de modelo legadas/normalizadas; precisa consolidar a fonte oficial após homologação. |
| 4. Evidências e critérios | **Parcialmente funcionando** | `response_type`, `is_required`, `instructions`, `evidence_required`, `expected_document`, extensões e quantidade de arquivos | Evidência e obrigatoriedade existem; não foi encontrada uma entidade/fluxo completo de critérios de aceitação versionados por requisito. |
| 5. Cliente contrata norma | **Funcionando localmente** | `service_standard_links`, `contract_items`, validação do serviço ISO | Depende das constraints e policies remotas. |
| 6. Implantação automática | **Funcionando localmente** | RPC `create_implementation_from_standard_with_contract`, migration 068/069 e vínculo contratual atômico | Não há confirmação de que a RPC, trigger e migrations estejam aplicadas no remoto. |
| 7. Cliente vê somente normas contratadas | **Parcialmente funcionando** | Portal filtra por `customer_id` e implantações autorizadas | O Portal está restrito à execução do cliente, mas o acesso genérico a `/api/standards` é administrativo/membro; deve ser testado para garantir que cliente não veja modelos não contratados. |
| 8. Consultor atribui responsáveis e prazos | **Funcionando localmente** | `implementation_assignments`, papéis, escopos, prazos e rotas operacionais | Escopo por cliente/projeto depende de RLS remoto e de fixtures bilaterais. |
| 9. Cliente envia respostas, arquivos ou links | **Parcialmente funcionando** | respostas persistidas, `implementation_evidence`, upload para Storage privado e Portal | Resposta textual e arquivo estão cobertos; não foi comprovado um fluxo dedicado e validado para links externos com política, histórico e aprovação equivalentes. |
| 10. Consultor/auditor valida ou solicita correção | **Parcialmente funcionando** | aprovação/rejeição de evidências, justificativa, perguntas, não conformidades e planos de ação | Fluxos existem, mas a segregação consultor/auditor e a proibição de autoaprovação precisam de teste real por perfil. |
| 11. Progresso no backend | **Funcionando localmente** | RPC `recalculate_implementation_progress`, triggers de progresso e `phase_progress` | O endpoint também recompõe dados; é necessário confirmar que a RPC/triggers remotos são a fonte efetiva e não há divergência. |
| 12. Kit de pré-auditoria | **Parcialmente funcionando** | fase padrão `Kit Auditoria`, documentos, evidências, perguntas, não conformidades e planos de ação | Não foi localizado um gerador/consolidador explícito de kit pré-auditoria com checklist/exportação/estado de prontidão. A fase existe, mas isso não equivale ao kit gerado. |
| 13. Consolidação para auditoria | **Parcialmente funcionando** | painel operacional, histórico, aprovações, atas versionadas, auditoria e Portal | Há dados distribuídos e painéis, mas não foi comprovado um pacote consolidado de auditoria nem um relatório final persistido/exportável. |

## Estado por domínio

| Domínio | Estado | Observação |
|---|---|---|
| Normas/templates | **Parcialmente funcionando** | Cadastro, hierarquia, fases, histórico e duplicação existem. Há sobreposição entre o modelo legado (`standard_clauses`, `standard_requirements`) e a fundação normalizada (`standard_versions`, papéis e regras). |
| Implantação ISO | **Funcionando localmente** | Cópia versionada, fases, itens, tarefas, respostas, evidências, histórico e progresso estão implementados. |
| Projetos e tarefas | **Funcionando localmente** | Projeto, tarefas, dependências, progresso e escopo têm rotas, constraints e testes. |
| Documentos/GED | **Funcionando localmente** | Upload, download assinado, versões, revisão, aprovação, histórico e Storage privado estão previstos no código e migrations. |
| Agenda e ritos | **Parcialmente funcionando** | Eventos, ritos, participantes, atas, recorrência, anexos e lembretes existem no código local; migrations 086–089 ainda não foram confirmadas remotamente. |
| Portal | **Parcialmente funcionando** | Portal externo filtra cliente/projeto e permite tarefas, evidências, comentários e documentos autorizados; falta homologação com identidade cliente real. |
| Contratos e serviços | **Funcionando localmente** | Serviço ISO exige norma relacionada e contrato pode iniciar implantação de forma atômica. |
| Permissões e RLS | **Inseguro até prova remota** | O código deriva organização e as migrations declaram RLS/policies por escopo; o banco remoto não foi validado e alguns escopos dependem de funções como `active_org_id`, `has_profile_permission` e `has_org_role`. |
| Storage | **Parcialmente funcionando** | Bucket `integralone-documents` privado e URLs assinadas estão previstos; políticas e existência do bucket remoto não foram confirmadas. |
| Progresso | **Funcionando localmente** | Calculado a partir de itens/tarefas/documentos/respostas persistidos, ignorando arquivados. |

## Problemas estruturais encontrados

1. **Schema remoto não confirmado:** as migrations ISO relevantes não podem ser consideradas aplicadas apenas por existirem no repositório.
2. **Versionamento incompleto do modelo:** `standard_versions` existe na fundação normalizada, mas o fluxo ainda atualiza também `standards.version`; falta tornar a versão selecionada a fonte única e imutável do vínculo comercial.
3. **Dois modelos de hierarquia convivem:** o legado usa cláusulas/requisitos/itens; a fundação normalizada adiciona versões, dependências, papéis e regras. A convivência exige uma decisão de fonte oficial para evitar edição duplicada.
4. **Critério de aceitação não é entidade de primeira classe:** evidência, instrução e obrigatoriedade existem, mas critérios verificáveis/versionados não estão claramente modelados como registro próprio.
5. **Kit pré-auditoria não está demonstrado como produto gerado:** a fase e os registros de evidência existem, mas não há evidência local de um gerador de kit ou pacote consolidado.
6. **Consolidação de auditoria é distribuída:** histórico, atas, aprovações, documentos e não conformidades existem, mas não há prova de um snapshot/relatório final único.
7. **Segregação de perfis precisa de teste real:** regras de consultor, auditor, cliente e aprovador estão parcialmente no código/policies, porém não foram confirmadas com dois tenants e identidades distintas no banco remoto.
8. **Agenda e documentos possuem dependência temporal:** revisão futura e eventos dependem de migrations recentes e de Storage privado aplicado no projeto correto.
9. **Testes locais são predominantemente estruturais:** os 40 testes do núcleo verificam contratos de código/migration; não substituem E2E com banco, Auth, RLS e Storage reais.
10. **Ambiente externo indisponível para homologação:** DNS/acesso ao Supabase remoto impede concluir a prova de persistência, isolamento e execução automática.

## Ordem correta de execução

1. Confirmar projeto Supabase, URL, Auth e resolução DNS; bloquear qualquer publicação se o projeto não for o correto.
2. Obter o status remoto das migrations e aplicar somente as pendentes, sem editar histórico e sem `DROP`.
3. Confirmar tabelas, colunas, FKs, índices, funções, triggers, RLS, policies e bucket privado.
4. Criar fixtures de homologação com dois tenants e identidades independentes, sem reutilizar usuários de produção.
5. Testar leitura e escrita bilateral de normas, versões, fases, requisitos, papéis e regras.
6. Testar serviço ISO → contrato → item contratado → RPC de implantação automática e verificar snapshot imutável.
7. Testar escopo do cliente, consultor, gestor, auditor e administrador por URL, ID alterado, endpoint e Storage.
8. Executar a jornada de execução: resposta, upload, link, rejeição com justificativa, correção, reenvio, aprovação e conclusão.
9. Comparar progresso por item, fase e implantação após cada alteração, refresh e novo login.
10. Homologar Agenda, recorrência, revisão documental, atas e lembretes vinculados à implantação.
11. Definir e implementar, em etapa própria, o critério de aceitação e o kit pré-auditoria se forem requisitos obrigatórios do MVP.
12. Consolidar o pacote de auditoria e validar Portal/Dashboard com dados reais autorizados.
13. Reexecutar lint, typecheck, build, testes unitários, integração, E2E e smoke test publicado.
14. Só então avaliar Preview/Production; o estado atual não autoriza declarar o módulo validado em produção.

## Conclusão

O núcleo ISO não é apenas visual: há backend, migrations, RLS declarativa, Storage, RPCs, Portal e testes locais. A classificação correta é **parcialmente funcional até a confirmação remota**. Os gaps prioritários são o banco remoto inacessível, a consolidação do versionamento/hierarquia, os critérios de aceitação, o kit pré-auditoria e a homologação real de escopos e Storage.

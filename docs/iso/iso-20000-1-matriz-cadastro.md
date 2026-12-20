# ISO/IEC 20000-1 — matriz consultiva de cadastro

Status: planejamento de conteúdo, sem alteração de dados ou migrations.

## Limite de uso

Esta matriz não reproduz o texto da ISO/IEC 20000-1:2018 nem da Emenda 1:2024. Ela contém somente títulos resumidos, perguntas internas e orientações operacionais. A referência exata de cláusula, a redação final e a confirmação de aplicabilidade devem ser conferidas na versão licenciada disponível para a organização antes da publicação do modelo.

## Como o modelo será persistido

O modelo deve ser cadastrado como uma norma reutilizável, com uma versão em rascunho. Cada linha da matriz vira um requisito/item da fase correspondente:

- `standard_versions`: versão, status, vigência e snapshot;
- `standard_phases`: cinco fases operacionais;
- `standard_clauses` e `standard_requirements`: agrupamento consultivo e referência de cláusula;
- `standard_items`: pergunta, interpretação interna, evidência, tipo de resposta, prazo, peso e validação;
- `standard_acceptance_criteria`: critérios verificáveis;
- `standard_item_role_rules`: responsável, validador e observador;
- `standard_item_dependencies`: dependências entre itens;
- `standard_kits` e `standard_kit_items`: kit pré-auditoria e kit de auditoria.

Não será criado código específico para ISO/IEC 20000-1. A mesma estrutura serve para outras normas e a implantação recebe uma cópia versionada do modelo publicado.

## Perfis internos

| Código | Papel | Uso na matriz |
|---|---|---|
| `sms_owner` | Gestor do SMS | decisão, escopo, política e aprovação executiva |
| `service_manager` | Gestor de serviços | catálogo, níveis, operação e melhoria |
| `process_owner` | Dono do processo | execução e evidência do processo atribuído |
| `quality_analyst` | Analista da qualidade | coleta, organização e manutenção documental |
| `it_operations` | Operação de TI | entrega, suporte, incidentes, mudanças e continuidade |
| `security_owner` | Responsável por segurança | riscos, controles e segurança da informação |
| `supplier_manager` | Gestor de fornecedores | relacionamento e desempenho de fornecedores |
| `consultant` | Consultor | interpretação, atribuição e validação |
| `auditor` | Auditor | consulta e conclusão independente |

## Convenções de cadastro

- Tipo de entrada: `texto`, `upload`, `link externo`, `checklist`, `data`, `seleção`, `número`, `confirmação`, `tarefa` ou `evento`.
- Peso sugerido: `1` para item de controle regular, `2` para item de governança/risco ou dependência crítica. O peso deve ser confirmado pelo consultor antes da publicação.
- Status inicial: `Pendente` na implantação e `Rascunho` no modelo.
- Prazo sugerido: contado a partir da abertura da fase; não representa prazo contratual até ser confirmado.
- Evidência esperada: descrição orientativa, nunca cópia integral da norma.

## Matriz de cadastro

| ID interno | Fase | Tema | Referência de cláusula* | Pergunta inicial | Informação que o cliente fornece | Evidência esperada | Entrada | Responsável | Validador | Prazo | Critério interno de aceitação | Dependências | Peso |
|---|---|---|---|---|---|---|---|---|---|---:|---|---|---:|
| 20000-CTX-01 | Kickoff e diagnóstico | Contexto do SMS | Conferir na fonte licenciada | Quais fatores internos e externos influenciam o SMS? | contexto organizacional, unidades e serviços | análise de contexto aprovada | texto + upload | sms_owner | consultant | 10 | contexto, escopo e premissas registrados | — | 2 |
| 20000-CTX-02 | Kickoff e diagnóstico | Escopo do SMS | Conferir na fonte licenciada | Quais serviços, localidades, interfaces e exclusões fazem parte do escopo? | escopo proposto e limites | texto + checklist | sms_owner | consultant | 10 | escopo testável e coerente com serviços | 20000-CTX-01 | 2 |
| 20000-CTX-03 | Kickoff e diagnóstico | Partes interessadas | Conferir na fonte licenciada | Quem influencia ou é afetado pelo SMS e quais necessidades são relevantes? | matriz de partes interessadas | upload + checklist | process_owner | consultant | 15 | partes interessadas, necessidades e monitoramento definidos | 20000-CTX-01 | 1 |
| 20000-GOV-01 | Planejamento do SMS | Liderança | Conferir na fonte licenciada | Quem responde pela eficácia do SMS e quais decisões estão formalmente atribuídas? | responsabilidades e autoridade | upload + confirmação | sms_owner | consultant | 15 | autoridade, responsabilidades e evidência de decisão definidas | 20000-CTX-02 | 2 |
| 20000-GOV-02 | Planejamento do SMS | Política | Conferir na fonte licenciada | Qual compromisso organizacional orienta a gestão e melhoria dos serviços? | política do SMS | upload | sms_owner | consultant | 15 | política aprovada, comunicada e controlada | 20000-GOV-01 | 2 |
| 20000-GOV-03 | Planejamento do SMS | Objetivos | Conferir na fonte licenciada | Quais objetivos mensuráveis o SMS precisa alcançar? | objetivos, metas e indicadores | upload + número | sms_owner | consultant | 20 | metas, responsáveis, periodicidade e fonte de dados definidos | 20000-GOV-02 | 2 |
| 20000-RSK-01 | Planejamento do SMS | Riscos e oportunidades | Conferir na fonte licenciada | Quais riscos podem afetar a entrega dos serviços e quais oportunidades devem ser tratadas? | registro de riscos e oportunidades | upload + checklist | process_owner | consultant | 20 | avaliação, tratamento, responsável e prazo registrados | 20000-CTX-03 | 2 |
| 20000-RES-01 | Planejamento do SMS | Recursos | Conferir na fonte licenciada | Quais pessoas, tecnologia, orçamento e fornecedores são necessários? | plano de recursos | upload + número | service_manager | consultant | 20 | recursos suficientes e lacunas com plano de ação | 20000-GOV-03 | 1 |
| 20000-RES-02 | Planejamento do SMS | Competências | Conferir na fonte licenciada | Quais competências são necessárias para cada função crítica? | matriz de competências e registros | upload + checklist | quality_analyst | consultant | 25 | competência, lacuna, ação e evidência de avaliação | 20000-RES-01 | 1 |
| 20000-COM-01 | Planejamento do SMS | Comunicação | Conferir na fonte licenciada | O que deve ser comunicado, para quem, por qual canal e com que frequência? | plano de comunicação | upload + checklist | process_owner | consultant | 20 | mensagens, públicos, canais e responsáveis definidos | 20000-CTX-03 | 1 |
| 20000-DOC-01 | Planejamento do SMS | Informação documentada | Conferir na fonte licenciada | Como documentos e registros do SMS são criados, aprovados, versionados e preservados? | procedimento de controle documental | upload + checklist | quality_analyst | consultant | 25 | controle de versão, aprovação, acesso e retenção demonstráveis | 20000-GOV-02 | 2 |
| 20000-OPS-01 | Implantação | Planejamento e controle operacional | Conferir na fonte licenciada | Como os processos necessários são planejados, executados e controlados? | mapa de processos e controles | upload + checklist | process_owner | consultant | 30 | entradas, saídas, critérios e registros definidos | 20000-CTX-02 | 2 |
| 20000-CAT-01 | Implantação | Catálogo e portfólio | Conferir na fonte licenciada | Quais serviços são oferecidos e como seu ciclo de vida é controlado? | catálogo e portfólio aprovados | upload | service_manager | consultant | 30 | serviços, donos, status e dependências registrados | 20000-OPS-01 | 2 |
| 20000-SLA-01 | Implantação | Níveis de serviço | Conferir na fonte licenciada | Quais níveis, metas, exceções e formas de medição foram acordados? | SLAs, indicadores e relatórios | upload + número | service_manager | consultant | 35 | metas mensuráveis, fonte, periodicidade e tratamento de desvio | 20000-CAT-01 | 2 |
| 20000-REL-01 | Implantação | Relacionamento com clientes | Conferir na fonte licenciada | Como necessidades, reclamações, comunicação e satisfação dos clientes são tratados? | processo de relacionamento e registros | upload + checklist | service_manager | consultant | 35 | canais, responsáveis, prazos e evidências de acompanhamento | 20000-SLA-01 | 1 |
| 20000-SUP-01 | Implantação | Fornecedores | Conferir na fonte licenciada | Como fornecedores críticos são selecionados, monitorados e reavaliados? | cadastro, critérios e avaliações | upload + checklist | supplier_manager | consultant | 35 | criticidade, critérios, desempenho e ações registrados | 20000-RSK-01 | 2 |
| 20000-DES-01 | Implantação | Desenho e transição | Conferir na fonte licenciada | Como novos ou alterados serviços são desenhados, testados e transferidos à operação? | plano de desenho/transição | upload + checklist | service_manager | consultant | 40 | critérios de aceite, riscos, papéis e decisão de entrada definidos | 20000-CAT-01 | 2 |
| 20000-DEL-01 | Implantação | Entrega e suporte | Conferir na fonte licenciada | Como a operação entrega e suporta os serviços dentro dos níveis acordados? | procedimentos operacionais e registros | upload + checklist | it_operations | consultant | 40 | cobertura, escalonamento, registros e metas demonstráveis | 20000-SLA-01 | 2 |
| 20000-INC-01 | Implantação | Incidentes | Conferir na fonte licenciada | Como incidentes são registrados, priorizados, comunicados e encerrados? | processo e amostra de incidentes | upload + checklist | it_operations | consultant | 40 | classificação, prazos, escalonamento e encerramento comprovados | 20000-DEL-01 | 2 |
| 20000-REQ-01 | Implantação | Requisições de serviço | Conferir na fonte licenciada | Como requisições são solicitadas, aprovadas, executadas e encerradas? | catálogo de requisições e registros | upload + checklist | it_operations | consultant | 40 | fluxo, autorização, atendimento e evidência de conclusão | 20000-CAT-01 | 1 |
| 20000-PRB-01 | Implantação | Problemas | Conferir na fonte licenciada | Como causas recorrentes são investigadas e tratadas para evitar repetição? | registros de problemas e causas | upload + checklist | it_operations | consultant | 45 | análise de causa, ação, risco residual e verificação de eficácia | 20000-INC-01 | 2 |
| 20000-AVL-01 | Implantação | Disponibilidade | Conferir na fonte licenciada | Como disponibilidade é definida, monitorada e revisada? | plano e relatório de disponibilidade | upload + número | it_operations | consultant | 45 | meta, método de medição, exceções e ações de desvio | 20000-SLA-01 | 1 |
| 20000-CAP-01 | Implantação | Capacidade | Conferir na fonte licenciada | Como demanda e capacidade são previstas e ajustadas? | análise de capacidade e tendência | upload + número | it_operations | consultant | 45 | limiares, previsão, risco e decisão de capacidade | 20000-AVL-01 | 1 |
| 20000-CON-01 | Implantação | Continuidade | Conferir na fonte licenciada | Como a continuidade dos serviços é preparada, testada e recuperada? | plano, testes e resultados | upload + checklist | it_operations | consultant | 50 | cenários, responsabilidades, tempos e teste com resultado | 20000-RSK-01 | 2 |
| 20000-SEC-01 | Implantação | Segurança da informação | Conferir na fonte licenciada | Como riscos e controles de segurança são incorporados à gestão dos serviços? | avaliação de riscos e controles aplicáveis | upload + checklist | security_owner | consultant | 50 | controles, responsáveis, evidências e exceções aprovados | 20000-RSK-01 | 2 |
| 20000-CFG-01 | Implantação | Configuração | Conferir na fonte licenciada | Quais itens de configuração são críticos e como suas relações são mantidas? | inventário e modelo de configuração | upload + checklist | it_operations | consultant | 50 | itens críticos, dono, versão e relação mantidos | 20000-DOC-01 | 1 |
| 20000-CHG-01 | Implantação | Mudanças | Conferir na fonte licenciada | Como mudanças são avaliadas, autorizadas, implementadas e revisadas? | processo e registros de mudanças | upload + checklist | it_operations | consultant | 50 | risco, aprovação, plano, resultado e revisão registrados | 20000-CFG-01 | 2 |
| 20000-REL-02 | Implantação | Releases | Conferir na fonte licenciada | Como releases são planejados, testados, comunicados e revertidos? | plano de release e evidências | upload + checklist | it_operations | consultant | 55 | aceite, janela, comunicação, rollback e resultado comprovados | 20000-CHG-01 | 1 |
| 20000-MON-01 | Implantação | Monitoramento | Conferir na fonte licenciada | Quais indicadores mostram a saúde e o desempenho dos serviços? | painel, relatórios e rotina de análise | upload + número | service_manager | consultant | 55 | indicadores, limites, frequência, responsáveis e ações definidos | 20000-SLA-01 | 2 |
| 20000-AUD-01 | Kit Pré-Auditoria | Auditoria interna | Conferir na fonte licenciada | Como o SMS é auditado de forma planejada e independente? | programa, plano, evidências e relatório | upload + checklist | quality_analyst | consultant | 60 | escopo, critérios, independência, achados e conclusão registrados | 20000-DOC-01 | 2 |
| 20000-REV-01 | Kit Pré-Auditoria | Análise crítica | Conferir na fonte licenciada | Como a direção avalia adequação, eficácia, riscos, resultados e decisões? | ata e entradas/saídas da análise crítica | upload + checklist | sms_owner | consultant | 60 | entradas, decisões, responsáveis e prazos documentados | 20000-MON-01 | 2 |
| 20000-NC-01 | Kit Pré-Auditoria | Não conformidades | Conferir na fonte licenciada | Como desvios são registrados, corrigidos e verificados? | registro de não conformidade e ação | upload + checklist | quality_analyst | consultant | 65 | causa, correção, ação, prazo, responsável e eficácia | 20000-AUD-01 | 2 |
| 20000-IMP-01 | Kit Pré-Auditoria | Melhoria contínua | Conferir na fonte licenciada | Como oportunidades e resultados geram melhorias priorizadas? | backlog de melhorias e resultados | upload + checklist | service_manager | consultant | 65 | origem, benefício, prioridade, dono e verificação | 20000-NC-01 | 1 |
| 20000-KIT-01 | Kit Pré-Auditoria | Consolidação para auditoria | Conferir na fonte licenciada | Todos os requisitos obrigatórios estão aprovados e as pendências tratadas? | kit consolidado, lista de pendências e decisão de prontidão | checklist + evento | consultant | auditor | 70 | nenhum item obrigatório pendente, evidências aprovadas e histórico íntegro | 20000-AUD-01; 20000-NC-01; 20000-REV-01 | 2 |
| 20000-AUD-02 | Auditoria | Auditoria e conclusão | Conferir na fonte licenciada | O auditor consegue consultar escopo, evidências, decisões e trilha sem alterar os registros? | relatório/ata de auditoria e conclusão | upload + confirmação | auditor | sms_owner | 75 | acesso somente leitura autorizado e conclusão registrada | 20000-KIT-01 | 2 |

\* A coluna de referência deve ser preenchida somente após conferência na cópia licenciada da ISO/IEC 20000-1:2018 e da Emenda 1:2024. Não usar a numeração desta matriz como cláusula normativa.

## Kits sugeridos

### Kit Pré-Auditoria

Itens obrigatórios: escopo, política, objetivos, riscos, controle documental, catálogo, níveis de serviço, incidentes, continuidade, segurança, mudanças, monitoramento, auditoria interna, análise crítica, não conformidades e melhoria. O sistema deve bloquear “pronto para auditoria” se qualquer item obrigatório estiver pendente, em correção ou sem evidência aprovada.

### Kit de Auditoria

Consolidar versão publicada, escopo, fases, requisitos, respostas, evidências aprovadas, documentos, responsáveis, prazos, riscos, pendências, ritos, atas, histórico e decisão de conclusão. O auditor deve ter acesso somente leitura e apenas ao cliente/implantação autorizado.

## Plano de execução

1. Confirmar a cópia licenciada e preencher as referências de cláusula; não importar texto integral.
2. Criar o modelo `ISO/IEC 20000-1` em rascunho dentro do tenant correto.
3. Criar a versão inicial e as cinco fases padrão: Kickoff e diagnóstico, Planejamento do SMS, Implantação, Kit Pré-Auditoria e Auditoria.
4. Cadastrar os perfis internos e validar que cada papel pertence ao tenant correto.
5. Cadastrar cláusulas e requisitos usando a matriz, mantendo interpretação e orientação como conteúdo interno.
6. Cadastrar evidências, critérios, tipo de entrada, peso, prazo e dependências.
7. Revisar duplicidade, itens sem fase, referências ausentes, dependências circulares e requisitos sem critério.
8. Montar os kits pré-auditoria e auditoria e revisar os itens obrigatórios.
9. Executar revisão técnica do consultor e aprovação do administrador; somente então publicar a versão.
10. Vincular a versão publicada a um serviço ISO de gestão de serviços, sem alterar contratos existentes.
11. Criar uma implantação de homologação e conferir se o snapshot preserva a versão do modelo.
12. Validar resposta, evidência, rejeição com justificativa, correção, reenvio, aprovação e progresso.
13. Validar Agenda, GED, Portal, Dashboard e visão de auditor com duas identidades e dois tenants.
14. Confirmar no Supabase remoto as migrations, RLS, Storage privado, FKs, índices, triggers e RPCs antes de declarar homologação.

## Critérios de aceite do modelo

- nenhuma referência normativa é inventada ou copiada integralmente;
- toda linha tem fase, pergunta, responsável, validador, evidência e critério;
- itens obrigatórios têm peso e dependências revisados;
- versão publicada é imutável para novas edições;
- implantações existentes não mudam após edição do modelo;
- acesso do cliente, consultor e auditor respeita tenant e escopo;
- progresso usa registros persistidos, não percentuais fixos;
- kit não fica pronto com pendência obrigatória;
- trilha de histórico permanece consultável.

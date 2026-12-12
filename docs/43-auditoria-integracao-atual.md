# Auditoria atual de integração entre módulos

Data: 2026-11-17

## Evidência executada

- `npm test`: 37 aprovados e 1 ignorado por credenciais reais ausentes.
- lint, typecheck e build: aprovados.
- Consulta REST autenticada ao Supabase: entidades de fundação/CRM existentes; LPU, contratos, projetos e normas retornaram 404.
- Nenhum dado foi criado, atualizado ou excluído durante a auditoria.

## Mapa real

| Conexão | Estado | Evidência |
|---|---|---|
| Usuário → tenant | Aprovada no núcleo | `organization_members`, `user_active_organizations`, contexto do servidor |
| Tenant → lead | Aprovada no núcleo | FK, filtros `organization_id`, policies locais e endpoints CRM |
| Lead → atividade | Aprovada no núcleo | FK composta e rotas de atividade |
| Lead → cliente | Aprovada no núcleo | `customers.source_lead_id`, RPC transacional de conversão |
| Cliente → contato | Aprovada no núcleo | FK composta e endpoints de contatos |
| Cliente → contrato | Ausente | Sem tabela, migration ou endpoint de contratos |
| Contrato → serviço/LPU | Ausente | Sem tabela de contratos e sem itens contratuais |
| Contrato → projeto | Ausente | `contract_id` é apenas opcional no schema local de projetos; contratos não existem remotamente |
| Projeto → agenda | Ausente | Sem tabela ou endpoint de agenda |
| Projeto → tarefa | Preparada localmente, não persistida remotamente | migration `014` e endpoints locais; REST `projects`/`project_tasks` retornou 404 |
| Tarefa → documento | Ausente | Sem tabela ou endpoint de documentos |
| Documento → norma | Ausente | Sem tabela ou endpoint de implantação/documentos relacionados |
| Norma → hierarquia | Preparada localmente, não persistida remotamente | migration `013` e endpoints locais; tabelas retornaram 404 |

## Achados P0/P1/P2

- **P1 — integração remota incompleta:** migrations `007`, `008`, `013`, `014` e `015` não estão confirmadas/aplicadas no Supabase; tabelas posteriores retornam 404.
- **P1 — conexões ausentes:** contrato, agenda e documentos não possuem persistência nem endpoints; não podem ser validados sem implementar módulos próprios.
- **P2 — RLS remoto não auditável:** as policies locais exigem tenant ativo e FKs compostas, mas a ausência de SQL Editor/Service Role impede confirmar policies, índices e FKs no banco remoto.
- **P2 — E2E dedicado incompleto:** o teste autenticado bilateral dedicado permanece ignorado por variáveis A/B ausentes; o E2E administrativo anterior passou apenas no escopo coberto por ele.

## Correções nesta auditoria

Nenhuma correção de módulo foi aplicada: os problemas encontrados exigiriam criação de contratos, agenda ou documentos, proibida nesta auditoria. A regressão local passou integralmente dentro das limitações descritas.

## Conclusão

Foram aprovadas **8 conexões do núcleo usuário/tenant/CRM/cliente** no código e nos endpoints remotos existentes. As conexões posteriores estão ausentes ou apenas preparadas localmente; a integração completa não pode ser declarada concluída.

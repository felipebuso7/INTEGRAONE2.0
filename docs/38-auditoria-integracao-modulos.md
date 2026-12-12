# Auditoria de integração entre módulos

Data da auditoria: 2026-11-17

## Escopo e método

Auditoria somente leitura do código, das migrations locais, dos endpoints registrados e dos testes reais disponíveis. Não foi executada alteração de dados, deploy ou criação de módulo.

A inspeção remota foi limitada ao acesso público autenticado do projeto Supabase. O ambiente não possui `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `DIRECT_URL`, `psql` ou CLI do Supabase; portanto, não foi possível consultar o catálogo do PostgreSQL nem confirmar pelo SQL Editor quais migrations estão aplicadas remotamente.

## Mapa real dos relacionamentos

| Origem | Destino | Evidência no V2 | Estado |
|---|---|---|---|
| `auth.users` | `user_profiles` | migration `001_foundation.sql`, perfil consultado no login | Aprovada no código/migration |
| `auth.users` | `organization_members` | migration `001_foundation.sql`, endpoints de organizações | Aprovada no código/migration |
| `organization_members` | `organizations` | FK `organization_members.organization_id` | Aprovada no código/migration |
| `organizations` | `leads` | FK `leads.organization_id`, filtro no backend e RLS local | Aprovada; teste bilateral real passou |
| `leads` | `lead_activities` | FK composta `(lead_id, organization_id)` | Aprovada no código/migration |
| `leads` | `lead_transfers` | FK composta `(lead_id, organization_id)` | Aprovada no código/migration |
| `leads` | `customers` | `customers.source_lead_id` e unicidade por organização | Aprovada no código/migration |
| `customers` | `customer_contacts` | FK composta `(customer_id, organization_id)` | Aprovada no código/migration |
| `organizations` | `service_categories` | migration local `007_service_catalog.sql` | Não confirmada no remoto: REST retornou 404 |
| `organizations` | `services` | migration local `007_service_catalog.sql` | Não confirmada no remoto: REST retornou 404 |
| `services` | `service_price_history` | FK composta e unique `(service_id, version)` | Não confirmada no remoto: REST retornou 404 |
| `customers` | `contracts` | nenhuma tabela, migration ou rota encontrada | Ausente |
| `contracts` | `services` | nenhuma tabela, migration ou rota encontrada | Ausente |
| `contracts` | `projects` | nenhuma tabela, migration ou rota encontrada | Ausente |
| `projects` | `project_tasks` | nenhuma tabela, migration ou rota encontrada | Ausente |
| `projects` | `agenda/events` | nenhuma tabela, migration ou rota encontrada | Ausente |
| `project_tasks` | `documents` | nenhuma tabela, migration ou rota encontrada | Ausente |
| `documents` | `standards/norms` | nenhuma tabela, migration ou rota encontrada | Ausente |

## Tabelas presentes nas migrations locais

- `001_foundation.sql`: `organizations`, `organization_members`, `user_profiles`, `user_active_organizations`, `audit_events`.
- `002_crm.sql`: `leads`, `lead_activities`, `lead_transfers`.
- `003_customer_conversion.sql`: `customers`.
- `004_customer_contacts.sql`: `customer_contacts`.
- `005_admin_profiles.sql` e `006_admin_membership_guards.sql`: endurecimento de perfis, associação e autorização.
- `007_service_catalog.sql`: `service_categories`, `services`, `service_price_history`.
- `008` a `012`: guards de organização ativa, auditoria, persistência atômica e integridade de membros/responsáveis.

Não há migrations locais para contratos, projetos, tarefas, agenda, documentos, normas ou implantação ISO.

## Endpoints e persistência observados

Existem rotas reais para autenticação, organizações, membros, auditoria, CRM, conversão de lead em cliente, contatos e catálogo/LPU. O servidor usa o cliente Supabase no backend e não importa SQLite no runtime.

Não foram encontradas rotas de contratos, projetos, tarefas, agenda, documentos, normas ou implantação ISO. Menus ou documentação que mencionem esses módulos não constituem integração persistente.

## Segurança e tenancy

- As consultas CRM inspecionadas derivam a organização do contexto autenticado e aplicam `organization_id` no backend.
- As migrations locais `008` e `012` adicionam filtros/policies e FKs compostas para impedir vínculos entre organizações.
- O teste real `tests/phase-6c-independent.test.mjs` passou com dois usuários autenticados, incluindo leitura, alteração e exclusão cruzadas bloqueadas para leads.
- O teste E2E de isolamento passou; o cenário administrativo de desativação permanece explicitamente `skipped` quando a fixture não possui uma combinação válida de papéis/tenants.
- A validação remota de todas as policies e da aplicação das migrations não pôde ser concluída sem canal SQL administrativo. Portanto, RLS remoto completo permanece **não confirmado**, embora o comportamento REST autenticado da cadeia CRM tenha passado.

## Integridade, duplicidade e órfãos

As migrations locais possuem FKs e constraints compostas para leads, atividades, transferências, clientes, contatos e catálogo. Não foi possível executar consultas de órfãos/duplicidade no PostgreSQL remoto porque o catálogo SQL não está acessível e as tabelas de catálogo retornam 404 pelo REST autenticado.

## Problemas classificados

| ID | Gravidade | Problema | Causa | Correção necessária | Teste pendente |
|---|---|---|---|---|---|
| INT-001 | P1 | O encadeamento cliente → contrato → serviço → projeto → agenda → tarefa → documento → norma não existe no backend/banco atual | Não há migrations, tabelas, FKs ou endpoints para esses domínios | Implementar esses módulos em fases próprias; fora do escopo desta auditoria | Fluxo vertical real no Supabase e RLS bilateral |
| INT-002 | P1 | Aplicação remota das migrations de catálogo e guards não foi confirmada | Ausência de canal SQL administrativo; REST retorna 404 para tabelas de catálogo | Aplicar/verificar migrations no projeto Supabase correto com SQL Editor ou credencial administrativa segura | Consulta de catálogo, policies, FKs e RLS no banco real |
| INT-003 | P2 | Perfis/permissões não são um catálogo persistido independente | O runtime usa `PERMISSIONS` estático e campos de papel em `organization_members` | Decidir e implementar persistência configurável antes de depender dela em módulos futuros | CRUD de perfis/permissões com autorização e auditoria |
| INT-004 | P2 | O cenário E2E administrativo não cobre todos os casos | Fixture não fornece combinação válida para desativação/reativação sem misturar papéis | Preparar usuários/tenants de teste válidos sem alterar dados reais | Cenário completo no navegador |
| INT-005 | P3 | Há artefatos/documentação legados que mencionam SQLite | Arquivos históricos fora do runtime ainda existem | Limpar ou marcar como legado em revisão separada; não são usados pelo runtime | Busca automatizada e revisão documental |

## Correções realizadas nesta auditoria

Nenhum P0/P1/P2 foi alterado silenciosamente. A auditoria atual não criou módulos nem modificou dados. O mapa acima foi registrado para evitar que a existência de menus seja confundida com integração real.

## Conclusão

Foram aprovadas 8 conexões reais na cadeia de fundação/CRM/cliente, com evidência de código, migrations locais e teste autenticado bilateral para o CRM. As conexões posteriores estão ausentes ou não confirmadas no Supabase remoto. A integração completa solicitada não pode ser declarada concluída.

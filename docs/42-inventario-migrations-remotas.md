# Inventário de migrations remotas

Data da verificação: 2026-11-17.

## Projeto confirmado

- Projeto: `IntegraOne`
- Project Reference: `ovqjsrtjfonacmegjpzp`
- Ambiente observado: Supabase remoto configurado no `.env.local`.
- Health check: HTTP 200.

## Evidência REST

Tabelas confirmadas acessíveis: `organizations`, `organization_members`, `user_profiles`, `user_active_organizations`, `audit_events`, `leads`, `lead_activities`, `lead_transfers`, `customers` e `customer_contacts`.

As tabelas de LPU, contratos, projetos, normas, implantações, agenda, GED, portal e medições foram confirmadas em verificações posteriores via REST. A estrutura de identidade da organização ainda não foi confirmada remotamente: as colunas de branding retornam HTTP 400 até a aplicação da migration 027.

## Migrations locais

Foram encontrados os arquivos `001` a `027`. A ordem é sequencial por dependência declarada nos arquivos. Em particular: `013` e `014` habilitam a implantação ISO `016`; `017` depende de clientes e serviços; `019` depende de serviços, contratos e projetos; `020` depende de contratos, serviços, projetos e `019`; `021` depende de contratos, projetos e membros; `022` depende dos vínculos de projetos, contratos, execução e treinamento; `023` depende da fundação, CRM, contratos, projetos e normas; `024` depende do GED; `025` depende de contratos, projetos, serviços e portal; `026` corrige leitura de versões e Storage para membros autenticados do portal; `027` adiciona identidade visual por organização e histórico.

## Estado

O REST confirma a ausência das tabelas dos módulos posteriores, mas não permite determinar sozinho se as migrations foram aplicadas em outro schema ou se a API está configurada de forma diferente. Portanto, nenhuma migration foi marcada como aplicada. A confirmação definitiva exige consulta ao catálogo PostgreSQL/SQL Editor.

## Pacote gerado

`supabase_pending_migrations.sql` contém as migrations não confirmadas `007` a `025`, em ordem, com comentários de dependências e escopo. Não é evidência de aplicação remota.

## Bloqueio manual

O SQL Editor do Supabase não pôde ser observado pelo navegador: a política salva do Chrome bloqueia a origem `https://supabase.com`. Não foi usado workaround, CDP indireto ou outro canal para contornar a política.

Para concluir, o proprietário deve abrir o SQL Editor do projeto `IntegraOne`, revisar e executar uma migration por vez a partir do pacote. Depois disso devem ser consultadas `pg_tables`, `pg_policies`, constraints, índices e executado o teste bilateral com dois usuários autenticados.

## Atualização posterior

Em 2026-11-17, o proprietário executou o pacote manual `supabase_migrations_022_025.sql`. A verificação REST passou a encontrar as tabelas dos quatro módulos. O SQL Editor confirmou o bucket `integralone-documents` com `public = false`. A migration 027 permanece pendente; por isso o upload e a exibição remota do branding por tenant ainda não estão aprovados.

A migration 029 (`029_non_iso_operational_services.sql`) é local e pendente. As tabelas `service_operations`, `recurring_operation_routines`, `recurring_operation_indicators`, `recurring_operation_runs` e `service_operation_history` retornaram HTTP 404 via REST nesta rodada.

Em 2026-11-17, uma nova verificação REST confirmou que a migration 027 continua pendente: `organization_branding_history` retornou HTTP 404 e as colunas de branding em `organizations` retornaram HTTP 400. A migration 026 é policy-only e não pode ser confirmada por consulta REST anônima; sua confirmação requer `pg_policies` no SQL Editor. O pacote manual está em `supabase_pending_migrations_026_027.sql`.

Também foi corrigida a reconciliação local: a migration `028_non_iso_service_operations.sql` cria `service_operations` e suas tabelas de recorrência; a migration `029_non_iso_operational_services.sql` é uma extensão posterior para tarefas, documentos operacionais, ASO e plataformas. Ambas permanecem não confirmadas remotamente nesta execução.

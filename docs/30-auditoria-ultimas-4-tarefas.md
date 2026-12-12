# Auditoria das últimas quatro tarefas

## Escopo

Fundação administrativa, usuários/perfis/permissões, conexão Supabase/RLS e CRM/conversão lead-cliente.

## Achados

| Problema | Gravidade | Causa | Arquivo/migration | Correção | Teste |
|---|---:|---|---|---|---|
| Policies de CRM e clientes não vinculavam toda leitura/alteração ao tenant ativo | P0 | As policies originais verificavam associação, mas não `active_org_id()` | `migrations/postgres/002_crm.sql`, `003_customer_conversion.sql`, `008_tenant_active_org_guards.sql` | Migration 008 não destrutiva criada para endurecer o escopo | Teste estrutural; validação remota pendente |
| Policies administrativas de organização, membros, perfis e auditoria tinham escopo maior que o tenant ativo | P0 | Policies 001/005/006 não aplicavam o contexto ativo em todas as operações | `migrations/postgres/009_security_audit_guards.sql` | Nova migration não destrutiva com `active_org_id()` | Teste estrutural pendente de execução |
| Sessão expirada mantinha cookie HttpOnly stale no navegador | P2 | `requireAuth` respondia 401 sem limpar o cookie | `src/server.js` | Limpeza do cookie no caminho 401 | Teste estrutural aprovado |

## Confirmado localmente

- O runtime não contém adaptador SQLite.
- Sessão inválida agora limpa o cookie de autenticação antes de retornar 401.
- O backend usa cliente Supabase server-side e não aceita `tenant_id`/`organization_id` do payload nos endpoints auditados.
- Conversão lead-cliente usa função transacional `SECURITY DEFINER` com `search_path` explícito e permissões revogadas/concedidas.

## Não confirmado

- Migrations 008 e 009 não foram aplicadas nesta execução no Supabase remoto.
- A consulta somente leitura ao Supabase retornou HTTP 404 para `service_categories`, `services` e `service_price_history`, confirmando que a migration 007 não está aplicada.
- O último teste remoto reproduziu leitura cruzada de lead antes da aplicação da 008.
- E2E visual não foi executado: Playwright iniciou, mas os dois cenários foram pulados porque as quatro variáveis de credencial E2E estão vazias/ausentes.
- Inspeção de console/rede com usuários reais não foi concluída.

## Resultado

Correções locais aplicadas; pendências remotas P0 permanecem abertas. Não iniciar LPU ou contratos até aplicar 007/008/009 e repetir os testes reais de isolamento, CRM e conversão.

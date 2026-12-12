# Revisão 1 — arquitetura, banco e tenancy

## Estado confirmado

| Área | Estado | Evidência |
|---|---|---|
| Runtime SQLite | Não encontrado no runtime | `src/server.js`, `src/supabase-client.js` e testes estruturais |
| Supabase Data API | Acessível | consultas REST somente leitura |
| Fundação, CRM e clientes | Tabelas respondem | HTTP 200 nas consultas semânticas |
| LPU | Não aplicada | `service_categories`, `services` e `service_price_history` retornaram HTTP 404 |
| Contratos | Não implementados | nenhuma migration/rota correspondente encontrada |
| Projetos/tarefas | Não implementados | nenhuma migration/rota correspondente encontrada |
| Normas/implantação ISO | Não implementadas | nenhuma migration/rota correspondente encontrada |
| E2E autenticado | Não aprovado | credenciais E2E ausentes; cenários pulados |

## Pendências classificadas

| Problema | Gravidade | Causa | Correção aplicada | Evidência pendente |
|---|---:|---|---|---|
| RLS remoto permitiu leitura cruzada de lead no último teste real | P0 | policies CRM sem vínculo universal ao tenant ativo | migrations 008 e 009 preparadas localmente | aplicar no Supabase e repetir A/B |
| LPU ausente no banco remoto | P1 | migration 007 não aplicada | SQL local revisado | aplicar 007 e consultar tabelas |
| Documentação histórica excede a evidência atual | P2 | registros antigos não foram rebaixados após regressão | estado real registrado nesta revisão | confirmar no SQL Editor |
| Credenciais E2E ausentes | P1 | `.env.e2e.local` sem senhas por segurança | testes permanecem skipped, sem simulação | injetar credenciais em canal seguro |

## Integridade

- CRM possui foreign keys compostas para manter atividades e transferências no tenant do lead.
- Clientes e contatos possuem vínculo por organização e constraints locais.
- O SQL local não comprova aplicação remota.
- `migrations/001_foundation.sql` e `migrations/002_admin.sql` são artefatos SQLite legados, não importados pelo runtime atual; não devem ser executados.

## Resultado

REVISÃO 1 COM PENDÊNCIAS — bloqueios P0/P1 remotos permanecem; não iniciar módulos posteriores até aplicar 007/008/009 e repetir os testes reais.

## Correções P0/P1 preparadas nesta execução

- `010_atomic_persistence_guards.sql` adicionada para criação atômica de organização e operações atômicas de serviço/histórico.
- `007_service_catalog.sql` endurecida com foreign keys compostas e unicidade de versão por serviço.
- Troca de senha passou a validar a senha atual no backend.
- Gestores não podem alterar ou desativar membros de nível igual/superior.
- Alteração de nome não reativa perfil inativo quando o status não foi enviado.
- Rotas de criação/edição de serviço passaram a chamar RPC transacional.
- Escrita de auditoria passou a usar RPC controlada; inserção direta por clientes autenticados foi revogada em `011_audit_write_guard.sql`.

Essas correções são locais e ainda dependem da aplicação das migrations no Supabase real.

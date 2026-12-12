# Integral One V2 — Fase 1B: desbloqueio da fundação

## Bloqueios originais

- RLS PostgreSQL não validado.
- E2E real com navegador/socket não executado.
- Recuperação de senha por e-mail pendente.
- Interface administrativa pendente.

## Causa confirmada

O V2 não possui `.env`, `DATABASE_URL`, `SUPABASE_URL`, chave do Supabase nem variáveis de provedor de e-mail. O banco executável local continua sendo SQLite. Portanto, a validação remota de RLS e o envio real de e-mail não podem ser declarados aprovados.

## Arquivos alterados

- `src/server.js`: API administrativa, sessões, auditoria, associação de membros e invalidação de sessões após reset.
- `src/ui.js`: interface responsiva de conta, organização, membros, perfis/permissões e segurança.
- `migrations/002_admin.sql`: convites locais sem envio artificial.
- `migrations/postgres/001_foundation.sql`: schema PostgreSQL/Supabase e políticas RLS.
- `.env.example`: variáveis necessárias, sem valores secretos.
- `tests/foundation.test.mjs` e documentação da fase.

## Migrations e políticas RLS

`migrations/002_admin.sql` foi aplicada em SQLite de teste. A migration PostgreSQL é separada e não é executada pelo migrador SQLite. Ela habilita RLS em perfis, organizações, membros, organização ativa e auditoria; aplica funções `active_org_id`, `is_org_member` e `has_org_role`; e cria políticas de leitura, inserção, atualização e auditoria. A aplicação remota não foi executada porque não há credenciais/conexão configuradas.

## Testes executados

- `npm test`: 5/5 testes locais passaram.
- `npm run typecheck`: passou.
- `npm run lint`: passou.
- `npm run build`: passou.
- `npm run migrate` em banco limpo: passou com migrations SQLite 001 e 002.
- Busca de referências a sistema antigo: nenhuma importação ou caminho antigo encontrado no V2.
- Busca de mocks/fallbacks/TODO na aplicação: nenhum mock/fallback/TODO de produção encontrado; ocorrências no teste são apenas credenciais de teste locais.

## Interface administrativa

Implementada em `/` com seções separadas para Minha conta, Organização, Usuários e acesso, Perfis e permissões e Segurança. As operações de associação, mudança de perfil, desativação, sessão e auditoria usam endpoints reais. Convite por e-mail permanece bloqueado e não exibe sucesso artificial.

## Evidências

- Raiz confirmada: `C:\Users\felipe.buso_tothetop\Desktop\Codex\INTEGRAONE_V2`.
- `package.json` e scripts confirmados no V2.
- Migração local e testes executados em banco temporário.
- O navegador Chrome executou o fluxo real de cadastro, login, criação do Tenant A, associação de usuário operacional, recarga com sessão persistente, bloqueio administrativo do operacional, logout, criação do Tenant B e exibição do bloqueio de recuperação de e-mail.
- Console do navegador: nenhuma mensagem `error` ou `warning` capturada durante a execução observada.

## Critérios aprovados

- V2 não importa o sistema antigo.
- Migrations locais executam sem `DROP`.
- Autenticação, logout, sessão e organização persistem localmente.
- Permissões são verificadas no backend.
- Interface administrativa real foi adicionada.
- Build, lint, typecheck e testes locais passam.
- E2E real confirmou persistência da sessão e restrição de permissões na UI.

## Critérios reprovados

- RLS não foi validado contra PostgreSQL/Supabase real.
- E2E completo de isolamento de recurso de negócio entre dois tenants não foi executado porque ainda não existe recurso de negócio tenant-scoped na Fase 1.
- Recuperação por e-mail não foi validada com provedor real.
- Isolamento de registros de negócio entre dois tenants não pode ser exercitado antes de existir um recurso de negócio tenant-scoped.

## Bloqueios externos

1. Configurar `DATABASE_URL` ou projeto Supabase de homologação.
2. Configurar `SUPABASE_URL` e `SUPABASE_ANON_KEY` se a autenticação remota for escolhida.
3. Configurar `EMAIL_PROVIDER`, `EMAIL_FROM` e `EMAIL_API_KEY`.
4. Permitir uma porta local acessível pelo navegador para E2E real.

## Próxima fase

Não avançar para CRM ainda. Primeiro fornecer as variáveis externas e executar a migration PostgreSQL, os testes RLS e o E2E real. Só então a Fundação poderá ser marcada como validada.

# Fase 6 — Usuários, perfis e permissões

## Objetivo

Disponibilizar administração persistente de membros da organização, perfis e permissões no backend Supabase, sem permitir concessão de acesso fora do tenant ou acima do nível do administrador atual.

## Arquivos alterados

- `src/security.js`: catálogo de permissões e novo perfil comercial.
- `src/server.js`: contexto com status de usuário, bloqueio de login desativado e rotas administrativas tenant-scoped.
- `migrations/postgres/005_admin_profiles.sql`: `profile_key`, políticas de leitura/edição de perfis e função segura de busca de usuário por e-mail.
- `tests/crm-contract.test.mjs`: contratos de migration, autorização e catálogo de permissões.
- `docs/26-fase-6-usuarios-perfis-permissoes.md`: registro da fase.

## Migration e decisões

- A migration usa coluna adicional `profile_key` para preservar `role_key` legado e introduzir `commercial` sem remover dados.
- `has_org_role` passou a considerar `profile_key` com fallback para `role_key`.
- Usuário é localizado por e-mail por função `SECURITY DEFINER` com `search_path` explícito, execução apenas por `authenticated` e validação do administrador no tenant ativo.
- O backend deriva a organização ativa da sessão; nenhum `organization_id` ou `tenant_id` é aceito do payload.
- Usuário desativado é rejeitado no login e no contexto autenticado.
- Administrador pode conceder qualquer perfil. Gestor não pode conceder perfil de nível igual ou superior ao próprio.
- Toda associação, alteração de perfil e mudança de status gera auditoria.

## Evidência histórica — requer revalidação

`005_admin_profiles.sql` foi executada no SQL Editor do projeto Supabase `IntegraOne` e retornou `Success. No rows returned`.

## Testes executados

- `npm run typecheck`
- `npm run lint`
- `npm run build`
- `npm test`
- Teste estrutural de migration, rotas administrativas, catálogo de permissões e ausência de DROP.

## Critérios históricos — não constituem aprovação atual

- Perfis padrão existentes preservados e perfil comercial adicionado.
- Rotas administrativas separadas para listar, associar e alterar membros.
- Permissões aplicadas no backend.
- Tenant derivado da sessão e consultas filtradas pela organização ativa.
- Usuário desativado bloqueado no login/contexto.
- Auditoria de alterações críticas.
- Migration aplicada no banco real sem perda de dados.

## Critérios reprovados ou pendentes

- E2E visual completo de convite/associação, edição de nome e desativação ainda requer execução após reinício da aplicação.
- Convite por e-mail não é ativado porque o provedor de e-mail segue pendente; a fase suporta associação de usuário já cadastrado.

## Bloqueios

Para aprovação final, executar o fluxo de navegador com usuário administrador e usuário operacional/comercial, incluindo tentativa de acesso administrativo pelo perfil inferior.

## Próxima fase

Somente após aprovação final: LPU ou contratos, conforme o backlog. Nenhum módulo desses foi implementado nesta fase.

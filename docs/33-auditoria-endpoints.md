# Auditoria de endpoints

## Escopo revisado

Foram revisadas as rotas de autenticação, organizações, membros, auditoria, CRM, clientes, contatos e catálogo. Cada rota foi conferida quanto a contexto autenticado, permissão, organização derivada da sessão, validação de entrada e chamada de persistência.

## Correções aplicadas

- Recuperação de senha deixou de retornar `503` sem executar ação. Agora chama o endpoint real `/auth/v1/recover` do Supabase Auth, com resposta `202` neutra para não revelar se o e-mail existe.
- O script principal de testes agora inclui a auditoria de endpoints.
- A rota legada de membros passou a expor `profile_key` quando presente, evitando reportar usuário comercial como operacional.

## Resultado dos testes

- 26 testes aprovados.
- 1 teste E2E de login real pulado porque as credenciais não estão configuradas no ambiente.
- Typecheck, lint e build aprovados.

## Restrições mantidas

- `503` continua sendo usado somente pelo tratamento de indisponibilidade real do Supabase ou por dependência externa não configurada; não há endpoint de escrita que responda sucesso sem persistência.
- A recuperação de senha depende do provedor de e-mail configurado no Supabase para envio efetivo.
- A validação de persistência, RLS e códigos HTTP no banco remoto continua dependente do canal SQL e das migrations aplicadas no Supabase.

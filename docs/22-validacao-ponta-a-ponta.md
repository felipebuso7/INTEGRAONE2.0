# Integral One V2 — Validação ponta a ponta (Fase 2F)

## Resultado

`ISOLAMENTO MULTI-TENANT VALIDADO — Tenant A e Tenant B testados com sessões reais.`

## Fatos confirmados

- O projeto Supabase `IntegraOne` foi identificado como `ovqjsrtjfonacmegjpzp`.
- As migrations PostgreSQL de fundação e CRM foram aplicadas no projeto remoto.
- A estrutura remota foi consultada e apresentou tabelas, políticas RLS, índices e constraints.
- `npm test` passou nos testes estruturais e de contrato; o teste automatizado de login real permanece condicionado a credenciais fornecidas por ambiente seguro.
- `npm run typecheck`, `npm run lint` e `npm run build` passaram.
- Nenhum secret foi gravado nos arquivos do projeto.
- Login real confirmado com a conta de teste fornecida, sem registrar a senha.
- Organização A persistida e associação `admin` confirmada no PostgreSQL/Supabase.
- Lead A persistido, exibido após recarga e recuperado após logout/login.
- Logout confirmou retorno à autenticação e rota protegida respondeu `401`.
- Tenant B e lead B persistidos para teste de isolamento; acesso direto pelo usuário A respondeu `404 Lead não encontrado`.
- Sessão real B confirmada como `teste.integralone.b@gintegral.com.br — IntegraOne E2E B · admin`.
- Listagem real B retornou somente registros da organização B; o lead A não apareceu.
- Listagem real A retornou somente registros da organização A; os leads B não apareceram.
- Acessos diretos cruzados A→lead B e B→lead A responderam `404 Lead não encontrado`.
- Após recarregar as duas sessões, o lead A continuou disponível somente para A e os leads B continuaram disponíveis somente para B.
- A seleção de organização ativa valida a associação do usuário no backend; a organização adversária não é oferecida nem aceita pela sessão.
- Função `is_org_creator` aplicada com `SECURITY DEFINER`, `search_path = public, pg_temp`, execução apenas para `authenticated` e validação de `created_by = auth.uid()`.
- Cliente server-side Supabase criado em `src/supabase-client.js`.
- Runtime do backend não importa mais SQLite.
- `.env.local` contém somente URL, referência pública, anon key e redirect local; permanece ignorado pelo Git.

## Auditoria da aplicação

- `src/server.js` usa Supabase Auth e Data API para usuários, organizações, auditoria e leads.
- `src/supabase-client.js` mantém a anon key somente no servidor e propaga o token da sessão em cookies HttpOnly.
- `DATABASE_URL`, `DIRECT_URL` e Service Role Key não são exigidos pela implementação atual.

## Fluxos não aprovados ou limitados

- o teste automatizado de login que depende das variáveis seguras `INTEGRAL_ONE_TEST_EMAIL` e `INTEGRAL_ONE_TEST_PASSWORD` não foi executado pela suíte local;
- a validação de reinício do processo foi observada no fluxo anterior, mas não foi repetida durante esta sessão bilateral.

## Motivo objetivo

`LIMITAÇÃO OBJETIVA — a suíte automatizada mantém o login real desabilitado sem credenciais injetadas por ambiente seguro; a validação bilateral no navegador foi executada com duas sessões reais.`

## Próxima correção necessária

Para fechar a lacuna automatizada, configurar as credenciais de teste somente no ambiente de execução da suíte, fora do Git. A Service Role Key não é necessária no fluxo atual e não deve ser adicionada sem requisito técnico específico.

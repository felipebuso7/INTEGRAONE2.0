# Current system baseline

Data: 2026-11-26

## Runtime

- Aplicação Node em `src/server.js`, com Supabase/PostgreSQL e sem adaptador SQLite no runtime.
- Shell protegido aguarda sessão, organização/tenant e permissões antes de expor a navegação.
- Rotas de seção usam shell autenticado; a seção é isolada no cliente após a autenticação.
- Fallbacks diretos para as seções foram adicionados para evitar 404 em abertura por URL.

## Qualidade local

- Lint, typecheck, build e os 118 testes da suíte integrada passaram.
- A suíte cobre CRM, contratos, LPU, agenda, GED, normas, implantação, treinamentos, alocações, medições, BM, permissões, RLS e inicialização.
- E2E e inspeção visual permanecem sem aprovação por falha de bootstrap/driver.

## Limites da evidência

Os testes automatizados não substituem a homologação no navegador. Não há evidência suficiente nesta execução para declarar responsividade, console e rede sem defeitos.

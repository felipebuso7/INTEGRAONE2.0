# Critérios objetivos de aprovação

**Data:** 2026-11-26

Um fluxo somente será **Aprovado** quando houver evidência simultânea de:

- ação executada no navegador;
- resposta HTTP esperada;
- registro persistido no Supabase;
- recarga sem perda;
- atualização das telas relacionadas;
- autorização positiva e negativa;
- isolamento bilateral entre tenants/clientes;
- estados de loading, vazio e erro;
- ausência de erro de console/rede não tratado;
- execução em desktop, tablet e celular.

`lint`, `typecheck`, `build` e testes unitários são pré-requisitos, não substitutos da homologação E2E.

## Bloqueios de liberação atuais

1. Aplicar e confirmar migrations remotas 062–065; a 065 é necessária porque o E2E retorna ausência de `standard_items.depends_on_item_id`.
2. Fornecer `DATABASE_URL` administrativa do projeto correto para verificar DDL, RLS, policies, índices e Storage.
3. Corrigir/reexecutar o cenário E2E de desativação de membro e perfis.
4. Reexecutar a matriz formal por perfil e tenant.


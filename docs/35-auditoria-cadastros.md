# Auditoria de cadastros

## Corrigido

- Organizações: leitura individual, edição e arquivamento não destrutivo, sempre limitados à organização ativa e à permissão `organization.update`.
- Usuários/membros: leitura individual e arquivamento explícito, com `members.manage`, tenant derivado da sessão e bloqueio de auto-desativação.
- Clientes: CRUD existente mantido com filtros de tenant, validação de responsável e arquivamento.
- Serviços/LPU: endpoints CRUD existentes mantidos com tenant, permissões e histórico; persistência remota ainda depende das migrations do catálogo.

## Não confirmado ou inexistente

- Perfis e permissões não possuem cadastro persistido independente: os perfis são definidos em `src/security.js` e `profile_key`; portanto não há CRUD real de perfis/permissões para aprovar.
- Equipes não possuem tabela, migration ou endpoint no V2 atual. Não foi criada uma tela artificial nem armazenamento em memória.
- A persistência real de LPU não pode ser confirmada enquanto `service_categories`, `services` e `service_price_history` retornarem HTTP 404 no Supabase.

## Testes

- 28 testes aprovados e 1 teste de login real pulado por falta de credenciais E2E.
- Typecheck, lint e build aprovados.
- E2E real de isolamento administrativo aprovado com dois contextos independentes.
- Cenário de desativação/reativação permanece pulado porque o fixture atual não possui uma combinação válida de administrador e membro de nível inferior.

## Critério de parada

Os cadastros sem modelo persistido ou com tabelas remotas ausentes permanecem bloqueados; nenhum deles foi declarado concluído por inspeção visual ou resposta simulada.

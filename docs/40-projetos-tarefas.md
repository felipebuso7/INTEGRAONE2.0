# Projetos, equipes e tarefas

## Implementação local

- Migration `014_projects_tasks.sql` criada de forma não destrutiva.
- Entidades: `teams`, `team_members`, `projects` e `project_tasks`.
- Projetos vinculam cliente e organização por FK composta.
- Responsáveis e membros de equipe precisam pertencer à organização ativa.
- Tarefas vinculam projeto e organização por FK composta.
- Progresso é calculado a partir das tarefas persistidas com `done`, sem valor em memória.
- RLS foi definido para leitura por membro e escrita conforme papel e organização ativa.
- Endpoints persistentes para equipes, membros, projetos e tarefas.
- Interface com criação, listagem, busca, filtros, detalhe, criação/conclusão de tarefas, estados vazios e loading.
- Vínculo de contrato é opcional no schema até a tabela `contracts` existir; se informado, o backend valida o contrato no mesmo tenant e retorna erro claro quando a tabela ainda não está disponível.

## Testes locais

- `node --test tests/projects.test.mjs tests/standards.test.mjs`: 6 aprovados.
- `npm run lint`: aprovado.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado.

## Bloqueio de persistência real

Consulta autenticada ao Supabase retornou `404` para:

- `teams`;
- `team_members`;
- `projects`;
- `project_tasks`.

Assim, a migration local ainda não está aplicada no banco remoto. Não foi executado E2E real, nem criação, edição, conclusão ou isolamento de projetos no Supabase.

`BLOQUEIO EXTERNO — migration 014 ainda não aplicada no Supabase; tabelas de projetos retornam 404.`

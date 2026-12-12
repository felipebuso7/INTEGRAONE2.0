# Normas e templates ISO

## Implementado localmente

- Migration PostgreSQL `013_standards_master.sql`.
- Hierarquia persistente: norma, fase, cláusula, requisito, item, tarefa padrão e documento esperado.
- Escopo `global` ou `tenant`, com norma global somente leitura para usuários da aplicação.
- Versionamento da norma e histórico de alterações via `record_standard_change`.
- FKs compostas usam `MATCH SIMPLE`: templates globais podem manter `organization_id` nulo, enquanto normas tenant continuam vinculadas à organização.
- Índices de ordem e unicidade de códigos por pai.
- RLS para leitura de templates globais e da organização ativa; escrita somente para administradores em normas da organização.
- Endpoints de listagem, criação, visualização hierárquica, edição, ordenação, arquivamento e inclusão de nós.
- Interface de cadastro e visualização hierárquica, com estados de carregamento, vazio, erro e sucesso.

## Testes locais executados

- `node --test tests/standards.test.mjs`: 3 aprovados.
- `npm run lint`: aprovado.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado.

## Validação remota

A consulta autenticada ao Supabase retornou `404` para:

- `standards`;
- `standard_phases`;
- `standard_clauses`;
- `standard_requirements`;
- `standard_items`;
- `standard_template_tasks`;
- `standard_expected_documents`;
- `standard_change_history`.

Conclusão: a migration local está preparada, mas a persistência real, RLS remoto e E2E não podem ser aprovados até `013_standards_master.sql` ser aplicada no projeto Supabase correto.

## Bloqueio

`BLOQUEIO EXTERNO — migration 013 ainda não aplicada no Supabase; tabelas de normas retornam 404.`

# Implantação ISO

## Implementado localmente

- Migration `016_iso_implementations.sql`.
- Criação atômica via `create_implementation_from_standard`.
- Vínculo seguro com cliente, projeto, norma e responsável.
- Cópia versionada de fases, cláusulas, requisitos, itens, tarefas e documentos esperados.
- Status: `pending`, `in_progress`, `blocked`, `waiting_customer`, `completed`, `cancelled`.
- Progresso calculado somente pelas tarefas persistidas concluídas.
- RLS por organização ativa e permissões de backend.
- Endpoints e interface com loading, vazio, erro, criação, alteração de status e conclusão de tarefas.

## Validação local

- `npm test`: 40 aprovados, 1 ignorado por credencial real ausente.
- `npm run lint`: aprovado.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado.
- Testes específicos da implantação: 3 aprovados.

## Bloqueio remoto

As tabelas `implementations`, `implementation_phases`, `implementation_clauses`, `implementation_requirements`, `implementation_items`, `implementation_tasks` e `implementation_documents` retornam 404 no Supabase. A migration `016` depende das migrations `013` e `014`, que também não estão confirmadas no banco remoto.

Não foi possível executar E2E real, validar RLS remoto ou confirmar persistência/recarregamento até aplicar as migrations no projeto Supabase correto.

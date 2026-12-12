# Plano corretivo executável — Integral One V2

## Ordem obrigatória

1. **Infraestrutura remota:** no projeto Supabase correto, executar 032 segura; revisar 029 sem executar seus `DROP CONSTRAINT`; aplicar 033 e 035 somente após validação de dependências.
2. **Segurança:** criar Tenant B, identidades independentes e escopos; consultar RLS/policies/Storage autenticadamente.
3. **Operação:** reexecutar projetos, equipe, tarefas e agenda; remover o 503 na origem.
4. **GED/Portal:** testar upload/download assinado e isolamento bilateral.
5. **Financeiro:** só então validar medição, boletim, PDF e e-mail real.
6. **Release:** executar toda a suíte e bloquear publicação enquanto houver P0/P1.

## Ação manual mínima bloqueante

No SQL Editor autenticado do projeto Supabase de homologação, executar os arquivos locais nesta ordem, após revisão:

```text
migrations/postgres/032_safe_operational_services.sql
migrations/postgres/033_project_task_dependencies_history.sql
migrations/postgres/035_audit_project_events.sql
```

Não executar `migrations/postgres/029_non_iso_operational_services.sql` como está: ela contém remoção dinâmica de constraints. Se 029 for necessária, usar uma versão segura revisada e registrar a aplicação no histórico remoto.

Depois, criar um segundo tenant e usuários independentes no Auth/Admin do Supabase, sem registrar senhas no código ou Git. A mesma sessão não pode ser usada para validar dois perfis.

## Teste de aceite por etapa

- Infra: consultas autenticadas mostram tabelas, colunas, FKs, índices, RLS e policies.
- Segurança: A não lê, altera ou baixa recursos de B; B também não acessa A.
- Núcleo: Lead → cliente → contrato → serviço → projeto → tarefa → agenda persiste após reload e novo login.
- GED: arquivo privado persiste, link assinado expira e usuário sem escopo recebe bloqueio.
- Financeiro: competência segregada por serviço/obra; PDF vem do banco; e-mail só muda para enviado após confirmação do provedor.
- Release: lint/typecheck/build/testes/E2E sem P0/P1.

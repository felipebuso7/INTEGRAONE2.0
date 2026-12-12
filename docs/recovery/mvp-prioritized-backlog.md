# MVP Prioritized Backlog — linha de recuperação

Data: 2026-11-28  
Regra: escopo congelado; este backlog organiza correções e validações, não autoriza novas features.

## P0 — antes de qualquer homologação formal

| ID | Item | Critério de aceite |
|---|---|---|
| REC-P0-01 | Confirmar projeto Supabase e conexão PostgreSQL segura | `db:status` e `db:verify` executam sem bloquear e sem expor segredo |
| REC-P0-02 | Reconciliar migration 061 | checksum/histórico coerentes; nenhuma alteração destrutiva |
| REC-P0-03 | Aplicar/verificar 062–065 | tabelas, colunas, FKs, índices, RLS e policies confirmados no remoto |
| REC-P0-04 | Testar isolamento real | dois tenants e usuários independentes não leem/editam/arquivam/baixam dados cruzados |
| REC-P0-05 | Confirmar Storage privado | upload, leitura autorizada, bloqueio cruzado e expiração de URL comprovados |
| REC-P0-06 | Fechar decisão de ambiente | destino, domínio, HTTPS, variáveis, backup e rollback registrados |

## P1 — núcleo do MVP

| ID | Item | Critério de aceite |
|---|---|---|
| REC-P1-01 | Login/sessão/logout/refresh | login leva ao Dashboard, sessão persiste, logout bloqueia retorno e erros são claros |
| REC-P1-02 | Lead | CRUD, pesquisa, filtros, follow-up, arquivamento e persistência |
| REC-P1-03 | Conversão Lead → Cliente | idempotente, histórico preservado, cliente persistido e utilizável |
| REC-P1-04 | Cliente → Contrato → Serviço | cliente elegível, itens do catálogo, snapshot monetário, total correto e reload |
| REC-P1-05 | Norma modelo | fases, requisitos, itens, obrigatoriedade, ordem e arquivamento |
| REC-P1-06 | Norma → Implantação | cópia versionada, vínculo cliente/contrato/serviço, progresso inicial e tarefas |
| REC-P1-07 | Tarefas/documentos/agenda | responsável, prazo, evidência, aprovação/rejeição e rito persistidos |
| REC-P1-08 | Progresso | cálculo no backend, sem itens arquivados, consistente por fase e geral |
| REC-P1-09 | E2E crítico | suíte sem falhas conhecidas e sem testes desabilitados artificialmente |

## P2 — somente depois do núcleo aprovado

- GED avançado e portal completo.
- Treinamento e integração ao BM.
- Alocação, apontamentos, ocorrências e créditos.
- Medições, BM, PDF e prévia de e-mail.
- Dashboards executivos e indicadores cruzados.
- Observabilidade ampliada, rate limiting distribuído e automações.

## P3 — fora da recuperação imediata

- Integração automática com Mega/Harpix.
- IA para auditoria ou sugestões.
- Nota fiscal, contas a receber e conciliação bancária.
- Multi-região, isolamento dedicado enterprise e redesign amplo.

## Ordem de execução

1. Infraestrutura remota e migrations.
2. RLS, Storage e duas identidades de tenant.
3. Login/sessão e AppShell.
4. CRM e conversão.
5. Clientes, catálogo, contrato e serviço.
6. Norma modelo e implantação versionada.
7. Tarefas, documentos, agenda e progresso.
8. Regressão E2E e homologação humana.
9. Decisão formal sobre módulos além do MVP.

## Regra de não avanço

Nenhum item P2/P3 deve ser iniciado enquanto houver P0 ou P1 aberto no fluxo vertical mínimo. Mocks, SQLite, bypass de RLS, credencial administrativa no frontend e sucesso simulado continuam proibidos.

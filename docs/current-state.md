# Estado atual verificável — Integral One V2

Atualizado em 2026-11-19. Este é o status operacional atual; documentos anteriores permanecem históricos.

## Evidências executadas

- `npm run env:check`: Supabase URL, projeto, chave anônima e credenciais E2E configurados; `DATABASE_URL`, `psql`, `pg_isready` e Supabase CLI ausentes.
- `npm run db:status` / `npm run db:verify`: REST conectado, mas não confirma catálogo de policies/RLS/Storage.
- Migrations 022–028 retornam tabelas acessíveis onde consultáveis; o histórico de aplicação não é exposto pelo runner.
- Migrations 029 e 032: as quatro tabelas operacionais continuam ausentes remotamente.
- Migration 033: tabelas de projeto são acessíveis, mas o fluxo remoto de projetos/equipe já falhou com HTTP 503 por função de auditoria incompatível; 035 existe localmente, sem confirmação remota.
- Storage `integralone-documents`: não verificável pelo endpoint REST anônimo; isso não é prova de bucket privado nem de RLS correto.
- `npm test`: 82 aprovados, sem testes ignorados. Isso comprova a suíte local, não substitui a validação E2E remota com identidades independentes.
- `npm run lint`, `npm run typecheck` e `npm run build`: aprovados.

## Estado por área

| Área | Estado real |
|---|---|
| Login/sessão/logout | Implementado localmente; autenticação real de teste funciona, mas regressão completa por perfil não está aprovada. |
| Tenants/RLS/Storage | P0 de validação: isolamento bilateral e catálogo autenticado não confirmados. |
| Perfis independentes | P1 pendente: faltam identidades remotas independentes para todos os perfis exigidos. |
| CRM/clientes/contratos/LPU | Implementados e cobertos por testes locais/E2E parciais; não aprovados bilateralmente. |
| Projetos/tarefas/agenda | P1 bloqueado por migration/auditoria remota e HTTP 503 histórico. |
| GED/Portal | Código e testes existem; Storage, RLS e perfis de cliente não estão confirmados remotamente. |
| Operação não ISO | P1 bloqueado: tabelas 029/032 ausentes remotamente. |
| Medições/boletins | Persistência básica local existe; fluxo remoto completo não aprovado. |
| PDF/e-mail | Não há evidência suficiente de implementação e entrega real. |
| Deploy | Não há evidência de ambiente de homologação publicado e validado nesta execução. |

## Conclusão

O produto está em homologação técnica parcial, não em condição de fechamento ou go-live. A principal causa restante é infraestrutura/credencial remota, não ausência de todos os módulos locais.

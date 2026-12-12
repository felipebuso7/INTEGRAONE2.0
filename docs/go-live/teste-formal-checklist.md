# Checklist de homologação formal

**Data:** 2026-11-26  
**Ambiente:** local `http://localhost:3000` + Supabase configurado por REST  
**Regra:** nenhum item é aprovado apenas por compilação ou teste estrutural.

| Fluxo | Resultado atual | Evidência | Observação |
|---|---|---|---|
| Login, sessão e logout | Corrigido localmente / navegador parcial | `npm test` e smoke local; E2E administrativo instável | Repetir com usuários homologatórios estáveis |
| Dashboard | Não testado formalmente | Não há execução E2E aprovada específica nesta rodada | Exige sessão autenticada e dados reais |
| CRM, lead e cliente | Não testado formalmente | E2E dedicado existente, não executado nesta rodada | Reexecutar com fixtures isoladas |
| Contratos e serviços | Não testado formalmente | E2Es dedicados existentes | Pendente regressão ponta a ponta |
| Norma e implantação ISO | Reprovado | E2E retorna HTTP 400: coluna `standard_items.depends_on_item_id` ausente no schema cache | Migration 065 não confirmada remotamente |
| Tarefas e Agenda | Não testado formalmente | Cobertura estrutural local | E2E completo depende da base ISO e sessão |
| GED e Portal | Não testado formalmente | Testes estruturais locais | Storage privado não homologado remotamente |
| Treinamento e alocação | Não testado formalmente | Testes estruturais locais | Falta jornada autenticada de homologação |
| Medições, BM, PDF e prévia de e-mail | Não testado formalmente | Testes estruturais locais | Não declarar fechamento financeiro aprovado |
| Segurança, RLS e Storage | Bloqueado externamente | `db:verify` sem `DATABASE_URL`; E2E administrativo parcial | Requer conexão administrativa e fixtures de dois tenants |

## Execuções realizadas

- `npm test`: 118 aprovados, 0 reprovados.
- `npm run lint`: aprovado.
- `npm run typecheck`: aprovado.
- `npm run build`: aprovado.
- `npm run db:status`: migration 061 divergente; 062–063 ausentes/não confirmadas; 064–065 não verificáveis.
- `npm run db:verify`: bloqueado por ausência de `DATABASE_URL`.
- E2E administrativo: isolamento entre tenants aprovado no primeiro cenário; cenário de desativação de usuário ainda reprovado.
- E2E ISO: reprovado pela coluna remota ausente.


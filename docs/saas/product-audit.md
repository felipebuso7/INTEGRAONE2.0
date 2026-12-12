# Integral One — Auditoria do produto SaaS

**Data:** 2026-11-29  
**Escopo:** código local, migrations locais, scripts, documentação e validações disponíveis no ambiente atual.  
**Limite:** o histórico remoto de migrations, RLS efetivo e Storage não foram considerados plenamente confirmados porque o ambiente não possui `DATABASE_URL`, `psql` ou Supabase CLI. O REST respondeu, mas não prova DDL nem isolamento bilateral.

## Estado executivo

O Integral One possui uma base funcional ampla para o MVP: autenticação, tenant, CRM, contratos, catálogo de serviços, projetos, Agenda, normas/implantações ISO, GED, Portal, treinamentos, alocações, medições e BM estão representados no código, em migrations e em testes. A aplicação local passa lint, typecheck, build e 122 testes automatizados.

O produto ainda não está comprovado como SaaS comercial pronto para produção. O principal risco não é ausência de telas, e sim a distância entre o que está versionado localmente e o que está comprovadamente aplicado e protegido no Supabase remoto.

## Classificação por domínio

| Domínio | Estado real | Evidência | Risco comercial |
|---|---|---|---|
| Autenticação e sessão | funcional localmente | `src/server.js`, `tests/initialization.test.mjs`, login real no teste | Alto se ambiente publicado divergir |
| Tenants e perfis | parcialmente validado | migrations 001, 005, 008, 031; testes de segregação | P0 até teste remoto bilateral |
| CRM e leads | persistido e funcional localmente | migrations 002–004, 038, 041; testes CRM/E2E | Médio |
| Clientes e contatos | persistido e funcional localmente | migration 004 e testes de clientes | Médio |
| Serviços/LPU | persistido e funcional localmente | migrations 007, 019, 028–032; testes LPU | Médio |
| Contratos | persistido e funcional localmente | migrations 017, 045, 060; testes de contrato | Alto se migration remota divergir |
| Projetos e tarefas | persistido e funcional localmente | migrations 014, 033, 035; testes de projetos | Médio |
| Agenda e ritos | parcialmente funcional/validado localmente | migrations 022, 036, 057–059; E2E de Agenda | Alto por recorrência, fusos e escopo |
| Normas modelo | persistido e funcional localmente | migrations 013, 043, 053, 065, 067; testes de normas | Alto: 065–074 não estão confirmadas remotamente |
| Implantações ISO | persistido e funcional localmente | migrations 016, 043, 052, 054–056, 062–073; E2E local | P0 até snapshot/RLS remoto confirmados |
| GED/Storage | parcialmente validado | migrations 023, 026, 034, 072; testes estruturais | P0 sem teste real de upload/download entre tenants |
| Portal | funcional localmente, remoto pendente | migrations 024, 026, 055; testes de Portal | Alto |
| Treinamentos | persistido e funcional localmente | migrations 020, 044, 048, 049, 061; testes | Alto para fechamento financeiro |
| Alocações/apontamentos | persistido e funcional localmente | migrations 021, 042, 050, 051; testes | Alto para ajustes e BM |
| Medições/BM | persistido e funcional localmente | migrations 025, 040, 049, 051; testes | P0 se total/competência não for conciliado em produção |
| Dashboard | parcialmente funcional | `src/dashboard.js`, `dashboard-metrics-ui.js`, testes de métricas | Médio: depende dos endpoints e filtros reais |
| UX/UI | funcional com manutenção estrutural pendente | `src/design-system.js`, `src/components/ui`, E2E geométrico | Médio |
| Deploy/observabilidade | bloqueado externamente | `package.json`, `.env.local`, ausência de alvo de deploy | P0 para publicação |

## Fluxo vertical do MVP

O fluxo está representado no código e em testes:

`Lead → Cliente → Contrato → Serviço → Projeto/Implantação → Tarefas → Documentos → Agenda → Medição → BM`

Há evidência automatizada e local para os trechos principais. Não há evidência suficiente, neste ambiente, para afirmar o fluxo inteiro em produção com dois tenants reais e Storage remoto.

## Dez maiores causas que impedem o sistema de ser comercial

1. Histórico remoto de migrations não confiável; a fonte REST é limitada.
2. `DATABASE_URL` ausente, sem `psql` e sem Supabase CLI para aplicação/inspeção privilegiada.
3. Migrations 061–074 divergentes, ausentes ou não verificáveis; a 065 já foi identificada como crítica para `standard_items`.
4. RLS e Storage ainda não foram aprovados por operações negativas reais em sessões independentes no ambiente remoto.
5. Não existe destino/comando oficial de deploy configurado no projeto local.
6. Não há confirmação de correspondência entre commit/aplicação local e versão publicada.
7. Variáveis de produção, domínio, HTTPS, CORS, logs e rollback não estão formalmente configurados neste checkout.
8. O E2E depende de fixtures e estabilidade do Supabase; uma suíte verde local não substitui UAT remoto.
9. Há múltiplas camadas de scripts de navegação/UI que exigem governança para evitar regressões e nomenclaturas concorrentes.
10. Não há evidência consolidada de backup/restauração e reconciliação financeira em dados produtivos.

## Recomendação

Não liberar produção ainda. A sequência correta é: acesso PostgreSQL privilegiado → reconciliar migrations → validar RLS/Storage bilateralmente → definir alvo de deploy/rollback → executar smoke/UAT remoto → só então publicar.

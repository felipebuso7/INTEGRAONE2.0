# Integral One — Matriz de gaps SaaS

**Data:** 2026-11-29

| Gap | Área | Estado | Severidade | Evidência | Correção/aceite |
|---|---|---|---|---|---|
| Aplicação remota de migrations | Banco | bloqueado externamente | P0 | `npm run db:status`; `DATABASE_URL` ausente | Disponibilizar conexão PostgreSQL privilegiada; confirmar checksum e schema |
| Migration 065 e dependências ISO | ISO | não confirmada remotamente | P0 | migrations 065–074 locais; coluna `depends_on_item_id` já exigiu reparo local | Aplicar de forma transacional e consultar coluna/FK/índice remotamente |
| RLS bilateral | Segurança | não comprovado | P0 | testes estruturais passam, mas REST anon não prova RLS | Dois tenants, sessões independentes, leitura/escrita/download positivos e negativos |
| Storage privado | GED/Portal | parcialmente validado | P0 | policies declaradas em 034/072; sem teste remoto privilegiado | Upload/download autorizado, URL expirada e acesso cruzado negado |
| Deploy oficial | Operação | ausente | P0 | `package.json` não possui script de deploy nem destino configurado | Definir provedor, projeto, domínio, variáveis, rollback e smoke test |
| Produção e homologação segregadas | Ambiente | não comprovado | P0 | somente `.env.local` identificado | Projetos/URLs distintos e dados controlados separados |
| Contrato → serviço → implantação ISO | Comercial/ISO | funcional localmente | P1 | migrations 052/054/069; E2E de standards | Repetir em Supabase remoto com idempotência e duplicidade negativa |
| Tarefas → Agenda | Operação | funcional localmente | P1 | migrations 057–059; testes de Agenda | Confirmar fuso, recorrência, escopo e persistência remota |
| Treinamento → medição → BM | Financeiro | funcional localmente | P1 | migrations 044/049; testes de treinamento/BM | Validar documentos obrigatórios e totais no banco remoto |
| Alocação → apontamento → ajuste → BM | Financeiro | funcional localmente | P1 | migrations 042/050/051; testes de alocação | Validar crédito/desconto, aprovação e competência em cenário remoto |
| Dashboard | Indicadores | parcialmente funcional | P1 | endpoints e scripts de métricas; testes locais | Comparar origem, escopo e números após alterações reais |
| Estados de erro/loading/vazio | UX | parcialmente funcional | P2 | componentes espalhados em vários scripts | Consolidar componentes e testar rede lenta/401/403/500/503 |
| Navegação e nomenclatura | UX | funcional com risco de regressão | P2 | múltiplos normalizadores em `src/server.js`, `global-navigation.js`, `ux-foundation.js` | Manter uma fonte canônica de menu e um teste de nomenclatura |
| Observabilidade | Operação | ausente/parcial | P1 | não há configuração formal de logs/alertas | Definir logs estruturados, healthcheck, erros e métricas de uso |
| Backup e rollback | Operação | não comprovado | P0 | nenhum procedimento executado neste ambiente | Testar backup/restauração e rollback de aplicação/migration |

## Critério de fechamento

Um gap P0 só pode ser encerrado com evidência no ambiente alvo. Build, lint e testes locais não encerram gaps de banco, RLS, Storage, deploy ou backup.

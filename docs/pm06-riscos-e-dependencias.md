# PMO 06 — Riscos e dependências

**Data:** 2026-11-20  
**Status:** riscos priorizados para decisão de governança.

| Risco/dependência | Evidência | Severidade | Mitigação | Dono sugerido |
|---|---|---:|---|---|
| Migrations remotas pendentes | `npm run db:status` lista 029/032/036/038/040/042–054/056–058 | Crítica | aplicar por PostgreSQL/SQL Editor autenticado, registrar checksum | Infra/DB |
| RLS/Storage sem prova autenticada | REST anônimo não confirma policies/Storage | Crítica | sessões por perfil, testes diretos e links expirados | Segurança/DB |
| Tenant A/B iguais | `phase-6c-independent.test.mjs` | Crítica | criar orgs e usuários independentes | QA/Infra |
| Função de auditoria remota desatualizada | E2E com HTTP 400 `Evento de auditoria inválido.` | Alta | aplicar migration 046 e reexecutar | DB |
| Dependência de provedor de e-mail | envio real não configurado/validado | Alta | homologar provider ou manter estado “pronto para envio” | Financeiro/Infra |
| Conflito entre esquema histórico e cadeia nova | várias migrations históricas/compatibilidade | Alta | runner com checksum e reconciliação manual | DB |
| Escopo de perfis novos | assignments precisam existir e ser testados | Alta | fixtures por perfil e customer/project scope | Segurança |
| Dados de homologação podem contaminar produção | cenários Monte e arquivos | Alta | tenant/ambiente dedicado e nomenclatura de fixture | QA |
| PDF pode divergir do BM | geração local ainda não é aceite remoto | Média | comparar dados e renderizar PDF antes do aceite | Financeiro/QA |
| UX pode mascarar erro de backend | scripts client-side têm muitos estados assíncronos | Média | E2E de erro/retry, console sem warnings | Frontend |
| Performance em listas | muitas consultas REST sequenciais | Média | medir p95, paginação e consultas agregadas | Backend |
| Integrações fiscais não especificadas | Mega/Harpix estão como futuro | Média | contrato de integração antes de desenvolvimento | Produto/Financeiro |

## Dependências externas bloqueantes

1. acesso autenticado ao projeto Supabase correto;
2. autorização para aplicar migrations sem destruição;
3. criação de usuários/tenants de homologação;
4. credenciais e endpoint do provedor de e-mail, se o envio for homologado;
5. definição de escopo de integração fiscal.


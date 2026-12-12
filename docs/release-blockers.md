# Release blockers — Integral One V2

> **HISTÓRICO:** a classificação atual está em `docs/04-pendencias-priorizadas.md` e `docs/07-riscos-e-bloqueios.md`.

Nenhuma publicação está autorizada enquanto qualquer item P1 abaixo permanecer aberto.

| ID | Severidade | Bloqueador | Evidência | Ação mínima |
|---|---|---|---|---|
| RB-001 | P1 | RLS e Storage remotos não totalmente confirmados | `db:status`: 026 não verificável; Storage não verificável via REST anônimo | consulta autenticada a `pg_class`, `pg_policies` e Storage; executar testes A/B sem Service Role |
| RB-002 | P1 | Migration 027 não confirmada | `organization_branding_history` ausente | aplicar 027 no Supabase correto e validar branding isolado |
| RB-003 | P1 | Migrations 028 e 029 não confirmadas | tabelas listadas como ausentes no `db:status` | aplicar 028 → 029 e validar persistência/RLS |
| RB-004 | P1 | Perfis exigidos não persistidos | `profile_key` da migration 005 limita-se a admin/manager/commercial/operational/viewer | migration de perfis e usuários de teste independentes |
| RB-005 | P1 | Boletim PDF/e-mail não validado | nenhum endpoint/gerador/provedor encontrado | implementar PDF baseado no banco e integrar provedor real com histórico de entrega |

## Itens que não são mais bloqueadores atuais

- A falha isolada anterior do E2E Portal passou na reexecução dedicada; não foi mascarada e deve ser monitorada na próxima suíte completa.
- lint, typecheck, build e testes automatizados locais estão verdes, com um único skip explícito por credencial ausente.

## Veredito

Não pronto para homologação ampla. O bloqueio é objetivo e concentrado em aplicação/validação remota, perfis independentes e PDF/e-mail real; não há fundamento para declarar aprovação enquanto esses itens permanecerem sem evidência.

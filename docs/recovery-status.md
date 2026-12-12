# Recovery status — Integral One V2

Data: 2026-11-18. Este documento substitui status antigos como referência operacional; relatórios anteriores permanecem históricos.

> **HISTÓRICO:** use `docs/01-estado-real-do-produto.md` e `docs/07-riscos-e-bloqueios.md` para o estado após o rebaseline.

## Estado confirmado nesta recuperação

| Item | Classificação | Evidência atual |
|---|---|---|
| lint, typecheck e build | resolvido | comandos concluídos sem erro |
| testes automatizados | resolvido com ressalva | 78 aprovados, 1 skip por credencial de login real ausente |
| E2E Portal | resolvido nesta reexecução | `portal-real.spec.mjs`: 1/1 aprovado; a falha anterior foi intermitente e deve permanecer monitorada |
| E2E demais módulos | resolvido localmente | última suíte completa: 10/11; falha Portal foi reproduzida como transitória e passou isoladamente |
| migrations 022–025 | parcialmente confirmado | tabelas acessíveis via REST; histórico de aplicação não foi exposto pelo runner |
| migration 026 | pendente de validação | REST não confirma policies/Storage; requer catálogo autenticado |
| migration 027 | pendente de aplicação remota | `organization_branding_history` ausente no `db:status` |
| migration 028 | pendente de aplicação remota | tabelas de operação recorrente ausentes |
| migration 029 | pendente de aplicação remota | tabelas operacionais ausentes |
| RLS/Storage remoto completo | bloqueio externo real | REST anônimo não permite confirmar `relrowsecurity`, policies e bucket/policies completas |
| perfis novos | pendente de migration e credencial | constraint atual aceita apenas papéis legados; não existem sessões independentes para todos os perfis exigidos |
| boletim PDF/e-mail | pendente de código/configuração | não há endpoint/gerador PDF nem provedor transacional configurado |
| SQLite no runtime | resolvido | teste de ausência do adaptador aprovado |

## P0

Nenhum P0 novo foi reproduzido nesta recuperação. Isso não equivale a aprovação de RLS remoto: a confirmação autenticada continua bloqueada.


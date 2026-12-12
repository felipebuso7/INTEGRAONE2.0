# Integral One — Decisões arquiteturais

> **Nota de atualização (2026-11-17):** este documento preserva decisões históricas da fundação. O runtime atual usa Supabase REST/PostgreSQL; referências abaixo a SQLite, ausência de RLS ou stack “em aberto” descrevem somente a etapa histórica e não o caminho de execução atual.

| ID | Decisão | Estado | Justificativa/evidência |
|---|---|---|---|
| ADR-001 | Arquitetura será multi-tenant com autorização em três dimensões: identidade, organização e ação | Recomendada | Exigência central dos documentos de segurança |
| ADR-002 | Banco deve reforçar tenancy com RLS, além da autorização no backend | Recomendada | Defesa em profundidade; ainda não implementada |
| ADR-003 | Contratos de API, entidades, enums e erros devem ser versionados | Recomendada | Evita divergência frontend/backend |
| ADR-004 | Toda operação crítica deve confirmar persistência antes de exibir sucesso | Recomendada | Regra de qualidade e prevenção de falsos positivos |
| ADR-005 | Migrations devem ser versionadas, não destrutivas por padrão e possuir rollback documentado | Recomendada | Requisito de segurança operacional |
| ADR-006 | Desenvolvimento deve ser faseado, começando pela fundação | Confirmada como plano | Pedido da Fase 0 e escopo do produto |
| ADR-007 | Nenhum módulo é considerado funcional por documentação ou existência de tela | Confirmada como critério | Não há aplicação observável e o escopo exige evidência |
| ADR-008 | Stack, provedor de auth, hosting e convenções concretas permanecem em aberto | Não decidido | Não há código ou configuração local para fundamentar escolha |

## Arquitetura alvo preliminar

Camadas: interface web → API/serviços de domínio → autorização/contexto de tenant → PostgreSQL/RLS → storage/fila/notificações. Domínios: identidade, organizações, CRM, clientes/contratos, serviços/LPU, projetos/operação, normas/documentos, portal, financeiro e auditoria.

## Ponto pendente

A escolha tecnológica é uma decisão ainda não confirmada. Antes de criar código, devem ser definidos critérios de custo, equipe, suporte a RLS, testes, observabilidade, deploy e reversibilidade.

## Decisões da Fase 1

- Implementado um servidor HTTP nativo em Node.js 24, sem dependências externas, para manter a execução local reproduzível.
- Implementado SQLite como banco local persistente, usando `node:sqlite`; RLS PostgreSQL não se aplica a esta escolha local.
- Sessões são opacas, persistidas no banco e transportadas por cookie `HttpOnly`, `SameSite=Lax`.
- Senhas usam `scrypt` com salt aleatório; nenhuma senha é persistida em texto puro.
- O tenant ativo é derivado da associação persistida do usuário; `organizationId` recebido pelo cliente é validado contra essa associação.
- Autorização é aplicada no backend por papel e permissão, com auditoria de ações críticas e acessos negados.
- Recuperação de senha foi modelada com token hashado e resposta genérica; envio de e-mail permanece pendente.
- RLS PostgreSQL e E2E de navegador/socket permanecem bloqueios de homologação/produção, não sendo simulados localmente.

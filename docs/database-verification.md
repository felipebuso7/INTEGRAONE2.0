# Verificação de banco, RLS e isolamento

**Data:** 2026-11-25  
**Status:** parcialmente verificada; schema corretivo 059–061 aplicado remotamente, RLS completo ainda não aprovado.

## O que foi executado

- `npm run db:verify`: bloqueado porque `DATABASE_URL` não está configurada.
- REST público: HTTP 200 para consultas limitadas; não fornece catálogo confiável de policies, constraints, índices ou Storage.
- SQL Editor autenticado: migrations 059, 060 e 061 executadas com sucesso e registradas no histórico remoto.
- Suíte local: 106/106; E2E de arquivamento ainda tem bloqueio de restauração no estado visual da navegação.

## O que ainda precisa ser provado com sessões reais

Para cada tabela multi-tenant: `organization_id`, FK composta, índices, RLS habilitado, policies de SELECT/INSERT/UPDATE/arquivamento, além de escopos customer/project/contract/site quando aplicável.

Matriz mínima:

| Cenário | Resultado exigido |
|---|---|
| Tenant A lê A | permitido |
| Tenant B lê B | permitido |
| B lê/edita/ar­quiva A | bloqueado |
| usuário sem associação | bloqueado |
| perfil limitado acessa administração | bloqueado |
| ID alterado na rota/API | bloqueado |
| cliente acessa outro cliente | bloqueado |
| Storage fora do escopo | bloqueado |

Essa matriz não foi declarada aprovada porque faltam PostgreSQL administrativo e identidades A/B independentes.


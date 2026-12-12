# Go-live — status atual

**Data:** 2026-11-26  
**Escopo:** congelamento para homologação; sem novos módulos ou redesign amplo.  
**Ambiente:** aplicação local em `http://localhost:3000`; Supabase acessível por REST.

## Resumo executivo

O código local compila e os testes automatizados estão estruturalmente fortes, mas o produto ainda não está liberado para homologação formal nem produção. O motivo é objetivo: o schema remoto não pode ser confirmado com segurança porque não há `DATABASE_URL`, e a autenticação E2E atualmente configurada retorna HTTP 401.

## Estado por área

| Área | Estado | Evidência |
|---|---|---|
| Build | Aprovado | `npm run build` — `build completed` |
| Lint | Aprovado | `npm run lint` — 66 arquivos |
| Typecheck | Aprovado | `npm run typecheck` — 96 arquivos |
| Testes locais | Aprovado após correção | `npm test` — 118/118; expectativa obsoleta de 64 corrigida para invariantes de inventário |
| Fluxo ISO em código | Aprovado estruturalmente | testes de normas/implantações: modelo, snapshot, fases, tarefas e progresso |
| Migrations locais | Atenção | 65 migrations; sem duplicidades destrutivas |
| Histórico remoto | Bloqueado | `061` com divergência; `062–063` não confirmadas; `064–065` não verificáveis |
| Schema/RLS remoto | Bloqueado | `db:verify`: `DATABASE_URL` ausente; REST anônimo não prova DDL/RLS |
| Login E2E | Bloqueado | credencial configurada retorna HTTP 401 |
| Storage | Não homologado | depende de sessão e validação remota autorizada |

## Decisão de release

**Não liberar para homologação formal ainda.** O código está apto para a próxima rodada de infraestrutura e credenciais, não para declarar ambiente pronto.

## Correção executada nesta etapa

- Corrigido o teste de pipeline que usava contagem fixa de 64 migrations; agora valida sequência, versão final, duplicidade e destrutividade sem congelar a quantidade.
- Não foi aplicada migration remota nem alterado dado de negócio.
- O escopo foi congelado: somente P0/P1, regressões e infraestrutura permanecem autorizados.

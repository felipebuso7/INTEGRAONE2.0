# Go-live — backlog de bloqueios

**Data:** 2026-11-26  
**Regra:** nenhum item é considerado resolvido apenas por existir no código local.

## P0 — impede segurança ou execução

| ID | Bloqueio | Evidência | Ação de saída |
|---|---|---|---|
| P0-01 | Schema remoto, RLS e policies não verificáveis | `npm run db:verify` bloqueado sem `DATABASE_URL` | Configurar `DATABASE_URL` administrativa do projeto correto e executar `db:verify` |
| P0-02 | Histórico de migrations inconsistente | `db:status`: `061` divergente; `062–063` ausentes/não confirmadas; `064–065` não verificáveis | Reconciliar checksum e aplicar/confirmar somente migrations pendentes, sem DROP |
| P0-03 | Homologação autenticada indisponível | login E2E retorna HTTP 401 | Renovar usuários/senhas E2E e confirmar acesso aos tenants de homologação |

## P1 — impede homologação formal

| ID | Item | Situação |
|---|---|---|
| P1-01 | Teste de navegador por perfil e tenant | Não aprovado enquanto E2E não autenticar |
| P1-02 | RLS bilateral, Storage privado e acesso por ID alterado | Não aprovado sem sessão autorizada e schema remoto verificável |
| P1-03 | Aplicação automática da norma ao contrato | Cobertura estrutural aprovada; confirmação operacional remota pendente |
| P1-04 | Regressão visual/console do primeiro carregamento autenticado | Não aprovada no ambiente atual por falta de login válido |

## P2 — impede operação importante

| ID | Item | Situação |
|---|---|---|
| P2-01 | Validar jornadas de cliente, consultor e administrador no navegador | Pendente de credenciais |
| P2-02 | Confirmar Storage e downloads autorizados | Pendente de sessão/schema |
| P2-03 | Revalidar agenda/dashboard após dados reais | Pendente de E2E autenticado |

## P3 — pós-go-live

- Consolidar duplicidades históricas de scripts/estilos sem alterar comportamento durante a estabilização.
- Disponibilizar observabilidade e catálogo central de rotas.
- Formalizar pipeline CI/CD e rollback.

## Fora do escopo congelado

Novos módulos, redesign amplo, integrações fiscais novas, automações não necessárias à homologação e qualquer alteração destrutiva de dados.

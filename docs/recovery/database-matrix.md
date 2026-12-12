# Database Matrix — Integral One 2.0

Data: 2026-11-28  
Fonte: migrations locais, scripts de status e documentação; catálogo remoto completo não verificável nesta execução.

| Área | Migrations locais relacionadas | Entidades/objetos esperados | Estado atual |
|---|---|---|---|
| Fundação/tenancy | 001–012 | organizações, membros, perfis, auditoria, guards | Histórico local/remoto disponível até 060 conforme `db:status`; catálogo completo não validado |
| CRM/clientes | 002–006, 015, 038, 041 | leads, atividades, customers, contatos, conversão, arquivo | Código e testes locais; RLS remoto não confirmado |
| Catálogo/contratos | 007, 017, 030, 045, 060 | categorias, serviços, contratos, itens, snapshots e condições | Código e testes locais; confirmação remota pendente |
| Projetos/tarefas | 014, 033, 035 | projetos, equipes, tarefas, dependências, histórico | Código e testes locais; schema/auditoria remotos pendentes |
| Normas | 013, 016, 018, 043, 053, 065 | standards, fases/nodes, requisitos, snapshots e campos administrativos | 065 não verificável; 061 checksum divergente |
| Agenda/ritos | 022, 036, 057–059 | agendas, eventos, participantes, ritos, histórico e vínculos | Código local; RLS/policies e versão final remota não confirmados |
| Documentos/portal | 023–026, 034, 055 | documents, versions, portal members/access, Storage policies | Storage e policies privadas não confirmados |
| Serviços operacionais | 019–021, 028–029, 032, 047–051 | modelos, execuções, treinamentos, alocações, apontamentos e ajustes | Evolução além do MVP; confirmação remota pendente |
| Medições/BM | 025, 040, 042, 049, 051 | competências, lançamentos, ajustes, boletins e histórico | Código/testes locais; fechamento remoto não aprovado |

## Migrations

- Localizadas: 65 migrations PostgreSQL numeradas.
- `001–060`: classificadas pelo `db:status` como `APLICADA_CONFIRMADA` no histórico disponível.
- `061`: `DIVERGENCIA_CHECKSUM`.
- `062–063`: `AUSENTE_OU_NAO_CONFIRMADA`.
- `064–065`: `NAO_VERIFICAVEL`.
- `db:verify`: bloqueado por ausência de `DATABASE_URL`; não foram aplicadas migrations nesta inspeção.

## Integridade que precisa de confirmação remota

- `organization_id`/tenant em todas as tabelas de negócio.
- FKs entre cliente, contrato, serviço, projeto, norma, implantação, tarefa, documento e evento.
- constraints de status, datas e valores monetários.
- índices por tenant e chaves compostas.
- RLS habilitado e policies de SELECT/INSERT/UPDATE/DELETE/archive.
- bucket privado, policies de Storage e URLs assinadas.
- histórico de migrations e checksums.

## Defeitos ou bloqueios classificados

| Prioridade | Reprodução | Causa provável | Impacto | Correção necessária | Dependência |
|---|---|---|---|---|---|
| P0 | `npm run db:verify` | `DATABASE_URL` ausente; CLI/psql ausentes | Schema remoto, RLS e Storage não aprováveis | Configurar conexão administrativa segura, executar verify sem imprimir segredo | Acesso ao Supabase correto |
| P0 | `npm run db:status` | checksum de 061 divergente | Runner bloqueia aplicação para evitar drift | Reconciliar checksum/histórico sem sobrescrever aplicação real | DBA/projeto remoto |
| P0 | tentar confirmar 062–065 | histórico/tabelas não confirmáveis | implantação/progresso/rastreabilidade podem divergir | aplicar/verificar em homologação e registrar resultado | `DATABASE_URL` |
| P1 | teste bilateral Tenant A/B | identidades independentes não comprovadas | risco de isolamento não demonstrado | criar fixtures/usuários de homologação e testar SQL/API/Storage | acesso Auth/Supabase |

# Integral One — Arquitetura alvo do SaaS

**Data:** 2026-11-29

## Princípios

- PostgreSQL/Supabase é a fonte de verdade; o frontend não calcula totais oficiais.
- Todo dado de negócio possui `organization_id`/`tenant_id` derivado da sessão, nunca confiado do payload.
- Modelos reutilizáveis são separados de execuções versionadas.
- Arquivamento preserva histórico; não há exclusão destrutiva de entidades utilizadas.
- RLS e autorização de endpoint são camadas complementares.
- Storage é privado, com caminho e policy limitados ao tenant/cliente.
- Toda mudança de status relevante gera histórico e possui transições explícitas.

## Camadas

1. **Identidade:** Supabase Auth, sessão, associação usuário-organização, perfil e permissões.
2. **Contexto:** organização ativa, escopo por cliente/projeto/contrato/obra e guards de endpoint.
3. **Domínio comercial:** lead, atividade, cliente, contato, serviço/LPU, contrato e itens contratados.
4. **Domínio operacional:** projeto, tarefa, Agenda, rito, treinamento, alocação, apontamento e ocorrência.
5. **Domínio ISO:** norma, versão, fases, itens, papéis, implantação snapshot, respostas, documentos, evidências, aprovações, auditoria e planos de ação.
6. **Financeiro operacional:** competência, medição, ajustes, crédito/desconto, BM, PDF e preparação de envio.
7. **Experiência:** AppShell, dashboards por perfil, Portal do cliente, estados de carregamento e trilha de auditoria.

## Fluxo canônico

`Lead → Cliente → Contrato → Serviço → Projeto/Implantação → Tarefas → Documentos → Agenda → Medição → BM`

Para ISO:

`Serviço ISO → Norma modelo/versão → Implantação snapshot → Papéis → Tarefas/Requisitos → Documentos/Evidências → Agenda/Ritos → Aprovações → Progresso → Auditoria`

## Regras de integração

- Contrato só referencia serviços existentes e permitidos no mesmo tenant.
- Serviço ISO precisa referenciar uma norma/versão válida.
- Aplicação da norma é idempotente e copia estrutura; alteração futura do modelo não modifica implantação iniciada.
- Tarefa com prazo pode gerar evento de Agenda sem duplicidade.
- Serviço operacional só pode gerar medição quando critérios de encerramento e documentos obrigatórios forem atendidos.
- Totais de contrato, medição e BM são calculados/validados no backend em transação.
- Dashboard e Portal consultam endpoints autorizados; não mantêm números fixos.

## Governança técnica necessária

- Uma única cadeia oficial de migrations com checksum, status remoto e verificação pós-aplicação.
- Um alvo explícito para homologação e um para produção.
- Pipeline com lint, typecheck, build, testes unitários, integração, E2E remoto, smoke e rollback.
- Proibição de mocks/fallbacks em runtime.
- Registro de evidências de RLS, Storage, backup, deploy e UAT.
- Monitoramento de erros, latência, falhas de Auth, Supabase e filas/integrações.

## Decisões pendentes para produção

1. projeto Supabase e ambiente de produção oficialmente confirmados;
2. acesso PostgreSQL privilegiado para migrations e auditoria;
3. provedor/destino de deploy e domínio;
4. valores de produção para Auth redirect, CORS e secrets;
5. política de backup, retenção e rollback;
6. responsável pelo aceite operacional e financeiro.

# Go-live — plano das próximas 2 semanas

**Data-base:** 2026-11-26  
**Janela de homologação:** até 2026-12-10.  
**Objetivo:** retirar P0/P1 sem ampliar escopo.

## Dia 1 — acesso e identificação

- Confirmar project ref, ambiente e proprietário do Supabase.
- Configurar `DATABASE_URL` em segredo local/CI; não registrar valor em logs.
- Renovar usuários E2E e registrar perfis/tenants de teste.
- Critério: login E2E válido e conexão PostgreSQL administrativa confirmada.

## Dias 2–3 — migrations e schema

- Executar `db:status`, reconciliar checksum 061.
- Aplicar/confirmar 062–065 usando o runner PostgreSQL.
- Executar `db:verify` e conferir tabelas, FKs, índices, RLS e policies.
- Critério: histórico remoto com checksum e `status=applied`; nenhum item `NAO_VERIFICAVEL`.

## Dias 4–6 — segurança e autenticação

- Validar login, refresh, logout e sessão expirada.
- Testar dois tenants, dois clientes e acesso por ID alterado.
- Validar Storage privado e download autorizado.
- Critério: isolamento bilateral e respostas 401/403/404 coerentes.

## Dias 7–9 — fluxo ISO

- Administrador cria modelo e itens.
- Contrato com serviço ISO cria implantação versionada e cinco fases.
- Consultor atribui responsável/prazo; cliente responde e envia evidência.
- Validar aprovação, rejeição, reenvio, progresso persistido, Portal e Agenda.
- Critério: fluxo completo após reload, sem dados fixos.

## Dias 10–12 — regressão controlada

- CRM, contratos, serviço/LPU, dashboard e primeiro carregamento.
- Executar `lint`, `typecheck`, `build`, `npm test` e E2E.
- Corrigir apenas defeitos reproduzidos.

## Dias 13–14 — decisão de homologação

- Reexecutar matriz de aceite.
- Registrar evidências, pendências e riscos.
- Só aprovar homologação se P0/P1 estiverem zerados.

## Não será feito

Novas funcionalidades, redesign, integrações fiscais, expansão de módulos operacionais e alterações destrutivas.

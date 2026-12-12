# PMO 07 — Critérios de go-live

**Data:** 2026-11-20  
**Status atual:** não aprovado; critérios abaixo são portões objetivos.

## Portões obrigatórios

### 1. Banco e infraestrutura

- migrations 001–058 aplicadas no projeto Supabase correto, com histórico/checksum;
- nenhuma migration declarada por inferência de HTTP 200;
- Storage privado criado, policies confirmadas e links assinados testados;
- backup/rollback e responsável definidos.

### 2. Segurança

- Administrador, Comercial, Financeiro, Consultor, Auditor, Gestor, Operacional e Cliente com identidades independentes;
- Tenant A e Tenant B distintos;
- leitura, edição, arquivamento e acesso por ID alterado bloqueados entre tenants;
- cliente limitado ao próprio customer/projeto/contrato;
- auditor somente leitura;
- permissões verificadas no endpoint e RLS, não só no menu.

### 3. Jornadas de negócio

- Lead → Cliente → Contrato → Serviço persistido;
- Norma modelo → implantação versionada → resposta/documento → aprovação → progresso;
- treinamento/alocação → apontamento/ocorrência → medição → BM;
- BM → PDF confirmado;
- e-mail somente como enviado após confirmação real do provedor; sem provedor, estado explícito “pronto para envio”.

### 4. Qualidade técnica

- lint, typecheck, build e suíte unitária/integrada aprovados;
- E2E sem teste ignorado por configuração corrigível;
- axe sem violações críticas/sérias nas rotas principais;
- console sem erros/warnings de hidratação;
- desktop, tablet e celular sem overflow horizontal;
- performance medida nas telas críticas.

### 5. Operação e suporte

- estados loading/vazio/erro/sucesso em cada processo;
- requestId e logs suficientes para diagnosticar falhas;
- runbook de migration, suporte, rollback e incidentes;
- matriz de responsáveis e aceite executivo registrados;
- dados de demonstração separados do ambiente produtivo.

## Critérios de bloqueio imediato

Não publicar com: migration pendente; RLS/Storage não confirmado; acesso cruzado; HTTP 503; mock/fallback; rota sem persistência; PDF/e-mail não validado; P0/P1 aberto; ou falha E2E corrigível.

## Estado atual

O projeto não passa os portões 1, 2 e 3 remotamente. Localmente, lint/typecheck/build passam e 105/106 testes da suíte passam; isso não substitui homologação autenticada.


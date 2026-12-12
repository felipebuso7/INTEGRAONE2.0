# Integral One — Pendências para entrada em produção

**Data da consolidação:** 2026-11-25  
**Base:** código, migrations PostgreSQL 001–061, scripts de banco, testes locais, E2E e aplicação autenticada das migrations 059–061 no Supabase confirmado.  
**Status:** não aprovado para produção.

## 1. Resumo executivo

O produto tem código e cobertura local para CRM, clientes, contratos, LPU, projetos, Agenda, normas, implantação ISO, Portal, treinamentos, alocações, medições e BM. Isso não equivale a homologação de produção.

Os bloqueios atuais são principalmente de ambiente e prova operacional:

1. a cadeia completa de migrations ainda não foi reconfirmada pelo runner; 059–061 foram aplicadas e confirmadas manualmente no SQL Editor autenticado;
2. RLS, Storage e policies não foram validados com sessões reais;
3. os fixtures A/B usam o mesmo `organization_id`, portanto o isolamento bilateral não foi provado;
4. a suíte unitária local está em 106/106; ainda existe falha E2E no fluxo visual de restauração de lead;
5. PDF remoto, provedor de e-mail e jornadas completas ainda dependem de homologação real.

## 2. O que está confirmado agora

| Área | Evidência | Situação |
|---|---|---|
| Inventário | `npm run db:inventory` | 61 migrations, versões 001–061, sem versões duplicadas e sem operações destrutivas detectadas |
| Pipeline | `scripts/db-migrate.mjs`, `db-status`, `db-verify`, `db-repair` | runner versionado e com checksum; aplicação depende de `DATABASE_URL` |
| Qualidade local | `npm run lint`, `npm run typecheck`, `npm run build` | aprovados na última execução |
| Testes locais | `npm test` | 106 aprovados em 106 |
| E2E pendente | `tests/e2e/contracts-archive-integrity.spec.mjs` | restauração não é localizada após recarregar/navegar; captura mostra painel de primeiro acesso sobre Dashboard |
| Supabase | `npm run db:status` | histórico remoto HTTP 404 e várias estruturas ausentes/não confirmadas |
| Segurança remota | `db:verify` | não executada: falta PostgreSQL administrativo |

## 3. Bloqueadores P0 — resolver antes de qualquer go-live

### P0.1 Acesso administrativo ao banco

**Problema:** `DATABASE_URL` não está configurada; `psql`, `pg_isready` e Supabase CLI não estão disponíveis. REST anônimo não aplica DDL nem prova RLS.

**Intervenção necessária:**

- confirmar o projeto Supabase de homologação/produção;
- fornecer `DATABASE_URL` PostgreSQL administrativa em cofre/ambiente seguro, sem colocar segredo no repositório;
- instalar/autenticar Supabase CLI ou garantir acesso PostgreSQL direto;
- executar, nesta ordem:

```powershell
npm run env:check
npm run db:inventory
npm run db:status
npm run db:apply
npm run db:verify
```

**Aceite:** histórico `integralone_migration_history` com 001–058 em `applied`, checksum coincidente, tabelas/constraints/FKs/índices/RLS/policies confirmados.

### P0.2 Reconciliação das migrations

**Problema:** `db:status` não confirma a cadeia remota, incluindo migrations posteriores de catálogo, contratos, perfis, normas, Portal, execução, Agenda, treinamentos, alocações, medições e BM.

**Intervenção necessária:** aplicar a cadeia pelo runner. Se uma migration falhar, preservar o status `failed`, corrigir a causa na origem ou criar migration corretiva não destrutiva e repetir. Não editar histórico manualmente.

**Aceite:** nenhuma migration pendente, divergente ou parcialmente aplicada; validação pós-aplicação registrada.

### P0.3 RLS, Storage e isolamento

**Problema:** policies existem em arquivos locais, mas policy criada não é prova de enforcement.

**Intervenção necessária:** criar sessões independentes para dois tenants e perfis distintos. Testar leitura, criação, edição, arquivamento, acesso por ID alterado, documentos, projetos, Agenda, implantação, Portal e Storage.

**Aceite mínimo:**

- A lê A e B lê B;
- B não lê, edita ou arquiva A;
- usuário sem associação é bloqueado;
- cliente só acessa seu cliente/projeto/contrato;
- auditor não edita;
- Storage fora do escopo não gera download;
- acesso direto ao endpoint não contorna a regra.

### P0.4 Fixtures de homologação

**Problema:** o teste `phase-6c-independent.test.mjs` encontrou o mesmo `organization_id` para A e B.

**Intervenção necessária:** provisionar, sem usuário compartilhado:

- Tenant A e Tenant B;
- Administrador, Comercial, Financeiro, Consultor, Gestor, Operacional, Auditor e Cliente;
- escopos de cliente/projeto quando aplicáveis;
- credenciais armazenadas fora do Git.

**Aceite:** o teste A/B passa e as identidades não compartilham sessão, e-mail, tenant ou escopo.

### P0.5 Correção da suíte

**Problema:** a suíte não está verde: 105/106.

**Intervenção necessária:** corrigir a fixture/ambiente de tenants independentes, sem alterar o teste para mascarar a falha.

**Aceite:** `npm test` sem falhas, sem testes ignorados indevidamente.

## 4. P0 — Jornadas de negócio que precisam de prova ponta a ponta

Executar com dados de homologação isolados, recarregar e consultar novamente após cada etapa.

### Comercial

- Lead → atividade → follow-up → conversão → cliente → contrato → itens LPU.
- Validar telefone, moeda, duplicidade, arquivamento com justificativa e restauração.
- Confirmar que o contrato reabre com cliente e serviços corretos.

### ISO

- modelo de norma → cinco fases → requisitos → contrato → implantação versionada;
- resposta textual obrigatória;
- upload real no Storage;
- rejeição com justificativa e reenvio;
- aprovação;
- tarefa/rito na Agenda;
- progresso calculado no banco e refletido no Portal/dashboard.

### Operação

- serviço contratado → treinamento ou alocação;
- kickoff → planejamento → execução;
- presença, ausência, ocorrência, evidência e aprovação;
- encerramento somente com documentos obrigatórios;
- medição apenas após encerramento.

### Financeiro

- competência → medição → revisão → fechamento → BM → PDF;
- total calculado no backend;
- competência fechada sem edição indevida;
- PDF aberto e conferido contra o BM;
- e-mail somente “enviado” após confirmação de provedor real; sem provedor, manter “pronto para envio”.

## 5. P1 — Pendências de homologação e qualidade

- executar E2E real em 1440, 1024, 768 e 390px;
- validar Agenda Dia/Semana/Mês/Lista, drag/mover, recorrência, fuso e conflitos;
- executar axe nas rotas principais e corrigir críticos/sérios;
- verificar console sem erros/warnings de hidratação;
- verificar rede sem 401/403/404/500/503 inesperados;
- testar loading, vazio, erro, retry, sucesso e desfazer;
- medir performance nas telas críticas;
- comparar PDF gerado com os dados do BM;
- validar backup, restauração e rollback do banco;
- registrar logs/request ID e procedimento de incidente;
- separar dados Monte/arquivos de demonstração do ambiente produtivo.

## 6. Pendências externas que dependem de decisão ou fornecedor

| Item | Situação | Intervenção |
|---|---|---|
| Provedor de e-mail | envio real não confirmado | fornecer credenciais/configuração e homologar destinatário de teste |
| Integração fiscal/Mega/Harpix | planejada, não comprovada | obter contrato, documentação, ambiente e critérios do fornecedor |
| Backup/rollback | precisa de responsável e ensaio | definir janela, retenção, restauração e responsável |
| Dados de produção | não devem ser usados como fixture | aprovar tenant de homologação e política de anonimização |
| Perfis/escopos | identidades A/B faltantes | criar usuários independentes e associações formais |

## 7. Ordem de execução recomendada

1. Confirmar projeto e ambiente Supabase.
2. Configurar acesso PostgreSQL seguro.
3. Aplicar e verificar migrations 001–058.
4. Provisionar tenants A/B e perfis independentes.
5. Validar RLS, Storage e acessos por ID.
6. Corrigir a falha 105/106 e deixar a suíte verde.
7. Homologar Comercial.
8. Homologar Normas/Implantação/Portal.
9. Homologar Treinamento/Alocação.
10. Homologar Medição/BM/PDF/e-mail.
11. Executar regressão visual, acessibilidade, responsividade e performance.
12. Ensaiar backup/rollback, suporte e incidentes.
13. Obter aceite executivo e abrir produção.

## 8. Critério objetivo para liberar produção

Não liberar enquanto houver qualquer item abaixo:

- migration pendente ou sem checksum confirmado;
- RLS/Storage não testados com sessões reais;
- acesso cruzado entre tenants/clientes;
- teste automatizado falho por causa corrigível;
- HTTP 503/404/500 inesperado em fluxo principal;
- recurso sem persistência;
- PDF não conferido;
- e-mail declarado como enviado sem confirmação do provedor;
- backup/rollback não ensaiados;
- P0 ou P1 aberto;
- logs, suporte ou responsáveis indefinidos.

## 9. Intervenções que você precisa providenciar

1. Acesso administrativo seguro ao PostgreSQL do Supabase correto.
2. Confirmação explícita de qual projeto é homologação e qual é produção.
3. Dois tenants e usuários independentes para teste.
4. Credenciais seguras dos perfis necessários.
5. Definição do provedor de e-mail e ambiente de teste, se o envio fizer parte do go-live.
6. Responsável por backup, rollback, suporte e aprovação financeira/operacional.
7. Dados de homologação separados dos dados produtivos.
8. Aprovação do escopo de integrações fiscais futuras.

## 10. Conclusão atual

O sistema não deve ser publicado ainda. A base local está avançada e os checks estáticos passam, mas a prova decisiva — banco remoto, migrations, RLS, Storage, identidades independentes e jornadas persistidas — permanece incompleta. O próximo passo correto é desbloquear infraestrutura e identidades; novas funcionalidades não devem preceder essa validação.

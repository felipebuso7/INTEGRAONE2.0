# Pendências consolidadas — Integral One V2

## P0 — segurança e isolamento

| Item | Causa/evidência | Correção | Aceite |
|---|---|---|---|
| P0-01 Isolamento A/B não comprovado | `phase-6c-independent.test.mjs` falha: `organization_id` A/B idêntico | Criar Tenant B real e associar usuário B sem reutilizar identidade | Testes A/B de leitura, escrita, ID alterado, URL e Storage bloqueados cruzadamente |
| P0-02 RLS/Storage não confirmados | `db:status` informa não verificável via REST anônimo | Executar consulta autenticada ao catálogo e testes com sessões normais | `relrowsecurity`, policies, bucket privado, upload/download e expiração comprovados |
| P0-03 Perfis independentes ausentes | Não há sessão remota comprovada para Financeiro, Consultor, Auditor, Gestor e Cliente | Criar identidades no ambiente de homologação e escopos persistidos | Cada perfil passa login, menu, rota, endpoint e isolamento |

## P1 — núcleo do MVP

| Item | Causa/evidência | Correção | Aceite |
|---|---|---|---|
| P1-01 Migrations 029/032 | `operational_service_tasks`, `operational_service_documents`, `operational_aso_records`, `operational_platform_records` ausentes | Aplicar 032 segura; 029 histórica não deve ser executada sem revisão | Tabelas, FKs, índices, RLS, policies e CRUD autenticado confirmados |
| P1-02 Migration 033/auditoria | Projetos/equipe retornaram 503 por função `record_audit_event` incompatível | Aplicar 033 e 035 na ordem correta, validando função remota | Projeto/equipe/tarefa/agenda sem 503, com histórico persistido |
| P1-03 GED/Portal remoto | Storage e policies não confirmados | Aplicar 026/034 pelo SQL Editor autenticado ou CLI | Upload, download assinado, expiração e bloqueio A/B |
| P1-04 PDF/e-mail | Nenhuma evidência de gerador e provedor reais confirmados | Implementar apenas com fonte persistida e configurar provedor | PDF validado e envio confirmado pelo provedor; sem sucesso artificial |
| P1-05 Homologação/deploy | Ambiente publicado não comprovado nesta execução | Configurar preview/homologação e validar URL | Build, autenticação, rede, console e fluxos na URL publicada |

## P2/P3

- P2: concluir Agenda em grade Dia/Semana/Mês/Agenda, acessibilidade e consistência visual após P0/P1.
- P2: eliminar mensagens técnicas e estados de erro inconsistentes.
- P3: otimizações de performance, notificações e automações fora do núcleo.

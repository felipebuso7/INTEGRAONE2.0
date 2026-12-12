# Estado real do produto

## Critério

“Existe” não significa “pronto”: rota, tela, migration local ou teste unitário isolado não comprovam persistência remota, autorização, RLS, Storage ou fluxo E2E. Os estados abaixo separam evidência confirmada de inferência e desconhecimento.

## Inventário atual

| Módulo | Evidência local | Evidência remota/E2E | Estado real |
|---|---|---|---|
| Login, sessão e logout | `src/server.js`, `src/supabase-client.js`, testes e fluxo real de login | Auth real funcionou para dois usuários E2E; alguns seletores E2E estão desatualizados | Parcialmente validado; contrato de teste precisa ser alinhado |
| Organizações/tenants | Endpoints e guards em `server.js`/`security.js` | Usuário A acessa tenant A; usuário B foi habilitado também no tenant A para homologação; RLS bilateral completo não foi provado | Parcial; bloqueador de segurança |
| Usuários e perfis | Migrations 005, 031 e endpoints administrativos | Só Administrador e Comercial têm identidades utilizáveis; demais perfis independentes não confirmados | Parcial |
| Permissões | Matriz/código e `/api/permissions` | Não há regressão remota completa para todos os perfis | Parcial; requer validação real |
| CRM, leads, atividades e clientes | Backend, UI, testes locais; CRM E2E passou no subconjunto executado | E2E CRM passou após ajuste do fixture | Implementado em homologação parcial; RLS bilateral ainda pendente |
| Contatos | Backend, UI e fluxo CRM | Coberto pelo fluxo CRM | Parcialmente validado |
| LPU, serviços e contratos | Migrations 007/017, módulos e testes; contratos E2E passou | Contratos E2E passou após fixture | Implementado/validado no fluxo básico; escopos remotos ainda precisam regressão |
| Projetos, equipes e tarefas | Migrations 014/033, `src/projects.js` e testes locais | Criação/membro falha com HTTP 503 porque função de auditoria remota não aceita `team_updated`; 033 não aplicada | P1 bloqueado por infraestrutura remota |
| Agenda | Migration 022, backend e UI | Há cobertura local e fluxo anterior; regressão completa depende de projetos/equipe | Parcial |
| GED/documentos | Migration 023/026, `src/documents.js`, links assinados de 300s | Bucket `integralone-documents` remoto retorna Bucket not found | Não pronto para homologação remota |
| Portal | Migration 024 e módulos de portal | UI/testes existem, mas Storage/RLS e perfis de cliente não estão confirmados | Parcial |
| Normas/implantações | Migrations 013/016 e módulos | E2E de standards bloqueado na criação de projeto pelo mesmo 503 | Parcial |
| Treinamentos | Migration 020 e `src/trainings.js` | Sem identidade/fluxo remoto independente comprovado | Local implementado, remoto não validado |
| Alocações | Migration 021 e módulo | Sem E2E remoto independente comprovado | Local implementado, remoto não validado |
| Operações não ISO | Migrations 028/029/032 e módulos | Tabelas 032 ausentes no REST autenticado; 029/032 não confirmadas remotamente | P1 bloqueado |
| Medições | Migration 025, `src/measurements.js`, testes locais | E2E não chega ao fluxo por 503 de equipe/projeto | Parcial, não aprovado |
| Boletins, PDF e e-mail | Não há evidência de PDF/e-mail reais e provedor confirmado no inventário atual | Não validados | P1 de extensão; não declarar entrega |
| Identidade visual por tenant | Migration 027 e `branding.js` | Tabela 027 está acessível, mas colunas/policies completas não foram confirmadas | Parcial |
| Dashboard/UI | `phase1.js`, `phase2.js`, `server.js` e documentação visual | Screenshots/validações locais existem; não equivalem a validação funcional de todos os perfis | Implementado visualmente, funcionalidade por perfil parcial |
| Notificações | Referências de UI/endpoints esparsas | Nenhuma integração real confirmada | Não iniciado/fora do núcleo |

## Stack e execução

- Node.js ESM, servidor HTTP próprio e Supabase REST; não há framework frontend dominante.
- `src/server.js` compõe rotas, sessão e entrega de UI; módulos `src/*.js` concentram regras por domínio.
- Migrations PostgreSQL em `migrations/postgres/001..034`.
- Testes Node e Playwright.
- `DATABASE_URL` e Supabase CLI não estão disponíveis no ambiente atual; o runner não pode aplicar remotamente.
- Build/lint/typecheck e testes locais passaram nas últimas execuções: lint 36 arquivos, typecheck 55 arquivos, 82 testes unitários/integrados e 3 testes de segurança de migrations.
- A execução E2E parcial mais recente teve 2 sucessos e 3 falhas nos módulos CRM/contratos/projetos/medições/normas; as falhas remanescentes são 503 na fundação operacional remota.


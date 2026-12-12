# Documentos e GED

## Implementação local

- Migration: `migrations/postgres/023_documents_ged.sql`.
- Backend: `src/documents.js`.
- Cliente Storage: `src/supabase-client.js`.
- Permissões: `documents.read`, `documents.manage` e `documents.approve`.
- Testes estruturais: `tests/documents.test.mjs`.

O bucket `integralone-documents` é privado. O caminho de cada arquivo começa pelo `organization_id`, as versões são imutáveis e o download retorna somente URL assinada de curta duração após autorização e consulta do metadado no tenant ativo. O backend não aceita `organization_id` do payload.

## Validação local

- lint: aprovado;
- typecheck: aprovado;
- build: aprovado;
- testes automatizados: 54 aprovados, 1 teste real de login ignorado por credencial não configurada.

## Pendência remota

Validação real executada após a aplicação da migration 023: upload de `README.md`, vínculo com cliente/contrato/projeto/tarefa e norma disponível, download por URL assinada de 300 segundos, criação da versão 2 com `package.json`, aprovação, recarregamento, arquivamento e bloqueio bilateral entre Tenant A e Tenant B. O bucket `integralone-documents` foi confirmado no SQL Editor com `public = false`.

Correções aplicadas durante o E2E: o backend agora normaliza URLs relativas retornadas pelo Storage para URLs absolutas utilizáveis pelo navegador; documentos arquivados não são retornados pelo detalhe por ID.

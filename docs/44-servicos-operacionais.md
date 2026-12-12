# Serviços operacionais não ISO

## Escopo implementado

A migration `029_non_iso_operational_services.sql` amplia os modelos de execução e cria persistência para:

- `ASO`;
- `DOCUMENTACAO`;
- `PLATAFORMA_TERCEIROS`;
- `OUTRO_SERVICO_OPERACIONAL`;
- tarefas operacionais;
- documentos operacionais;
- histórico e vínculo ao fluxo existente de cliente, contrato, serviço e projeto.

Treinamentos, alocações, operações recorrentes e serviços avulsos permanecem nos módulos existentes.

## Estado local

- backend: implementado;
- interface: implementada no painel de Serviços operacionais;
- tenant e permissões: derivados da sessão e aplicados no backend;
- testes estruturais: aprovados;
- lint, typecheck e build: aprovados.

## Estado remoto

Não confirmado. A consulta REST ao projeto Supabase `IntegraOne` retornou:

- `service_operations`: HTTP 404;
- `operational_service_tasks`: HTTP 404;
- `operational_service_documents`: HTTP 404;
- `operational_aso_records`: HTTP 404;
- `operational_platform_records`: HTTP 404.

A aplicação da migration depende da execução manual do arquivo no SQL Editor ou de um runner PostgreSQL com `DATABASE_URL`. Nenhum sucesso remoto foi declarado.

## Aplicação manual

Executar, na raiz do projeto, o conteúdo de:

`migrations/postgres/029_non_iso_operational_services.sql`

no projeto Supabase `IntegraOne`, depois verificar as tabelas, constraints, policies RLS e executar os fluxos reais de criação, edição, arquivamento, tarefas, documentos, ASO e plataforma.

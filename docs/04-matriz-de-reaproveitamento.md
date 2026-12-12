# Integral One — Matriz de reaproveitamento

Como não foi encontrado código-fonte, não há componentes ou serviços existentes que possam ser reaproveitados com segurança.

| Artefato/capacidade | Encontrado | Reaproveitamento seguro | Decisão |
|---|---|---|---|
| Componentes UI | Não | Não avaliável | Criar catálogo após escolha da stack |
| Layout/navegação | Não | Não avaliável | Definir na fundação |
| Cliente HTTP/API | Não | Não avaliável | Definir contrato único |
| Autenticação/sessão | Não | Não | Implementar contra provedor escolhido |
| Autorização/RBAC | Não | Não | Implementar no backend e nas políticas do banco |
| Modelo de tenancy | Não | Não | Definir antes dos módulos de negócio |
| Entidades CRM | Não | Não | Criar migrations e contratos versionados |
| Catálogo/LPU | Não | Não | Modelar como domínio próprio |
| Documentos/storage | Não | Não | Escolher storage e política de acesso |
| Testes/fixtures | Não | Não | Criar matriz E2E e dados isolados |
| CI/CD | Não | Não | Configurar após build reproduzível |
| Documentação de escopo | Sim | Sim, como requisito | Manter versionada e referenciada |

## Inferência operacional

O reaproveitamento real hoje limita-se à documentação de produto, segurança, qualidade e testes. Qualquer proposta de importar código de outro projeto exigirá inspeção separada, confirmação de origem/licença e comparação de contratos antes de ser considerada.

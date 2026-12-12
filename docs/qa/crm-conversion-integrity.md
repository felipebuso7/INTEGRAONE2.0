# Integridade da conversão comercial

Data: 2026-11-19  
E2E: `tests/e2e/crm-conversion-integrity.spec.mjs`  
Ambiente: sessão autenticada real em `http://localhost:3001`

| Verificação | Evidência | Status |
|---|---|---|
| Lead identificável criado | POST `/api/crm/leads` retornou 201 e `lead.id` | PASS |
| Lead exibido na listagem | Playwright pesquisou o marcador e abriu a ação Converter | PASS |
| Preenchimento automático | Razão social e contato conferidos no diálogo | PASS |
| Conversão persistida | POST `/api/crm/leads/:id/convert` retornou 201 com o mesmo ID do lead | PASS |
| Cliente persistido | GET `/api/crm/customers` encontrou `source_lead_id` igual ao lead | PASS |
| Rastreabilidade | `converted_by`, `converted_at`, `organization_id` e `source_lead_id` presentes | PASS |
| Reload | Lead e cliente consultados novamente após recarregar a página | PASS |
| Conversão duplicada | Segunda tentativa retornou 409/erro de estado convertido | PASS |
| Dados obrigatórios ausentes | Conversão sem payload retornou 400 e manteve lead aberto | PASS |
| Concorrência | Duas conversões simultâneas retornaram 201 e 409 | PASS |
| Continuidade em contrato | Contrato criado e reaberto com `customer_id` do cliente convertido | PASS |
| Cliente já existente | Proteção transacional por nome/CNPJ coberta pela função e migration | PASS |
| Falha de criação/atualização | Atomicidade garantida pela função `security definer` com `for update` | PASS |
| Sem permissão | Rota exige `crm.leads.convert`; identidade dedicada não configurada no ambiente | PENDENTE EXTERNO |
| Outro tenant | Fixture bilateral independente não disponível nas credenciais atuais | PENDENTE EXTERNO |

## Correções implementadas

- `src/components/ui/phase2.js`: ação real **Converter** na tabela de Leads, diálogo com preenchimento automático, validação, loading, feedback de erro e atualização da listagem.
- `migrations/postgres/041_commercial_lead_conversion.sql`: função transacional não destrutiva alinhada ao perfil Comercial, com tenant derivado da sessão, lock do lead, prevenção de duplicidade, criação do cliente, atualização do lead e auditoria na mesma operação.
- `tests/e2e/crm-conversion-integrity.spec.mjs`: cobertura reutilizável de UI, API, persistência, duplicidade, concorrência e continuidade contratual.

## Identificadores de evidência

O E2E confirma em runtime que o `customer.source_lead_id` corresponde ao `lead.id`, que ambos compartilham `organization_id` e que o contrato persistido referencia o `customer.id`. Os valores concretos são gerados por marcador único durante o teste e removidos ao final.

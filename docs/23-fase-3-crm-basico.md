# Integral One V2 — Fase 3: CRM básico

## Escopo

Implementação limitada a leads, atividades e follow-ups persistidos no Supabase. Clientes, contratos, serviços, projetos, normas, financeiro e portal do cliente permanecem fora desta fase.

## Implementado

- CRUD de leads com busca, filtro por etapa, arquivamento e histórico básico.
- Validação de e-mail, valor não negativo, etapa/status e responsável pertencente ao tenant.
- Carteira comercial: operacional restrito aos próprios leads; gestor/administrador com escopo do tenant.
- Atividades vinculadas ao lead com criação, listagem, conclusão e reagendamento via atualização de status/data.
- Consultas sempre derivam `organization_id` da sessão autenticada; o payload não escolhe o tenant.
- RLS, foreign keys, índices e constraints da migration CRM existentes foram preservados.

## Evidência E2E real

- Tenant A: lead real editado, atividade real criada e concluída.
- Após recarga, lead e histórico permaneceram disponíveis.
- Tenant B: listagem retornou apenas leads de B.
- Tenant B acessando o ID do lead de A recebeu `404 Lead não encontrado`.
- Tenant A não exibiu os leads de B.

## Validação técnica

- `npm run typecheck`: aprovado.
- `npm run lint`: aprovado.
- `npm run build`: aprovado.
- `npm test`: consulta real ao Supabase e contratos aprovados; o teste de login automatizado permanece ignorado quando as credenciais não são fornecidas por ambiente seguro.
- Navegador: fluxo real de criação, edição, atividade, conclusão, recarga e isolamento aprovado.

## Limitações registradas

- O teste automatizado de login real não usa senha armazenada no repositório; requer `INTEGRAL_ONE_TEST_EMAIL` e `INTEGRAL_ONE_TEST_PASSWORD` injetadas externamente.
- Não foram implementados módulos fora do CRM básico.

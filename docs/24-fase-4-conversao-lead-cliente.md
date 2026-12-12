# Integral One V2 — Fase 4: conversão de lead em cliente

## Escopo

Implementação exclusiva da conversão persistente de lead qualificado em cliente. Contratos, serviços, projetos, normas, financeiro e portal do cliente não foram implementados.

## Banco e segurança

- Migration `migrations/postgres/003_customer_conversion.sql` aplicada no projeto Supabase `IntegraOne`.
- Tabela `customers` com `organization_id`, vínculo `source_lead_id`, responsável, status, auditoria de conversão, índices e constraints.
- Lead recebe `conversion_status`, `converted_at` e `converted_by` sem remoção de dados ou alteração destrutiva.
- RLS de clientes limita leitura e alteração ao tenant e aos perfis permitidos.
- Função `convert_lead_to_customer` usa `SECURITY DEFINER`, `search_path = public, pg_temp`, valida sessão, organização ativa, perfil, responsável, duplicidade e lead convertido.
- A operação é atômica no PostgreSQL e registra auditoria `lead_converted_to_customer`.

## API e interface

- `POST /api/crm/leads/:id/convert` revisa os dados e chama somente a função transacional do banco.
- `GET /api/crm/customers` e `GET /api/crm/customers/:id` consultam somente o tenant da sessão.
- O formulário permite nome, nome fantasia, CNPJ, contato, telefone, e-mail, endereço, status e observações.
- O detalhe do lead exibe a ação de conversão enquanto o lead está aberto e informa quando ele já foi convertido.
- A listagem de clientes mostra o cliente criado e o lead de origem.

## Evidência histórica — requer revalidação

- Tenant A converteu o lead `Empresa E2E Supabase Editada` em cliente real.
- Cliente persistido com CNPJ `12.345.678/0001-90`, endereço e vínculo ao lead.
- Histórico da atividade do lead permaneceu disponível e concluído.
- Segunda conversão retornou `Este lead já foi convertido em cliente.`
- Tenant B listou zero clientes e recebeu `404 Cliente não encontrado` ao acessar o ID do cliente de A.
- A listagem de clientes sobreviveu ao recarregamento e ao reinício da aplicação.

## Validação técnica histórica — não constitui aprovação atual

- `npm run typecheck`: aprovado.
- `npm run lint`: aprovado.
- `npm run build`: aprovado.
- `npm test`: 12 aprovados, 0 falhas e 1 teste de login automatizado ignorado por ausência de credenciais injetadas no ambiente.
- Sintaxe do JavaScript efetivamente servido: aprovada.
- E2E real no navegador com os tenants A e B: aprovado.

## Limitações

O teste automatizado de login real continua condicionado a `INTEGRAL_ONE_TEST_EMAIL` e `INTEGRAL_ONE_TEST_PASSWORD` fornecidos externamente; nenhuma senha foi armazenada no repositório.

# Pendências UX/UI 03/03

Data: 2026-11-26.

## Corrigido

- Fundação de tokens, densidade, largura e overflow em `src/ux-foundation.js`.
- Agrupamento de navegação por jornada.
- Login sem tela sobreposta e busca global ancorada.
- Navegação comercial entre Leads, Clientes e Contratos.

## Pendente por defeito

- Cadastro de lead pelo formulário E2E: a etapa de sucesso ainda recebe `Não foi possível salvar o lead. Tente novamente.` após o teste interceptar e liberar a rota POST. O POST direto autenticado já retorna 201; a causa restante é a interação entre o interceptor/unroute do teste e a submissão concorrente do fluxo UI.
- Revisar definitivamente o overflow visual de Contratos.
- Corrigir a fixture existente do contrato Monte, que possui parcela persistida diferente do cenário esperado.

## Bloqueado externamente

- RLS, Storage, policies e schema remoto não podem ser homologados administrativamente sem `DATABASE_URL`; `psql`, `pg_isready` e Supabase CLI também não estão disponíveis.
- Isolamento bilateral completo depende de duas identidades e dois tenants independentes confirmados no ambiente remoto.

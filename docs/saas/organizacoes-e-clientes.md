# Organizações, ambientes e clientes

## Modelo adotado

- **Organização/ambiente (tenant):** empresa ou operação que usa o Integral One. É a fronteira de isolamento dos dados, permissões, usuários, agenda, documentos, contratos e demais registros.
- **Cliente:** empresa atendida pela organização. É um registro comercial da carteira, armazenado em `customers` e vinculado ao tenant por `customers.organization_id`.
- **Membro:** usuário associado a uma organização por `organization_members`. O papel e as permissões são definidos por ambiente.
- **Portal do cliente:** mecanismo para o cliente consultar apenas os registros autorizados; não transforma automaticamente o cliente em tenant.

## Fluxo correto

1. Criar ou selecionar o ambiente da empresa que opera o Integral One.
2. Cadastrar leads e clientes na carteira desse ambiente.
3. Converter o lead em cliente e vincular contrato, serviço e execução ao mesmo `organization_id`.
4. Usar o seletor de ambiente somente quando o usuário pertencer a mais de uma organização real.

## Decisão de produto

Não é correto criar automaticamente uma organização para cada cliente comercial. Isso faria cada cliente virar um tenant, fragmentaria a carteira e obrigaria a alternar ambientes para executar uma operação que pertence à mesma empresa.

Caso, no futuro, um cliente precise de um ambiente totalmente independente, isso deve ser uma ação explícita de provisionamento, com confirmação e regras próprias de membros, migração e acesso. Não é consequência automática do cadastro comercial.

## Garantias atuais

As rotas de clientes filtram pelo tenant ativo e as relações operacionais usam chaves compostas com `organization_id`. A troca de ambiente valida a associação do usuário no backend; portanto, o ambiente ativo não deve ser escolhido a partir de um ID arbitrário enviado pelo navegador.

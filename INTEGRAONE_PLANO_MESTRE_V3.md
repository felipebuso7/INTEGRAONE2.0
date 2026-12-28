# IntegraOne · Plano Mestre V3

Visão e critérios permanentes de evolução. Referências do produto: Blueprint Mestre e decisões D01–D12 aprovadas. A continuidade de uma etapa depende das evidências registradas no repositório.

## Visão funcional

A GIntegral governa identidade administrativa, CRM, carteira, contratos, catálogo, normas e financeiro. Cada CNPJ atende sua operação em um tenant dedicado. A contratação usa o registro comercial central e gera uma execução segregada, com a versão do modelo aplicada preservada.

## Regras de negócio

- A GIntegral consulta a carteira central. O acesso operacional ao cliente exige vínculo ativo, com o perfil autorizado para o tenant.
- O mesmo CNPJ válido reutiliza o tenant. Duplicidades, documentação ausente e conflitos de titularidade são tratados antes da vinculação.
- Um cliente pode contratar vários serviços em vários contratos. Cada ativação tem origem rastreável, idempotência e destino operacional definido. Condições comerciais ficam na central.
- O legado permanece no ambiente de origem até conferência de CNPJ, titularidade, vínculos, histórico e impacto. Um nome contendo E2E é um indício para classificação, sem autorizar exclusão.
- Modelos publicados são imutáveis. A execução preserva o snapshot e a edição adotada. Conteúdo normativo exige revisão humana.
- Acesso e arquivos são segregados por tenant e perfil. A validação inclui duas identidades e tentativas de acesso cruzado.

## Programa

| Etapa | Entrega | Critério de conclusão |
| --- | --- | --- |
| 1. Fundação administrativa e multitenant | Carteira GIntegral, contratos comerciais, conversão CNPJ, vínculos, dashboards e acesso ao tenant | Conferir indicadores no banco. Provar conversão, reutilização do tenant, múltiplos contratos e serviços, ativação idempotente e isolamento bilateral. Classificar origens legadas sem duplicar dados. |
| 2. Design System e Banco de Normas | Consolidar componentes existentes, catálogo, hierarquia, editor e prévia | Criar e editar requisitos no editor oficial, buscar em edição de 250 itens, comprovar persistência, proteção de publicação e ausência de gravação na prévia. Validar teclado, desktop e celular. |
| 3. Comercial, serviços e contratos | Integrar LPU, preços, versões, condições, aditivos e ativação | Comparar proposta, contrato, itens ativados e destino operacional. Preservar condições já vigentes e rastrear aditivos. |
| 4. Jornada ISO | Conectar equipes, tarefas, GED, agenda, ritos, auditoria, NC e PAC | Responder, anexar, validar, revisar atas, testar Storage e concluir PAC com eficácia e histórico. |
| 5. Serviços e faturamento | Treinamentos, alocações, operação administrativa e ASO, medições e faturamento | Fechar competências com valores reais e idempotência, gerar PDF e separar medição, faturamento e recebimento. |
| 6. Consolidação | Homologação integrada, observabilidade, continuidade e governança de releases | Exercitar fluxos publicados, RLS bilateral, recuperação de dados, logs, sessão, responsividade e reversão. |

## Etapa 1 · Estado deste incremento

Production tem a organização central reconhecida pela autoridade da migration 129. Consulta administrativa confirmou ausência de clientes e contratos na central e encontrou 325 clientes, 190 contratos e 84 implantações em uma origem legada. As contagens incluem registros arquivados. A carteira vazia decorre da titularidade persistida e do filtro pelo tenant ativo.

O incremento adiciona diagnóstico agregado do legado, indicadores centrais e a visão por cliente dos serviços ativados e da implantação, com navegação pelo mecanismo de troca autorizado. Preserva a origem e os IDs dos cadastros. A reclassificação do legado requer análise de titularidade por registro e permanece pendente.

## Preparação da Etapa 2

Partir do editor publicado e dos ensaios anteriores. Inventariar apenas os componentes que ainda duplicam catálogo, árvore e prévia. Validar a jornada com o conjunto de 250 requisitos e com um modelo curto. Manter o backend e a estrutura versionada, com ajustes incrementais comprovados por testes de edição, navegação e acessibilidade.

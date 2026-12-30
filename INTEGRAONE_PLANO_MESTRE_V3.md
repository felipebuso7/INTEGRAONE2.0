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

## Etapa 2 · Design System e Banco de Normas

- O catálogo global apresenta código, edição, revisão editorial, disponibilidade para contratação e contagens da estrutura. Os filtros podem ser combinados, aceitam pesquisa sem acentos e preservam a seleção ao retornar do editor. Modelos da empresa continuam acessíveis pelo fluxo de compatibilidade.
- O editor oficial mantém árvore, seleção por URL, pesquisa por referência, formulários e recursos no contexto do item. O painel separa dados gerais, execução, documentos, evidências e responsabilidades. Ritos exibem a regra de recorrência e antecedência. A prévia usa a estrutura da versão selecionada e apresenta o kit agrupado por antecedência.
- O padrão visual segue os tokens institucionais, ação principal por contexto, ações secundárias agrupadas, estados textuais, tabelas adaptáveis e foco visível. O login conserva a identidade publicada.
- O backend editorial, a proteção de versões publicadas e os snapshots existentes permanecem como autoridade. As migrations 130–132, 137–138 e 141 foram conferidas no histórico de Production. A Etapa 2 usa o schema existente. A reconciliação operacional 139–140 segue registrada separadamente.
- Ensaio Chromium com PostgreSQL descartável verificou criação da norma, fase, cláusula, subcláusula, requisito, recursos, rito, busca em 250 requisitos, recarga, prévia sem gravação, edição bloqueada em versão publicada e recusa do catálogo a outro tenant. O backup de Production foi conferido por inventário e SHA-256. A reversão da aplicação pode promover o deployment anterior da Vercel sem restauração do banco.

## Etapa 2.1 · Consolidação baseada no protótipo

**INTEGRAONE - A DESENVOLVER.pdf** (47 páginas) é a referência oficial de experiência e organização da jornada ISO. A [matriz por página](docs/MATRIZ_PROTOTIPO_ETAPA_2_1.md) registra o que o produto já oferece, as melhorias deste incremento e os pontos de integração operacional.

- A migration 142 amplia os recursos versionados existentes com processos, roteiros de entrevista e auditoria, evidências objetivas e modelos de NC. A edição exige autorização editorial, rascunho e controle de concorrência. Cada recurso conserva o vínculo com seu nó e a trilha de alteração.
- O editor reúne esses recursos no contexto da estrutura. A prévia oferece busca e filtros por fase, processo e papel, linha do tempo do kit, bibliotecas de evidências e NCs e acesso separado à jornada de auditoria. A indicação de completude do kit usa a configuração da versão selecionada.
- A Etapa 4 integra esses recursos à auditoria real do tenant, ao cálculo de prontidão, à evidência registrada, ao PAC, à verificação de eficácia e à entrega do relatório. O contrato de origem pela versão e pelo nó está na matriz.

## Etapa 2.2 · Usabilidade do Banco de Normas

- O catálogo reúne variantes da mesma família ISO sem modificar os códigos, IDs ou vínculos. O atalho de adoção foi retirado da listagem.
- O editor apresenta cinco grupos de navegação, busca estrutural, árvore recolhível e ações do elemento selecionado. Cada fase e requisito conserva sua posição, tipo e referência no modelo.
- A migration 145 acrescenta configurações editoriais aos campos de formulário. Campos ocultos ou inativos ficam fora das novas implantações. Os snapshots já gerados são preservados.
- O aceite inclui navegação, edição e recarga, leitura de versões publicadas, permissões, preservação da estrutura e responsividade.

## Etapa 2.3 · Catálogo mestre e editor da jornada

- O catálogo apresenta uma entrada por norma e edição identificável. Registros vinculados permanecem consultáveis em segundo nível, com os identificadores, contratos e versões originais.
- O editor usa cartões de fase, árvore de largura integral e recuo limitado, painel recolhível e visão contextual de grupos, questões e documentos. A seleção é conservada por fase.
- A edição contextual apresenta prévia de coleta conforme o enunciado, a orientação e os campos configurados. Campos de texto e anexo podem coexistir no requisito usando os mesmos endpoints versionados. Nenhuma migration integra este release.
- O ensaio Chromium com PostgreSQL descartável verificou criação, edição, reordenação, recarga, prévia combinada, pesquisa em 250 requisitos e proteção editorial. A verificação do domínio publicado abrange navegação autenticada, console, rede, leitura e responsividade.

## Hotfix · Árvore e navegação do Banco de Normas

- A renderização aninhava listas dentro de elementos expansíveis, aplicando recuo e regras de largura a cada nível. A árvore compartilhada agora monta somente as linhas visíveis, em uma lista plana, com recuo limitado, título integral acessível e contadores alinhados.
- Breadcrumbs selecionam o ancestral e sincronizam fase, árvore e painel. A busca revela o caminho do resultado. Questões, atividades e documentos vinculados têm navegação contextual. O divisor ajusta a largura por ponteiro ou teclado.
- Validação em Chromium com norma de 250 requisitos, navegação por teclado, expansão simultânea, recarga e resoluções de 390 a 1920 px. O hotfix utiliza as APIs existentes e não requer migration.

### Hotfix · Painel contextual do Banco de Normas

- O caminho do item usa navegação própria com uma linha, ancestrais clicáveis e controle para abrir o caminho completo. O painel direito preserva as dimensões e a interação da árvore aprovada.
- As ações de cadastro e as contagens são apresentadas por nível. Recursos e nós usam os endpoints existentes. Versões protegidas indicam somente leitura. O editor mestre oferece criação de revisão ou acesso ao rascunho existente quando autorizado.
- O ensaio local em Chrome, com as funções SQL do catálogo em um banco descartável, confirmou criação de grupo, requisito, questão e documento, contagens, recarga, navegação por ancestrais e versão publicada somente leitura. Foram capturados desktop e celular. O QA remoto estava `INACTIVE`. A publicação aguarda a homologação autenticada na aplicação completa.

## Etapa 2.4 · Catálogo e LPU

- Catálogo com indicadores, filtros combináveis, paginação, exportação CSV e ações contextuais. A unidade acompanha o código e os valores monetários têm leitura própria.
- O editor único de cadastro e edição concentra identificação, preços e regras de execução em um painel com ações fixas e proteção contra descarte. O seletor pesquisável usa o Banco de Normas autorizado e mantém o vínculo pelo identificador persistido.
- Os preços em reais passam pela validação monetária existente. Preços, histórico e vínculo continuam sendo gravados pelas operações transacionais do catálogo. O release utiliza o schema atual.
- A homologação com dois ambientes descartáveis verifica persistência após recarga, atualização do histórico, filtros e exportação, teclado no seletor de norma, responsividade e bloqueio de leitura e gravação cruzadas.

## Etapa 3 · Comercial, serviços e contratos

- CRM oferece lista e quadro por etapa com os mesmos registros e filtros. O detalhe permite consultar e registrar interações, incluindo propostas, negociações e anotações de perda. Cadastro, edição e conversão usam a API comercial existente.
- O detalhe contratual organiza resumo, serviços, condições financeiras, documentos do GED, aditivos, execução e histórico. A edição do resumo usa uma operação própria que preserva itens e preços contratados.
- A migration 143 acrescenta condições comerciais versionadas. Confere a soma em decimal no banco, aceita vencimentos independentes da vigência e bloqueia alteração retroativa de cliente, início ou total após o registro do cronograma. As parcelas são previsões contratuais. A elegibilidade do BM continua dependente dos lançamentos próprios da medição.
- A ativação segue usando o provisionamento dedicado da migration 127 e seus vínculos de origem. A Etapa 4 permanece aguardando início.
- Em Production, o navegador confirmou o lead em negociação e a persistência das dez parcelas após recarga. O banco confirmou ativação bilateral em dois tenants de teste, reenvio idempotente e preservação das condições anteriores em ensaios revertidos.
- O inventário encontrou 330 clientes legados, 298 arquivados e nenhum CNPJ válido ou vínculo com ambiente dedicado. Os nomes dos ambientes indicam uso de testes, com titularidade dos cadastros ainda por confirmar. A regularização permanece controlada.
- Pendências de aceite integral incluem proposta comercial estruturada, motivo de perda dedicado, aditivos estruturais sobre escopo e valor e homologação contínua desde a conversão até a implantação pela interface.

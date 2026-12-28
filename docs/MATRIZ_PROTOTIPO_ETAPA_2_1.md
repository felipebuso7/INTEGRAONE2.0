# Etapa 2.1 · Matriz de aderência ao protótipo

Referência oficial de experiência: **INTEGRAONE - A DESENVOLVER.pdf**, 47 páginas. Comparação com a versão publicada `8b17a92` e o incremento da Etapa 2.1. Os exemplos do PDF orientam a interação e a organização visual.

| Página | Referência observada | Classificação | IntegraOne e escopo |
| --- | --- | --- | --- |
| 1 | Kit padronizado pela norma | Melhorado nesta entrega | Versão e atividades ligadas aos requisitos. |
| 2 | Tela do kit e estados | Melhorado nesta entrega | Linha do tempo expansível e estado inicial. |
| 3 | Progresso de prontidão | Parcialmente funcional | Prévia mede configuração. Indicador real na Etapa 4. |
| 4 | Preparação com maior antecedência | Melhorado nesta entrega | Prazo configurável de 0 a 365 dias. |
| 5 | Bloco intermediário de preparação | Melhorado nesta entrega | Agrupamento por antecedência e responsável. |
| 6 | Verificação próxima da auditoria | Melhorado nesta entrega | Critério de aceite e evidência por atividade. |
| 7 | Revisão final dos preparativos | Melhorado nesta entrega | Sequência da maior para a menor antecedência. |
| 8 | Checklist do dia da auditoria | Melhorado nesta entrega | Antecedência zero e situação inicial. |
| 9 | Visão por processos | Melhorado nesta entrega | Processo vinculado ao nó e herdado pelos descendentes. |
| 10 | Barra de filtros e primeiras perguntas | Melhorado nesta entrega | Filtros por fase, processo e papel e pesquisa textual. |
| 11 | Continuidade das perguntas | Melhorado nesta entrega | Pergunta operacional e roteiro de auditoria têm tipos distintos. |
| 12 | Orientação junto à pergunta | Melhorado nesta entrega | Descrição dentro da seção expansível. |
| 13 | Referência da pergunta | Melhorado nesta entrega | Contexto e código do nó da versão. |
| 14 | Sequência de entrevistas | Melhorado nesta entrega | Roteiro contextual mantém ordem de cadastro. |
| 15 | Campos de resposta | Parcialmente funcional | Tipos na prévia. Resposta real no fluxo operacional. |
| 16 | Agrupamento por assunto | Melhorado nesta entrega | Caminho, processos e papéis filtráveis. |
| 17 | Coleta segmentada | Melhorado nesta entrega | Fases e requisitos expansíveis. |
| 18 | Perguntas de verificação | Melhorado nesta entrega | Pergunta de auditoria com instrução própria. |
| 19 | Navegação por roteiro longo | Melhorado nesta entrega | Pesquisa reduz o percurso de leitura. |
| 20 | Orientação com formulário | Existente e funcional | Campos configuráveis exibidos por versão. |
| 21 | Encerramento do roteiro | Pendente na etapa correspondente | Consolidação e entrega na Etapa 4. |
| 22 | Plano e cronograma | Parcialmente funcional | Há módulo operacional. Conexão aos novos roteiros na Etapa 4. |
| 23 | Plano de auditoria em PDF | Existente e funcional | Implementação anterior preservada. Não retestada neste incremento. |
| 24 | Entrada da biblioteca pesquisável | Melhorado nesta entrega | Evidências sugeridas por edição. |
| 25 | Descrição dentro do item | Melhorado nesta entrega | Evidência objetiva com orientação e tema. |
| 26 | Contexto de coleta | Melhorado nesta entrega | Referência à fase, cláusula, requisito, processo e papel. |
| 27 | Acervo por grupos normativos | Melhorado nesta entrega | Caminho completo e pesquisa por seus termos. |
| 28 | Navegação para a biblioteca | Melhorado nesta entrega | Acesso direto pela prévia. |
| 29 | Expansão por temas | Melhorado nesta entrega | Pesquisa em tema e descrição. |
| 30 | Orientações de coleta | Melhorado nesta entrega | Campo de descrição objetiva. |
| 31 | Evidência objetiva por item | Melhorado nesta entrega | Tipo editorial separado do anexo operacional. |
| 32 | Detalhe no contexto normativo | Melhorado nesta entrega | Seção expansível mantém o caminho. |
| 33 | Continuidade do acervo | Melhorado nesta entrega | Agregação em leitura da versão selecionada. |
| 34 | Página em branco | Pendente na etapa correspondente | Sem recurso especificado. |
| 35 | Página em branco | Pendente na etapa correspondente | Sem recurso especificado. |
| 36 | Página em branco | Pendente na etapa correspondente | Sem recurso especificado. |
| 37 | Entrada do banco de NCs | Melhorado nesta entrega | Cadastro contextual e acervo pesquisável. |
| 38 | Constatação sugerida | Melhorado nesta entrega | Título, descrição e caminho normativo. |
| 39 | Causa possível e ação sugerida | Melhorado nesta entrega | Campos editoriais separados. |
| 40 | Sugestão para fechamento | Melhorado nesta entrega | Campo de evidência sugerida. |
| 41 | Modelos de contextos distintos | Melhorado nesta entrega | Recursos por nó e edição. |
| 42 | Situação e classificação operacional | Pendente na etapa correspondente | Classificação pelo auditor na Etapa 4. |
| 43 | Apoio à análise e ao tratamento | Melhorado nesta entrega | Sugestões exibidas como referência. |
| 44 | Registro operacional apoiado por modelo | Pendente na etapa correspondente | Integração explícita na Etapa 4. |
| 45 | Sugestões de evidência e correção | Melhorado nesta entrega | Descrição, causas, ações e fechamento consultáveis. |
| 46 | Uso do banco na auditoria | Parcialmente funcional | Prévia disponível. Consumo operacional na Etapa 4. |
| 47 | PAC e acompanhamento | Parcialmente funcional | Operação existente, integração e revalidação na Etapa 4. |

## Contrato para a Etapa 4

Os recursos usam a chave `edition + id` e a referência `edition + requirement` ao nó de `gi_nodes`. O consumidor resolve a edição e o nó da implantação pelo vínculo de origem no contexto autorizado do cliente. Os tipos são `process`, `interview_question`, `audit_question`, `objective_evidence` e `nonconformity`. O campo `instructions` contém `description`, `topic`, `causes`, `actions` e `closureEvidence`, conforme o tipo. As perguntas de implantação continuam usando `question`.

O roteiro orienta o checklist da auditoria real. A biblioteca sugere evidências. Arquivos permanecem no GED do cliente. O auditor registra a constatação, a classificação e a evidência após verificação. PAC, eficácia, relatório e PDF usam a auditoria operacional existente. A prontidão considera atividades aplicáveis validadas sobre o total aplicável. Exiba situação sem avaliação quando não houver atividade aplicável. A migration 138 calcula a data de preparação pela data da auditoria menos a antecedência.

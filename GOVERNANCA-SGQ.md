# Governança do SGQ — Missão 03

Implementação local. A migration 112 cria o histórico sgq_records e a função sgq_center. Nenhuma concessão de leitura direta. As rotas GET e POST /api/implementations/:implementationId/governance conferem sessão, escopo e permissão. O banco repete a checagem de organização, cliente e atribuição. Não há acesso de auditor externo nesta versão.

## Cálculo no servidor

Cada taxa mostra 100 × numerador / denominador com uma casa decimal. Sem denominador, a tela informa “Sem base”. A base é a implantação consultada.

- Projeto — tarefas obrigatórias concluídas / tarefas obrigatórias não canceladas nem arquivadas.
- Avaliação — últimas avaliações conforme, parcial ou não conforme / questões ativas sem exclusão aprovada.
- Conformidade avaliada — conformes / avaliadas. Conformidade geral — conformes / questões do escopo. Uma aprovação de arquivo nunca gera avaliação.
- Evidências — arquivos e documentos aprovados vigentes / registros de arquivos e documentos. Referências compartilhadas não acrescentam arquivos. Validade em dias UTC. Cobertura documental — questões com pelo menos uma evidência aprovada além da janela de revisão / questões do escopo.
- Ritos — ocorrências encerradas dentro do prazo / ocorrências vencidas ou com prazo atingido. A data de atualização da ocorrência concluída é uma aproximação quando não há data de encerramento própria.
- Tendência — contagem por questão após cada avaliação. Repetição identifica registros adicionais de NC na mesma questão e exige investigação antes de confirmar reincidência.
- Farol — prioridade de vermelho, cinza, amarelo, verde e exclusão. Vermelho se não conforme ou NC maior ou crítica aberta. Cinza sem avaliação ou exclusão pendente. Amarelo quando parcial, com revisão ou impedimento documental. Verde exige avaliação conforme e evidência válida sem NC aberta. Exclusão exige aprovação independente.
- Revisão documental considera documentos sem aprovação ou dentro da janela em dias. Ações vencidas usam prazo da NC aberta. Ritos vencidos sem conclusão são listados individualmente.

## Testes e limites

Executar npm test. O teste scripts/verify-governance-rollback.sql exige a migration 112, uma implantação E2E com itens e membro operacional ou administrador. Executar exclusivamente em homologação com rollback. Não publicar sem validar usuários distintos, autorização externa, transições de rito, snapshot, decisão e parecer no navegador. Um parecer não confere certificação.

# Arquitetura do módulo ISO

Data da revisão: 28/11/2026  
Escopo: núcleo ISO — modelo, serviço, implantação e execução.

## Decisão arquitetural

O módulo deve separar quatro camadas:

```text
Norma modelo → Serviço ISO → Contrato/cliente → Implantação versionada → Execução
```

### Norma modelo

É o cadastro administrativo reutilizável por organização. A estrutura atual é composta por:

```text
standards
├── standard_phases
├── standard_clauses
├── standard_requirements
├── standard_items
├── standard_template_tasks
└── standard_expected_documents
```

As cinco fases padrão são criadas pelo fluxo de criação do modelo:

1. Kickoff;
2. Planejamento;
3. Implantação;
4. Kit Auditoria;
5. Auditoria.

Os itens do modelo possuem tipo de resposta, obrigatoriedade, instruções, ordem, prazo padrão, responsável padrão, documento esperado, evidência e dependência.

### Serviço ISO

O serviço é um item comercial persistido no catálogo/LPU. O vínculo com a norma deve ocorrer por `service_standard_links`, com norma e versão explícitas. O serviço é adicionado ao contrato por `contract_items`.

O contrato é a origem comercial da aplicação. A implantação não deve ser criada apenas por navegação ou por cadastro manual sem contrato.

### Implantação

A implantação representa a execução de uma norma para um cliente específico. Ela mantém:

- cliente;
- contrato e item contratado;
- norma de origem;
- versão utilizada;
- snapshot da estrutura;
- fases, requisitos, itens, tarefas e documentos próprios;
- responsáveis, prazos, evidências, respostas, aprovações e histórico.

Alterações posteriores no modelo não devem alterar uma implantação já criada.

### Execução

A execução utiliza registros próprios da implantação:

- `implementation_phases`;
- `implementation_requirements`;
- `implementation_items`;
- `implementation_tasks`;
- `implementation_documents`;
- `implementation_item_responses`;
- `implementation_evidence`;
- `implementation_questions`;
- `implementation_approvals`;
- `implementation_nonconformities`;
- `implementation_action_plans`;
- `implementation_history`.

O progresso deve ser calculado no backend/RPC, considerando itens ativos e estados persistidos.

## Rotas e telas

- **Normas e modelos**: cadastro administrativo, fases, itens, documentos, histórico, validação e prévia da jornada.
- **Implantações ISO**: execução por cliente, tarefas, responsáveis, prazos, evidências, aprovações, progresso e histórico.
- **Portal**: consulta restrita à implantação do cliente autenticado.
- **Agenda e ritos**: eventos vinculados à implantação, tarefas e reuniões.

## Correções aplicadas nesta revisão

- adicionada a documentação arquitetural do módulo;
- ampliadas as permissões locais do Consultor para executar implantação e documentos;
- ampliada a leitura local do perfil Cliente/Visualizador para implantação e documentos;
- criado o migration `066_implementation_item_dependencies.sql`, com dependência operacional tenant-scoped, índice, foreign key e proteção contra auto dependência;
- endpoint operacional passou a retornar fase atual e próxima ação determinísticas;
- cadastro administrativo passou a exibir validação do modelo e histórico de versões;
- duplicação de itens passou a copiar documentos esperados;
- validações de metadados, responsável e restrições de upload foram reforçadas.

## Pendências estruturais

### P0 — ambiente remoto

As migrations `061` a `066`, especialmente `065` (`standard_items.depends_on_item_id`), ainda não foram confirmadas no Supabase remoto. O projeto configurado não está acessível pela sessão atual da CLI. Portanto, RLS, Storage, foreign keys e isolamento remoto não podem ser declarados homologados.

### P1 — versionamento formal

O código mantém a versão no registro `standards.version` e um histórico de alterações. Ainda falta uma entidade imutável `standard_versions` para permitir múltiplas versões completas e seleção explícita da versão no serviço.

### P1 — dependências da execução

Foi criada a coluna operacional em `implementation_items`, mas a aplicação remota da migration e a cópia automática da dependência precisam ser confirmadas por PostgreSQL. A regra deve bloquear a execução enquanto a dependência não estiver aprovada/concluída.

### P1 — escopo fino de acesso

O tenant é protegido localmente, mas o escopo por cliente atribuído, projeto e papel ainda precisa de teste bilateral com sessões reais e RLS remoto.

### P2 — consistência operacional

O fluxo legado de implantação ainda convive com a central operacional. Deve ser descontinuado após homologação da central, evitando dois caminhos de edição para a mesma implantação.

## Critério de conclusão do núcleo ISO

O núcleo estará pronto somente quando o seguinte fluxo for executado com dados persistidos no Supabase correto:

```text
Lead → Cliente → Contrato → Serviço ISO → Norma modelo →
Implantação → Papéis → Tarefas → Documentos → Agenda →
Aprovações → Progresso → Auditoria
```

Os testes locais atuais passam, mas não substituem a confirmação remota das migrations, RLS, Storage e isolamento entre tenants.


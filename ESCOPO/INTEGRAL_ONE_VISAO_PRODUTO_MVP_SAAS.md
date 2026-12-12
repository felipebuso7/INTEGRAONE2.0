# Integral One
## Visão do Produto e Escopo do MVP SaaS Multi-Tenant

**Versão:** 1.0  
**Data:** 16 de novembro de 2026  
**Status:** Documento-base para reconstrução do produto

---

## 1. Propósito

O Integral One será uma plataforma SaaS para gestão integrada de empresas atendidas por uma organização prestadora de serviços profissionais.

O produto conecta:

> Comercial → Cliente → Contrato → Serviço → Projeto → Equipe → Tarefas → Evidências → Progresso

O MVP deve resolver o fluxo operacional básico com simplicidade, persistência real e segurança. Funcionalidades avançadas somente serão adicionadas depois que o núcleo estiver validado por usuários reais.

## 2. Problema que o produto resolve

Empresas prestadoras de serviços precisam controlar, em um único ambiente:

- oportunidades comerciais;
- clientes e contatos;
- serviços contratados;
- contratos básicos;
- projetos e obras;
- equipes e responsáveis;
- tarefas, prazos e progresso;
- normas, requisitos e documentos de implantação.

O produto deve reduzir planilhas paralelas, perda de histórico, falta de visibilidade e retrabalho entre Comercial, Operação, Qualidade e Gestão.

## 3. Público-alvo

### Usuários internos da organização prestadora

- administrador da plataforma;
- gestor comercial;
- vendedor/comercial operacional;
- gestor de projetos;
- consultor;
- gestor de qualidade;
- operador administrativo.

### Usuários da empresa cliente

- cliente gestor;
- cliente operacional;
- cliente visualizador.

## 4. Princípios do produto

1. **Simplicidade antes de abrangência.** O MVP deve fazer poucas coisas muito bem.
2. **Dados reais sempre.** Nenhuma tela pode declarar sucesso sem persistência.
3. **Segurança no backend.** Ocultar menu não é autorização.
4. **Tenant explícito.** Toda entidade de negócio deve ter escopo organizacional definido.
5. **Histórico preservado.** Conversões e mudanças relevantes devem ser rastreáveis.
6. **Fluxos verticais.** Uma jornada completa vale mais que dezenas de telas isoladas.
7. **Interface orientada à tarefa.** Cada tela deve deixar claro o próximo passo.
8. **Código portátil.** O sistema não deve depender de recursos proprietários desnecessários.
9. **Internacionalização desde o início.** Idioma, moeda, fuso e formato de data não devem ficar gravados nas regras de negócio.
10. **Nenhuma funcionalidade demo em produção.** Se não estiver implementada, deve aparecer como não disponível no ambiente de desenvolvimento, nunca como sucesso falso.

## 5. Definição de sucesso do MVP

O MVP será considerado apto para homologação quando um usuário conseguir, sem intervenção técnica:

1. criar uma conta;
2. criar ou selecionar uma organização;
3. acessar o painel;
4. cadastrar um lead;
5. registrar uma atividade e um follow-up;
6. converter o lead em cliente;
7. cadastrar um serviço;
8. criar um contrato básico com serviço vinculado;
9. criar um projeto;
10. criar e concluir tarefas;
11. cadastrar uma norma com estrutura hierárquica mínima;
12. recarregar a página e encontrar os dados salvos;
13. sair e entrar novamente;
14. comprovar que outra organização não acessa seus dados.

## 6. Escopo obrigatório do MVP

### 6.1 Conta, autenticação e sessão

Implementar:

- cadastro com e-mail e senha;
- login;
- logout;
- recuperação de senha;
- sessão persistente;
- expiração e renovação de sessão;
- usuário ativo/inativo;
- mensagens claras de erro;
- proteção contra tentativas excessivas;
- alteração de senha.

Regras:

- senha nunca será armazenada em texto puro;
- usuário inativo não acessa o sistema;
- tokens e segredos não aparecem no frontend;
- a sessão deve sobreviver ao recarregamento, respeitando expiração.

### 6.2 Organizações e multi-tenancy

No MVP, o termo **organização** representa o tenant lógico do SaaS.

Implementar:

- criação de organização;
- nome legal e nome de exibição;
- país e região principal;
- moeda padrão;
- fuso horário padrão;
- status ativo/inativo;
- usuário proprietário inicial;
- associação de membros;
- seleção da organização ativa quando o usuário possuir mais de uma.

Regra essencial:

> Nenhuma consulta, criação, edição, exclusão, exportação, arquivo ou notificação pode ignorar o tenant ativo e o escopo autorizado do usuário.

### 6.3 Usuários, papéis e permissões

Papéis iniciais:

- `platform_admin` — administração global da plataforma;
- `org_admin` — administração da organização;
- `manager` — gestão operacional e visão ampla da organização;
- `operator` — operação limitada aos registros autorizados;
- `client_manager` — gestão no portal da empresa cliente;
- `client_user` — execução de tarefas atribuídas;
- `viewer` — leitura.

O MVP deve possuir autorização por:

- organização;
- módulo;
- ação;
- carteira ou responsável, quando aplicável;
- projeto, quando aplicável.

A regra deve ser validada no backend e reforçada por RLS quando a consulta for direta ao Supabase.

### 6.4 CRM e leads

Campos mínimos:

- empresa prospectada;
- nome do contato;
- telefone;
- e-mail;
- serviço de interesse;
- valor estimado;
- origem;
- etapa;
- status;
- responsável;
- próximo follow-up;
- observações;
- datas de criação e atualização.

Operações:

- criar;
- listar;
- pesquisar;
- filtrar;
- visualizar;
- editar;
- arquivar;
- registrar atividade;
- transferir responsável;
- converter em cliente.

Regra comercial:

- operador vê somente sua carteira autorizada;
- gestor vê os leads permitidos da organização;
- transferência registra origem, destino, usuário, data e motivo;
- lead convertido deixa de aparecer como oportunidade aberta, mas seu histórico permanece.

### 6.5 Atividades e agenda básica

Implementar uma entidade única de atividade com tipos:

- ligação;
- reunião;
- e-mail;
- tarefa;
- follow-up;
- nota.

Cada atividade pode se relacionar a:

- lead;
- cliente;
- contrato;
- projeto;
- usuário responsável.

Campos mínimos:

- título;
- tipo;
- descrição;
- data e hora;
- duração opcional;
- prioridade;
- status;
- responsável;
- referência de negócio.

Operações:

- criar;
- editar;
- concluir;
- reagendar;
- cancelar;
- listar por período;
- filtrar por responsável, status e tipo.

### 6.6 Clientes e contatos

Campos mínimos do cliente:

- razão social ou nome;
- nome fantasia, quando aplicável;
- identificador fiscal por país;
- país;
- endereço estruturado;
- status;
- responsável interno;
- observações.

Campos mínimos do contato:

- nome;
- cargo/função;
- e-mail;
- telefone;
- tipo de contato;
- principal ou adicional;
- status.

Operações:

- criar;
- editar;
- listar;
- pesquisar;
- visualizar detalhes;
- arquivar;
- consultar contratos, projetos e atividades relacionados.

Conversão lead → cliente deve ser transacional e idempotente: repetir a ação não pode criar duplicidade.

### 6.7 Catálogo de serviços

Campos mínimos:

- código;
- nome;
- descrição;
- categoria;
- unidade de cobrança;
- preço de referência;
- moeda;
- status;
- versão;
- vigência.

Regras:

- serviço de contrato deve vir do catálogo;
- preço usado no contrato deve ser copiado como snapshot;
- mudanças futuras no catálogo não alteram contratos históricos;
- valores devem usar precisão decimal, nunca `float` para cálculo monetário.

### 6.8 Contratos básicos

Campos mínimos:

- cliente;
- número ou código;
- nome;
- data de início;
- data de término opcional;
- status;
- moeda;
- valor contratado;
- observações.

Itens do contrato:

- serviço do catálogo;
- descrição congelada;
- quantidade;
- unidade;
- preço unitário;
- desconto explícito;
- valor final;
- projeto opcional;
- equipe responsável opcional.

Fora do MVP:

- reajustes automáticos;
- parcelas complexas;
- faturamento fiscal;
- boletim de medição;
- cobrança recorrente automática.

### 6.9 Projetos e tarefas

Projeto:

- cliente;
- contrato opcional;
- nome;
- código;
- descrição;
- responsável;
- status;
- início;
- término previsto;
- término real;
- equipe opcional.

Tarefa:

- projeto;
- título;
- descrição;
- responsável;
- prazo;
- prioridade;
- status;
- percentual opcional;
- bloqueio ou observação.

Status mínimos:

- pendente;
- em andamento;
- bloqueada;
- concluída;
- cancelada.

Progresso básico do projeto:

```text
progresso = tarefas concluídas / tarefas não canceladas × 100
```

O cálculo deve ocorrer no backend ou em consulta confiável, não apenas na tela.

### 6.10 Normas e templates mínimos

O MVP deve permitir cadastrar uma estrutura própria da organização, sem copiar texto protegido de normas licenciadas.

Hierarquia:

```text
Norma
└── Fase
    └── Cláusula
        └── Requisito
            └── Item
                └── Tarefa padrão
                    └── Documento esperado
```

Norma:

- nome;
- código;
- versão;
- descrição;
- status.

Cada nível deve possuir, conforme aplicável:

- título;
- descrição;
- instruções;
- ordem;
- prazo padrão;
- responsável padrão;
- status;
- ativo/inativo.

A tela deve usar uma navegação hierárquica clara. O usuário sempre deve saber se está criando norma, fase, cláusula, requisito ou item.

Fora do MVP:

- interpretação automática de normas;
- reprodução de conteúdo licenciado;
- auditoria externa completa;
- geração automática de certificação.

## 7. Fora do escopo do MVP

Não implementar antes da homologação do núcleo:

- financeiro avançado;
- emissão de nota fiscal;
- boletins de medição;
- contas a receber;
- conciliação bancária;
- SESMT;
- treinamentos;
- portal externo completo;
- integrações com ERPs;
- automações complexas de e-mail;
- BI avançado;
- aplicativo mobile nativo;
- inteligência artificial para auditoria;
- múltiplas regiões de banco com replicação ativa.

## 8. Arquitetura SaaS multi-tenant mundial

### 8.1 Camadas

```text
Web app
  ↓
API/BFF autenticado
  ↓
Domínios de negócio
  ↓
Repositórios e serviços
  ↓
PostgreSQL/Supabase + Storage + fila/eventos
```

### 8.2 Estratégia de tenancy

Estratégia inicial recomendada: **banco compartilhado, schema compartilhado e `organization_id` obrigatório**.

Motivos:

- menor custo;
- operação mais simples;
- adequado ao MVP;
- facilita relatórios e manutenção;
- permite evolução futura para isolamento dedicado por cliente enterprise.

Evolução possível:

1. shared database/shared schema para clientes padrão;
2. isolamento lógico reforçado por RLS;
3. database dedicado ou região dedicada para clientes regulados/enterprise.

### 8.3 Regras de isolamento

Todas as tabelas de negócio devem ter:

- `id` UUID;
- `organization_id` UUID;
- `created_at`;
- `updated_at`;
- `created_by`, quando aplicável;
- `archived_at`, quando arquivamento fizer sentido.

Toda política deve considerar:

- usuário autenticado;
- associação à organização;
- papel;
- escopo do recurso.

Testes obrigatórios:

- leitura cruzada por ID;
- edição cruzada por ID;
- exclusão cruzada por ID;
- busca sem filtro explícito;
- exportação;
- download de arquivo;
- notificações;
- endpoints administrativos.

### 8.4 Identidade global

Um usuário deve existir uma única vez na identidade global e ter membros/associações por organização.

Modelo recomendado:

```text
auth.users
  └── user_profiles
        └── organization_members
              ├── roles
              └── project_scopes
```

Isso permite que o mesmo usuário pertença a mais de uma organização sem duplicar sua identidade.

### 8.5 Internacionalização

Preparar desde o MVP:

- idioma do usuário;
- idioma da organização;
- fuso horário da organização;
- fuso horário do usuário;
- moeda ISO 4217;
- país ISO 3166-1;
- locale para datas e números;
- identificador fiscal por país;
- endereço internacional estruturado.

Regras:

- armazenar timestamps em UTC;
- converter apenas na apresentação;
- não armazenar moeda formatada como texto;
- guardar código da moeda junto ao valor;
- não embutir `BRL`, `pt-BR` ou `America/Sao_Paulo` em regras universais.

### 8.6 Auditoria

Eventos importantes devem registrar:

- organização;
- usuário;
- ação;
- entidade;
- identificador da entidade;
- antes/depois, quando permitido;
- data UTC;
- IP e user-agent conforme política de privacidade;
- correlation ID.

## 9. Modelo de dados inicial

Entidades essenciais:

- `user_profiles`;
- `organizations`;
- `organization_members`;
- `roles`;
- `permissions`;
- `member_roles`;
- `leads`;
- `lead_activities`;
- `customers`;
- `customer_contacts`;
- `service_catalog_items`;
- `service_catalog_versions`;
- `contracts`;
- `contract_items`;
- `projects`;
- `project_members`;
- `tasks`;
- `activities`;
- `normative_standards`;
- `normative_phases`;
- `normative_clauses`;
- `normative_requirements`;
- `normative_items`;
- `normative_template_tasks`;
- `normative_expected_documents`;
- `audit_events`.

Restrições essenciais:

- chaves estrangeiras;
- `organization_id NOT NULL` em entidades de negócio;
- índices por `organization_id`;
- índices compostos para buscas frequentes;
- unicidade contextual, nunca global por acidente;
- soft delete/arquivamento onde histórico for necessário;
- constraints de status e datas;
- valores monetários em `numeric`.

## 10. Padrão de API

Formato recomendado:

```text
/api/v1/{resource}
/api/v1/{resource}/{id}
```

Resposta de sucesso:

```json
{
  "data": {},
  "meta": {
    "requestId": "..."
  }
}
```

Resposta de erro:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Revise os campos destacados.",
    "fields": {
      "name": "Informe o nome."
    },
    "requestId": "..."
  }
}
```

Regras:

- validar entrada no backend;
- nunca aceitar `organization_id` do frontend como autoridade;
- derivar organização da sessão e da associação do usuário;
- usar idempotência em conversões e operações sensíveis;
- paginar listas;
- filtrar e ordenar com parâmetros validados;
- não retornar dados de outras organizações nem em erros.

## 11. Padrão de interface

Toda tela de cadastro deve conter:

- título;
- descrição curta;
- breadcrumb ou contexto;
- ação principal;
- cancelar/voltar;
- seções lógicas;
- campos obrigatórios indicados;
- ajuda contextual;
- validação próxima ao campo;
- loading;
- estado vazio;
- mensagem de sucesso;
- mensagem de erro compreensível;
- confirmação para arquivar/excluir;
- tabela ou cards com busca e filtros quando necessário.

O cadastro de norma deve usar painel dividido:

```text
┌──────────────┬─────────────────────────────────────┐
│ Estrutura    │ Detalhes do item selecionado        │
│              │                                     │
│ Norma        │ Título                              │
│  Fases       │ Descrição                           │
│   Cláusulas  │ Responsável                         │
│    Requisitos│ Prazo                               │
│     Itens     │ Status                              │
│              │ [Salvar] [Cancelar]                 │
└──────────────┴─────────────────────────────────────┘
```

Não misturar cadastro de norma, catálogo de serviços e configuração administrativa na mesma tela.

## 12. Testes obrigatórios

### Testes automatizados

- autenticação;
- sessão persistente;
- usuário inativo;
- criação de organização;
- isolamento RLS;
- autorização por papel;
- CRUD de lead;
- conversão idempotente;
- CRUD de cliente;
- contrato com snapshot de serviço;
- projeto e progresso;
- hierarquia de norma;
- validação de campos;
- duplicidade contextual;
- paginação;
- tratamento de erro.

### Teste E2E principal

1. criar usuário;
2. criar organização A;
3. cadastrar lead;
4. registrar atividade;
5. converter em cliente;
6. cadastrar serviço;
7. criar contrato;
8. criar projeto;
9. criar tarefa;
10. concluir tarefa;
11. criar norma, fase, cláusula, requisito e item;
12. recarregar;
13. sair;
14. entrar;
15. confirmar persistência;
16. criar organização B;
17. tentar acessar registros da organização A;
18. confirmar bloqueio.

## 13. Critérios de aceite do MVP

Uma funcionalidade somente será marcada como concluída se:

- existir na interface;
- possuir endpoint real;
- persistir no banco;
- possuir validação frontend e backend;
- respeitar autenticação;
- respeitar autorização;
- respeitar tenant;
- sobreviver ao recarregamento;
- possuir tratamento de erro;
- possuir teste automatizado;
- tiver sido executada no navegador;
- não usar mock ou fallback para declarar sucesso.

## 14. Fases de implementação

### Fase 0 — Contrato do produto

- aprovar este documento;
- congelar o escopo;
- definir perfis;
- definir termos oficiais;
- desenhar fluxos do MVP;
- decidir quais dados existentes serão importados.

### Fase 1 — Fundação

- projeto novo;
- Supabase próprio;
- migrations;
- autenticação;
- organizações;
- membros;
- papéis;
- RLS;
- layout base;
- testes de isolamento.

### Fase 2 — CRM vertical

- lead;
- atividade;
- follow-up;
- conversão;
- cliente;
- testes E2E.

### Fase 3 — Contrato e projeto

- catálogo;
- contrato;
- itens;
- projeto;
- tarefas;
- progresso.

### Fase 4 — Normas

- norma;
- fase;
- cláusula;
- requisito;
- item;
- template de tarefa;
- documento esperado.

### Fase 5 — Homologação

- usuários reais de teste;
- testes por papel;
- teste multi-tenant;
- revisão de UX;
- backup e restauração;
- observabilidade;
- checklist de go-live.

## 15. Regras para uso de agentes de IA

O agente deve:

- ler este documento antes de alterar código;
- trabalhar em uma única frente por vez;
- produzir plano curto antes de cada fase;
- alterar o menor número possível de arquivos;
- testar antes e depois;
- nunca criar mock para encobrir ausência de backend;
- nunca declarar sucesso baseado apenas em build;
- nunca executar migration destrutiva sem aprovação explícita;
- registrar premissas e decisões;
- parar diante de risco de perda de dados;
- manter backlog e critérios de aceite.

## 16. Prompt mestre para iniciar o novo projeto

```text
Você é responsável por construir o Integral One como um SaaS multi-tenant mundial.

Leia integralmente o documento INTEGRAL_ONE_VISAO_PRODUTO_MVP_SAAS.md antes de alterar qualquer arquivo.

Implemente somente a Fase 1 — Fundação.

Não crie telas de CRM, contratos, normas ou financeiro ainda.
Não use mocks, dados fictícios, fallbacks ou sucesso artificial.
Não faça deploy.
Não altere dados de produção.
Não crie tabelas sem organization_id quando forem de negócio.
Não confie no organization_id recebido pelo frontend.

Entregue, com persistência real:

1. autenticação;
2. sessão;
3. organizações;
4. membros;
5. papéis;
6. autorização no backend;
7. RLS;
8. layout base;
9. testes de isolamento entre organizações.

Antes de implementar, produza apenas:

- mapa de arquivos;
- modelo de dados da Fase 1;
- rotas necessárias;
- matriz de permissões;
- critérios de aceite;
- riscos e premissas.

Depois implemente em pequenos lotes. Ao final de cada lote, execute testes automatizados e reteste o fluxo real no navegador.

Não avance para a Fase 2 sem que todos os critérios da Fase 1 estejam comprovadamente aprovados.
```

## 17. Decisão recomendada

O próximo projeto deve nascer com:

- um repositório novo;
- um projeto Supabase novo ou uma cópia explicitamente controlada;
- um ambiente de homologação separado de produção;
- GitHub como fonte oficial do código;
- Vercel apenas como hospedagem do frontend/API compatível;
- este documento versionado no repositório;
- backlog e decisões técnicas versionados;
- nenhum desenvolvimento de módulo antes da aprovação da fundação.

Este documento é o contrato inicial. Qualquer solicitação posterior que contradiga seu escopo deve ser registrada como alteração de produto, não incorporada silenciosamente ao código.

---

# Anexo A — CRM, Clientes, Contratos, Serviços e Portal do Cliente

## A.1 Contexto operacional

O Integral One será utilizado por uma empresa prestadora de serviços profissionais que comercializa, formaliza e executa diferentes modalidades de serviços para seus clientes.

O fluxo principal é:

```text
Prospect no CRM
  → Tratativas comerciais
  → Proposta
  → Aceite
  → Conversão em cliente
  → Contrato
  → Serviços contratados
  → Projeto/operação
  → Portal do cliente
  → Execução, documentos, agenda e acompanhamento
```

A conversão não deve criar estruturas paralelas. O cliente convertido deve preservar o histórico do prospect, a proposta aprovada e a origem comercial.

## A.2 Conceitos de negócio

### Prospect

Empresa ou pessoa em avaliação comercial, ainda não formalizada como cliente.

Um prospect pode possuir:

- contatos;
- oportunidades;
- tratativas;
- atividades;
- propostas;
- documentos comerciais;
- serviços de interesse;
- histórico de mudanças;
- responsável comercial.

### Cliente

Organização com relacionamento formalizado com a prestadora. Um cliente pode possuir vários contratos simultâneos, vários contatos, várias unidades e vários serviços.

### Contrato

Instrumento comercial que autoriza a prestação de um ou mais serviços durante determinada vigência e sob condições definidas.

### Serviço contratado

Instância de um item do catálogo vinculada a um contrato. O serviço contratado possui regras próprias de execução, responsáveis, projeto, periodicidade e portal.

### Projeto ou operação

Unidade prática de execução. Um contrato pode originar um ou vários projetos/operações.

Exemplos:

- um projeto de implantação ISO;
- uma operação mensal de acompanhamento ISO;
- uma turma de treinamento;
- uma obra atendida por técnicos de segurança;
- uma operação de gestão de plataforma de terceiros.

## A.3 CRM — cadastro do prospect

### Objetivo

Registrar e conduzir uma oportunidade comercial até a decisão de aceite, perda ou adiamento.

### Dados do prospect

#### Organização prospectada

- razão social ou nome;
- nome fantasia;
- país;
- identificador fiscal, quando disponível;
- segmento;
- porte;
- cidade e região;
- site;
- origem do prospect;
- observações.

#### Contato principal

- nome;
- cargo;
- e-mail;
- telefone;
- WhatsApp ou canal adicional;
- preferência de contato;
- consentimento e base legal, quando aplicável.

#### Oportunidade

- serviço de interesse;
- descrição da necessidade;
- valor estimado;
- moeda;
- probabilidade;
- etapa do funil;
- previsão de decisão;
- responsável comercial;
- origem;
- próximo follow-up;
- prioridade;
- concorrentes ou alternativas, quando relevante.

### Etapas do funil

Estados iniciais recomendados:

1. Novo prospect;
2. Qualificação;
3. Diagnóstico comercial;
4. Reunião agendada;
5. Escopo em definição;
6. Proposta em preparação;
7. Proposta enviada;
8. Negociação;
9. Aguardando decisão;
10. Aceito;
11. Perdido;
12. Adiado;
13. Convertido em cliente.

A organização poderá configurar nomes adicionais, mas os estados de aceite, perda e conversão devem manter semântica clara.

### Regras do CRM

- todo prospect deve possuir responsável ou fila definida;
- cada mudança de etapa deve registrar usuário e data;
- uma oportunidade perdida deve exigir motivo;
- uma oportunidade adiada deve possuir data de retomada;
- prospect duplicado deve ser identificado por combinação de nome, identificador fiscal, domínio ou contato;
- o sistema deve sugerir vínculo com cadastro existente antes de criar novo registro;
- somente perfis autorizados podem transferir carteira;
- o vendedor operacional vê seus próprios prospects;
- o gestor comercial vê os prospects autorizados da organização;
- nenhum prospect de outro tenant pode aparecer em pesquisa, contador, exportação ou sugestão.

## A.4 Tratativas comerciais

### Atividade comercial

Uma tratativa é uma atividade relacionada ao prospect ou à oportunidade.

Tipos mínimos:

- ligação;
- reunião;
- videoconferência;
- e-mail;
- mensagem;
- visita técnica;
- diagnóstico;
- envio de proposta;
- negociação;
- follow-up;
- nota interna.

Campos:

- título;
- tipo;
- data e hora;
- responsável;
- participantes;
- resumo;
- resultado;
- próximo passo;
- próxima data;
- anexos;
- vínculo com prospect ou oportunidade.

### Próximo passo obrigatório

Ao concluir uma tratativa, o sistema deve permitir registrar:

- o que foi decidido;
- quem ficou responsável;
- qual é o próximo passo;
- quando ele deve ocorrer.

Isso evita que o CRM seja apenas um cadastro sem condução comercial.

## A.5 Propostas

### Objetivo

Formalizar a solução comercial oferecida ao prospect, com serviços, escopo, preço, validade e condições.

### Estrutura da proposta

- número;
- versão;
- prospect;
- contatos destinatários;
- responsável comercial;
- data de emissão;
- validade;
- moeda;
- introdução;
- diagnóstico da necessidade;
- serviços propostos;
- escopo;
- exclusões de escopo;
- premissas;
- cronograma preliminar;
- equipe prevista;
- investimento;
- condições de pagamento;
- validade da proposta;
- documentos anexos;
- observações.

### Itens da proposta

Cada item deve vir do catálogo de serviços, salvo exceção autorizada:

- serviço;
- descrição comercial;
- unidade;
- quantidade;
- preço de referência;
- desconto;
- preço final;
- periodicidade;
- duração estimada;
- projeto previsto;
- equipe prevista.

O preço da proposta deve ser congelado na versão. Alterar o catálogo depois não altera uma proposta já enviada.

### Estados da proposta

- rascunho;
- em revisão;
- aprovada internamente;
- enviada;
- visualizada;
- em negociação;
- aceita;
- recusada;
- expirada;
- cancelada;
- convertida em contrato.

### Aceite e conversão

O aceite deve registrar:

- usuário ou contato que aprovou;
- data e hora;
- versão aceita;
- evidência do aceite;
- observações;
- condições negociadas.

O sistema não deve converter uma proposta recusada, expirada ou cancelada sem ação formal autorizada.

## A.6 Conversão de prospect em cliente

### Fluxo

1. usuário abre a oportunidade aceita;
2. sistema verifica duplicidade de organização;
3. usuário escolhe criar novo cliente ou vincular cliente existente;
4. dados comerciais são revisados;
5. contatos são confirmados;
6. proposta aceita é selecionada;
7. contrato inicial é criado ou preparado;
8. serviços propostos são copiados como itens contratuais preliminares;
9. histórico comercial é preservado;
10. prospect recebe status convertido;
11. cliente passa a aparecer no cadastro de clientes;
12. usuário é direcionado para formalização do contrato.

### Idempotência

Se o usuário repetir a conversão, o sistema deve:

- reconhecer a conversão anterior;
- abrir o cliente já criado;
- não duplicar organização, contato, proposta ou contrato;
- registrar a tentativa repetida apenas no histórico, se necessário.

## A.7 Cadastro de clientes

### Dados cadastrais

- razão social;
- nome fantasia;
- identificador fiscal por país;
- país;
- segmento;
- porte;
- endereço principal;
- unidades, filiais ou obras;
- status;
- origem comercial;
- data de conversão;
- responsável interno;
- equipe responsável;
- observações.

### Contatos do cliente

Um cliente pode possuir vários contatos, com tipos distintos:

- gestor executivo;
- responsável operacional;
- responsável de qualidade;
- responsável por documentos;
- responsável financeiro;
- aprovador;
- contato de emergência;
- contato geral.

Cada contato deve possuir escopo de comunicação. O contato financeiro, por exemplo, não deve receber automaticamente documentos de operação sem autorização.

### Página do cliente

A visão do cliente deve ser organizada em abas ou seções:

1. Resumo;
2. Dados cadastrais;
3. Contatos;
4. Contratos;
5. Serviços contratados;
6. Projetos e operações;
7. Portal e acessos;
8. Documentos;
9. Agenda;
10. Histórico.

## A.8 Catálogo de serviços

O catálogo é a origem oficial dos serviços comercializados.

### Serviços previstos

#### 1. Consultoria e implantação de normas ISO

Modelo de serviço:

- implantação por projeto;
- norma e versão;
- diagnóstico;
- planejamento;
- implantação;
- preparação para auditoria;
- kit de auditoria;
- GED final;
- agenda de ritos;
- responsáveis;
- entregáveis;
- evidências;
- critérios de conclusão.

#### 2. Acompanhamento contínuo de ISO

Modelo recorrente:

- cliente e sistema de gestão;
- calendário mensal;
- reuniões e ritos;
- acompanhamento de indicadores;
- análise de documentos;
- pendências;
- suporte consultivo;
- relatórios periódicos;
- preparação contínua para auditorias.

#### 3. Treinamentos

Modelo de evento:

- treinamento;
- turma;
- instrutor;
- datas;
- local ou modalidade;
- participantes;
- presença;
- materiais;
- avaliação;
- certificado, quando aplicável.

#### 4. Fornecimento de técnicos de segurança

Modelo de alocação:

- cliente;
- obra ou unidade;
- técnico;
- função;
- período;
- jornada prevista;
- supervisor;
- atividades;
- ocorrências;
- documentos;
- substituições.

#### 5. Gestão de ASO e documentação ocupacional

Modelo documental:

- trabalhador ou grupo;
- unidade/obra;
- tipo de documento;
- ASO ou documento relacionado;
- data de emissão;
- validade;
- status;
- pendência;
- responsável;
- evidência anexada.

Dados de saúde ocupacional devem possuir proteção adicional, escopo mínimo e tratamento compatível com LGPD e legislação aplicável. O MVP não deve expor detalhes médicos para perfis que só precisam acompanhar validade documental.

#### 6. Gestão de plataforma de terceiros

Modelo operacional:

- plataforma gerida;
- cliente;
- ambiente ou unidade;
- equipe responsável;
- rotinas;
- indicadores;
- chamados;
- calendário;
- acessos autorizados;
- relatórios;
- documentos.

Não armazenar credenciais de terceiros em campos comuns. Usar cofre ou integração específica quando esse requisito entrar no escopo.

### Configuração do serviço

Cada item do catálogo deve definir um modelo de execução:

```text
project_based
recurring
event_based
allocation_based
document_control
platform_operation
```

O modelo controla quais campos e etapas aparecem na contratação. Um treinamento não deve exigir uma escala mensal de técnicos, e uma implantação ISO não deve ser reduzida a um simples lançamento financeiro.

## A.9 Contratos

### Estrutura

```text
Cliente
└── Contrato
    ├── Itens de serviço
    ├── Condições comerciais
    ├── Projetos/operações
    ├── Equipes
    ├── Contatos autorizados
    └── Documentos
```

### Dados do contrato

- cliente;
- número;
- título;
- tipo;
- status;
- início;
- término;
- renovação, se aplicável;
- moeda;
- valor total;
- condição de pagamento;
- responsável comercial;
- gestor operacional;
- documento assinado;
- versão;
- histórico de alterações.

### Itens contratados

Um contrato pode possuir um ou mais itens:

- serviço do catálogo;
- versão do serviço;
- escopo contratado;
- quantidade;
- unidade;
- preço unitário;
- desconto;
- valor final;
- periodicidade;
- início e término próprios;
- regra de execução;
- regra de medição futura;
- projeto ou operação associada;
- equipe responsável.

### Regras

- cliente pode ter vários contratos;
- contrato pode ter vários serviços;
- serviço pode ter vários projetos, quando autorizado;
- alteração contratual deve criar versão ou aditivo;
- histórico aprovado não deve ser alterado silenciosamente;
- serviço não previsto exige aditivo ou autorização formal;
- operação não pode modificar preço-base do contrato;
- valores devem usar moeda e precisão decimal;
- contrato cancelado não pode gerar novas operações sem reativação formal.

## A.10 Portal do cliente

### Objetivo

O portal permite que o cliente acompanhe e participe da execução dos serviços contratados sem acessar dados de outros clientes, contratos ou operações.

### Acesso

O acesso deve ser:

- por usuário convidado;
- associado à organização cliente;
- limitado a contratos/projetos compartilhados;
- protegido por autenticação;
- controlado por papel;
- auditado;
- revogável;
- sem acesso a configurações internas da prestadora.

### Visão inicial do portal

O cliente deve encontrar:

- serviços ativos;
- projetos em andamento;
- pendências aguardando resposta;
- documentos recentes;
- próximos ritos da agenda;
- progresso das jornadas;
- avisos importantes;
- contatos da equipe responsável.

## A.11 Portal para consultoria e implantação ISO

### Jornada do cliente

```text
Kick-off
  → Planejamento
  → Diagnóstico/implantação
  → Acompanhamento de pendências
  → Kit de auditoria
  → GED final
  → Preparação para auditoria
```

### Kick-off

O cliente poderá:

- consultar objetivo e escopo;
- confirmar participantes;
- informar responsáveis;
- disponibilizar dados iniciais;
- anexar documentos solicitados;
- consultar agenda da reunião;
- registrar dúvidas;
- confirmar o termo de início, quando aplicável.

### Planejamento

O cliente poderá:

- consultar cronograma;
- visualizar fases e marcos;
- confirmar responsáveis;
- consultar prazos;
- responder solicitações;
- acompanhar dependências;
- visualizar o que está bloqueado.

### Implantação

O cliente poderá:

- responder requisitos atribuídos;
- enviar documentos e evidências;
- consultar comentários da consultoria;
- corrigir itens devolvidos;
- acompanhar status;
- visualizar progresso agregado;
- consultar próximos passos.

O cliente não deve editar diretamente conclusões internas da consultoria. Ele pode responder, anexar evidência e solicitar esclarecimento.

### Kit de auditoria

O portal poderá apresentar:

- documentos finais autorizados;
- pendências críticas;
- evidências válidas;
- plano de preparação;
- agenda de ritos;
- responsáveis;
- checklist de prontidão.

### GED final

O GED deve organizar documentos por:

- tipo;
- fase;
- processo;
- requisito;
- versão;
- status;
- data;
- responsável;
- validade.

O cliente só acessa documentos compartilhados com sua organização e dentro do projeto/contrato permitido.

## A.12 Agenda de ritos

Ritos são eventos recorrentes ou programados que sustentam a execução do serviço.

Exemplos:

- reunião de kick-off;
- reunião semanal;
- comitê mensal;
- análise crítica;
- revisão de documentos;
- reunião de acompanhamento;
- auditoria interna;
- reunião de preparação para auditoria.

Cada rito deve possuir:

- título;
- tipo;
- contrato;
- serviço;
- projeto;
- data e hora;
- duração;
- recorrência opcional;
- participantes;
- pauta;
- ata ou registro;
- decisões;
- tarefas geradas;
- status.

O cliente poderá:

- visualizar ritos compartilhados;
- confirmar presença;
- sugerir disponibilidade;
- consultar pauta;
- acessar documentos autorizados;
- acompanhar tarefas derivadas.

## A.13 Relacionamento entre módulos

### Visão comercial

```text
Prospect
  ├── Contatos
  ├── Oportunidades
  ├── Tratativas
  └── Propostas
```

### Após conversão

```text
Cliente
  ├── Contatos
  ├── Contratos
  │   └── Serviços contratados
  │       ├── Projetos/operações
  │       ├── Equipes
  │       ├── Agenda
  │       ├── Tarefas
  │       ├── Documentos
  │       └── Portal do cliente
  └── Histórico comercial
```

## A.14 Critérios de aceite do fluxo completo

O fluxo comercial-operacional será aprovado quando:

1. um usuário autorizado criar um prospect;
2. o prospect possuir responsável e serviço de interesse;
3. atividades e follow-ups forem registrados;
4. uma proposta puder ser criada com itens do catálogo;
5. a proposta puder ser enviada e versionada;
6. o aceite puder ser registrado;
7. o prospect puder ser convertido sem duplicidade;
8. o histórico permanecer disponível;
9. o cliente puder possuir vários contratos;
10. o contrato puder possuir vários serviços;
11. cada serviço puder usar seu modelo de execução;
12. um projeto/operação puder ser criado;
13. o portal puder ser habilitado para contatos autorizados;
14. o cliente puder acessar apenas seus serviços e projetos;
15. documentos e tarefas puderem ser compartilhados com controle de acesso;
16. a agenda de ritos puder ser consultada;
17. os dados persistirem após recarregar;
18. o acesso entre tenants for bloqueado;
19. todas as alterações relevantes forem auditadas.

## A.15 Ordem recomendada de construção

### Sprint Comercial

- prospect;
- contato;
- oportunidade;
- atividade;
- follow-up;
- proposta;
- aceite;
- conversão.

### Sprint Cliente e contrato

- cliente;
- contatos;
- catálogo;
- contrato;
- itens contratados;
- versões;
- documentos contratuais.

### Sprint Operação

- projeto/operação;
- modelo de execução;
- equipe;
- responsáveis;
- tarefas;
- agenda de ritos.

### Sprint Portal ISO

- convite de contato;
- visão do serviço;
- kick-off;
- planejamento;
- solicitações de documentos;
- evidências;
- pendências;
- kit de auditoria;
- GED;
- agenda compartilhada.

### Sprint Serviços especializados

- acompanhamento contínuo ISO;
- treinamentos;
- técnicos de segurança;
- gestão de ASO e documentos;
- gestão de plataformas de terceiros.

## A.16 Premissas importantes

- o cliente pode contratar mais de um serviço;
- cada serviço pode ter um fluxo operacional diferente;
- contrato e serviço contratado são entidades diferentes;
- proposta não é contrato;
- contrato não é projeto;
- projeto não é cliente;
- portal do cliente não é o mesmo que o painel interno;
- documento enviado pelo cliente não significa documento aprovado;
- progresso não deve ser inventado por texto ou indicador visual;
- serviços especializados devem reutilizar cliente, contrato, usuário, documento e agenda, sem duplicar cadastros.

# Integral One
## Plano Técnico de Testes E2E, Migrations e Critérios de Aceite

**Versão:** 1.0  
**Data:** 16 de novembro de 2026  
**Aplicação:** MVP SaaS multi-tenant e fases posteriores

---

## 1. Objetivo

Definir como o Integral One será validado de ponta a ponta antes de homologação e produção.

O plano cobre:

- testes de navegador;
- testes de API;
- persistência PostgreSQL/Supabase;
- autenticação e sessão;
- autorização por papel;
- isolamento entre tenants;
- migrations versionadas;
- regressão;
- critérios objetivos de aceite;
- evidências de homologação;
- critérios de bloqueio e liberação.

O objetivo não é apenas provar que o sistema abre. É provar que o usuário consegue concluir jornadas reais sem perda, vazamento, duplicidade ou sucesso falso.

## 2. Princípios de teste

1. **Testar jornadas verticais.** A tela, API e banco são validados juntos.
2. **Usar dados reais de teste.** Fixtures são permitidas somente em ambientes isolados.
3. **Nunca mascarar falhas.** Mock não substitui integração E2E.
4. **Repetibilidade.** Todo teste deve poder ser executado novamente.
5. **Isolamento.** Cada teste deve controlar seus usuários, tenants e registros.
6. **Independência.** Um teste não deve depender de execução manual anterior.
7. **Evidência.** Falha deve produzir screenshot, trace, resposta HTTP e logs úteis.
8. **Segurança como comportamento.** Autorização e RLS são critérios funcionais.
9. **Dados imutáveis quando necessário.** Contratos, propostas aceitas e históricos devem preservar versões.
10. **Ambiente explícito.** Nenhum teste deve atingir produção por acidente.

## 3. Pirâmide de qualidade

```text
                 Testes E2E no navegador
              / fluxos críticos e permissões \
             /-------------------------------\
            Testes de integração API + banco
          / contratos, RLS, transações, jobs  \
         /-----------------------------------\
                 Testes de domínio
        / regras, cálculos, validações, serviços \
       /---------------------------------------\
                     Testes unitários
```

### Distribuição recomendada

- muitos testes unitários rápidos;
- quantidade intermediária de integração;
- poucos E2E, porém cobrindo todos os fluxos críticos;
- nenhum fluxo crítico validado somente por unit test.

## 4. Ambientes

### 4.1 Local

Uso:

- desenvolvimento;
- testes unitários;
- testes de domínio;
- integração com banco local ou Supabase de desenvolvimento.

Regras:

- sem dados reais;
- seeds identificados como teste;
- variáveis carregadas de arquivo local não versionado;
- logs detalhados permitidos, sem segredos.

### 4.2 CI

Uso:

- execução automática a cada pull request;
- banco PostgreSQL efêmero;
- migrations do zero;
- testes unitários, integração e segurança;
- build.

### 4.3 Homologação

Uso:

- testes de navegador;
- validação de produto;
- testes de e-mail, storage e jobs em modo controlado;
- usuários e tenants de homologação.

### 4.4 Produção

Uso:

- smoke test mínimo pós-deploy;
- consultas de health check;
- nenhuma criação de massa de dados;
- testes destrutivos proibidos.

## 5. Ferramentas recomendadas

O projeto pode usar Playwright, Cypress ou equivalente. A escolha deve ser única no projeto.

Exemplo com Playwright:

```text
tests/e2e/
  auth.spec.ts
  organization.spec.ts
  crm.spec.ts
  customer-contract.spec.ts
  project-task.spec.ts
  norms.spec.ts
  tenant-isolation.spec.ts
  portal.spec.ts
tests/fixtures/
  users.ts
  organizations.ts
  cleanup.ts
playwright.config.ts
```

Requisitos:

- execução headless em CI;
- trace em falha;
- screenshot em falha;
- vídeo opcional para fluxos críticos;
- baseURL por ambiente;
- timeouts explícitos;
- espera por estado real, nunca `sleep` arbitrário como sincronização principal.

## 6. Estratégia de dados para testes

### 6.1 Identificadores

Cada execução deve criar identificadores únicos:

```text
e2e-{runId}-org-a
e2e-{runId}-user-a@example.test
e2e-{runId}-lead-acme
```

### 6.2 Tenants de teste

Para segurança, criar no mínimo:

- Organização A;
- Organização B;
- usuário administrador A;
- usuário operador A;
- usuário administrador B;
- usuário sem acesso a qualquer organização;
- usuário de portal cliente.

### 6.3 Limpeza

Preferência:

1. banco efêmero por execução;
2. schema dedicado por execução;
3. prefixo de dados e cleanup transacional;
4. exclusão seletiva somente de dados com `test_run_id`.

Nunca apagar registros reais para limpar teste.

## 7. Convenções de teste

Cada teste deve declarar:

- objetivo;
- pré-condições;
- usuário;
- tenant;
- dados criados;
- passos;
- resultado esperado;
- evidência;
- limpeza.

Nome recomendado:

```text
[módulo]_[ação]_[condição]_[resultado]
```

Exemplo:

```text
lead_conversion_repeated_request_does_not_duplicate_customer
```

## 8. Plano E2E da fundação

### E2E-AUTH-001 — Cadastro

#### Passos

1. abrir tela de cadastro;
2. informar nome, e-mail e senha válidos;
3. enviar;
4. confirmar resposta de criação;
5. confirmar redirecionamento ou instrução de confirmação;
6. consultar usuário no ambiente de teste.

#### Aceite

- usuário criado uma única vez;
- senha não aparece em banco ou logs;
- e-mail duplicado gera mensagem compreensível;
- campos inválidos não enviam requisição;
- organização não é criada sem regra explícita.

### E2E-AUTH-002 — Login, sessão e logout

1. login com credencial válida;
2. acessar rota protegida;
3. recarregar;
4. abrir nova aba;
5. sair;
6. tentar acessar rota protegida pelo histórico.

Aceite:

- sessão reconhecida após recarregar;
- rota protegida reconhece usuário;
- logout limpa sessão;
- retorno à rota protegida redireciona para login.

### E2E-AUTH-003 — Usuário desativado

1. desativar membro;
2. tentar iniciar nova sessão;
3. invalidar sessão já aberta;
4. tentar consultar API protegida.

Aceite: acesso negado em todos os pontos.

## 9. Plano E2E de organizações e tenant

### E2E-TENANT-001 — Criação da organização

1. usuário autenticado cria organização;
2. sistema cria associação de proprietário;
3. usuário acessa painel da organização;
4. recarrega;
5. confirma organização ativa.

Aceite:

- organização persistida;
- proprietário associado uma única vez;
- contexto ativo não depende somente do frontend.

### E2E-TENANT-002 — Isolamento por leitura

1. usuário A cria lead, cliente, contrato, projeto e documento;
2. usuário B tenta listar;
3. usuário B tenta consultar IDs conhecidos;
4. usuário B tenta buscar por nome e filtros;
5. usuário B tenta exportar.

Aceite: nenhum dado de A aparece para B.

### E2E-TENANT-003 — Isolamento por mutação

1. usuário B envia `organization_id` de A;
2. usuário B altera ID de cliente de A;
3. usuário B altera ID de projeto de A;
4. usuário B tenta arquivar documento de A;
5. usuário B tenta criar relação cruzada.

Aceite:

- todas as ações são recusadas;
- nenhuma alteração parcial fica persistida;
- tentativa é registrada sem expor dados de A.

## 10. Plano E2E do CRM

### E2E-CRM-001 — Criar e editar prospect

Validar:

- campos obrigatórios;
- telefone e e-mail;
- responsável;
- serviço de interesse;
- etapa;
- valor e moeda;
- follow-up;
- observações;
- salvamento;
- edição;
- busca;
- filtro;
- recarregamento.

Aceite: dados aparecem na lista e no detalhe após recarregar.

### E2E-CRM-002 — Tratativas e follow-up

1. abrir prospect;
2. registrar ligação;
3. informar resultado;
4. definir próximo passo;
5. agendar follow-up;
6. concluir follow-up;
7. reagendar.

Aceite:

- histórico preservado;
- atividade aparece na agenda;
- status atualizado;
- próxima ação clara.

### E2E-CRM-003 — Carteira

1. operador A cria lead;
2. operador B tenta consultar;
3. gestor consulta;
4. gestor transfere;
5. operador B consulta após transferência.

Aceite: escopo respeitado e histórico de transferência registrado.

## 11. Plano E2E de proposta e conversão

### E2E-CONVERSION-001 — Proposta

1. criar proposta a partir do prospect;
2. adicionar serviço do catálogo;
3. conferir preço de referência;
4. informar quantidade e desconto;
5. salvar versão;
6. enviar;
7. criar nova versão;
8. aceitar uma versão.

Aceite:

- versão enviada não muda silenciosamente;
- preço fica congelado;
- aceite aponta para versão correta;
- versão recusada não vira contrato automaticamente.

### E2E-CONVERSION-002 — Idempotência

1. converter prospect aceito;
2. repetir clique;
3. repetir requisição com mesma chave de idempotência;
4. recarregar;
5. consultar cliente e contrato.

Aceite: um cliente, uma conversão e nenhum contrato duplicado.

## 12. Plano E2E de clientes, serviços e contratos

### E2E-CONTRACT-001 — Cliente

- criar cliente;
- adicionar dois contatos;
- editar contato principal;
- arquivar contato secundário;
- consultar histórico;
- recarregar.

### E2E-CONTRACT-002 — Múltiplos contratos

1. cliente existente;
2. criar contrato A com serviço ISO;
3. criar contrato B com treinamento;
4. criar contrato C com técnico de segurança;
5. abrir cliente;
6. filtrar contratos por status.

Aceite: contratos permanecem independentes e corretamente relacionados.

### E2E-CONTRACT-003 — Serviços e snapshots

1. cadastrar serviço com preço de referência;
2. criar contrato com o serviço;
3. alterar preço do catálogo;
4. reabrir contrato;
5. verificar preço contratado.

Aceite: o contrato mantém o snapshot original, salvo alteração formal.

## 13. Plano E2E de projetos e tarefas

### E2E-PROJECT-001 — Projeto

1. criar projeto para cliente;
2. vincular contrato;
3. definir responsável;
4. atribuir equipe;
5. recarregar;
6. consultar pelo cliente e pelo contrato.

### E2E-PROJECT-002 — Tarefas e progresso

1. criar cinco tarefas;
2. concluir duas;
3. bloquear uma com justificativa;
4. recarregar;
5. consultar progresso.

Aceite:

- progresso considera somente tarefas válidas;
- tarefa bloqueada tem motivo;
- alteração aparece no projeto e na agenda;
- não há progresso hardcoded.

## 14. Plano E2E de normas e portal ISO

### E2E-NORMS-001 — Template

1. criar norma;
2. criar fase;
3. criar cláusula;
4. criar requisito;
5. criar item;
6. criar tarefa padrão;
7. criar documento esperado;
8. editar item;
9. reordenar;
10. recarregar.

Aceite: árvore hierárquica persiste e mantém ordem.

### E2E-NORMS-002 — Implantação

1. selecionar template;
2. criar implantação para cliente;
3. associar contrato e projeto;
4. gerar cópia operacional;
5. alterar item operacional;
6. confirmar que template original não mudou.

### E2E-PORTAL-001 — Cliente envia evidência

1. convidar usuário cliente;
2. entrar no portal;
3. abrir projeto compartilhado;
4. consultar pendência;
5. enviar documento;
6. acompanhar status pendente;
7. consultor analisa;
8. aprovar ou devolver com comentário.

Aceite: cliente não acessa projetos, contratos ou documentos fora do escopo.

## 15. Testes de API

Para cada endpoint, validar:

- método HTTP;
- autenticação;
- payload válido;
- payload inválido;
- campos desconhecidos;
- ausência de campos obrigatórios;
- duplicidade;
- tenant incorreto;
- papel sem permissão;
- ID inexistente;
- ID de outro tenant;
- paginação;
- ordenação;
- filtros;
- resposta de erro;
- `requestId`;
- persistência após nova consulta.

### Códigos mínimos

| Situação | Código esperado |
|---|---:|
| Sucesso de leitura/criação | 200/201 |
| Payload inválido | 400/422 |
| Sem sessão | 401 |
| Sem permissão | 403 |
| Recurso fora do escopo | 404 |
| Conflito/duplicidade | 409 |
| Falha inesperada | 500 |

## 16. Migrations

### 16.1 Princípios

- toda alteração de schema deve ser migration;
- migrations são imutáveis após aplicadas;
- nunca editar uma migration já aplicada;
- toda migration deve ser revisável;
- migrations devem funcionar em banco vazio;
- migrations devem funcionar em banco com dados de homologação;
- mudanças destrutivas exigem etapa de depreciação;
- RLS e índices fazem parte da migration;
- seed de teste não substitui migration.

### 16.2 Convenção de nomes

```text
YYYYMMDDHHMMSS_descricao_curta.sql
```

Exemplo:

```text
20261116103000_create_organizations_and_members.sql
20261116110000_create_leads_and_activities.sql
20261116113000_add_rls_for_customer_tables.sql
```

### 16.3 Estrutura de migration

Cada migration deve documentar:

- objetivo;
- tabelas afetadas;
- dependências;
- impacto em dados;
- risco;
- estratégia de rollback;
- testes;
- autor/data.

### 16.4 Ordem de migrations do MVP

1. extensões e funções comuns;
2. organizações;
3. perfis e membros;
4. papéis e permissões;
5. RLS da fundação;
6. catálogo de serviços;
7. prospects e atividades;
8. propostas;
9. clientes e contatos;
10. contratos e itens;
11. projetos e equipes;
12. tarefas;
13. normas e hierarquia;
14. documentos e metadados;
15. auditoria;
16. índices e otimizações.

### 16.5 Exemplo de migration segura

```sql
begin;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  customer_id uuid not null references public.customers(id),
  name text not null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_org_customer_idx
  on public.projects (organization_id, customer_id);

alter table public.projects enable row level security;

commit;
```

### 16.6 Alterações destrutivas

Para remover coluna:

1. parar de escrever na coluna;
2. remover leituras do código;
3. monitorar ausência de uso;
4. criar migration posterior para remover;
5. testar backup e rollback.

Não remover coluna diretamente para “fazer o build passar”.

### 16.7 Execução

Pipeline recomendado:

```text
pull request
  → banco efêmero
  → migrations do zero
  → testes SQL/RLS
  → testes de integração
  → build
  → homologação
  → aprovação
  → backup produção
  → migration produção
  → smoke test
```

## 17. Critérios de aceite

### 17.1 Formato

Cada requisito deve possuir:

- ID;
- descrição;
- ator;
- pré-condições;
- ação;
- resultado esperado;
- regra de segurança;
- evidência;
- status.

### 17.2 Exemplo

```text
ID: CRM-LEAD-001
Ator: Comercial operacional
Dado: usuário autenticado e associado à organização
Quando: cria um prospect com campos válidos
Então: o prospect é salvo, aparece na lista e permanece após recarregar
E: outro tenant não consegue consultar o registro
```

### 17.3 Status permitidos

- `PASSOU`;
- `FALHOU`;
- `BLOQUEADO`;
- `NÃO IMPLEMENTADO`;
- `FORA DO ESCOPO`.

Não usar `quase pronto`, `funcionando parcialmente` ou `saudável` como status de aceite.

## 18. Critérios de aceite por domínio

### Autenticação

- usuário cria conta;
- login funciona;
- logout funciona;
- sessão persiste;
- recuperação funciona;
- usuário inativo é bloqueado.

### Tenant

- usuário acessa somente organizações autorizadas;
- RLS bloqueia leitura cruzada;
- API bloqueia mutação cruzada;
- busca e exportação são isoladas.

### CRM

- prospect é criado, editado, pesquisado e arquivado;
- tratativas e follow-ups persistem;
- carteira respeita escopo;
- gestor transfere com histórico.

### Conversão

- proposta é versionada;
- aceite aponta para versão;
- conversão cria ou vincula cliente;
- repetição não duplica;
- histórico permanece.

### Clientes e contratos

- cliente possui vários contratos;
- contrato possui vários serviços;
- preço e moeda são persistidos;
- snapshot do serviço é preservado;
- projeto pode ser associado.

### Projetos

- projeto pertence ao cliente correto;
- tarefas persistem;
- progresso é calculado;
- responsáveis e permissões funcionam.

### Normas

- hierarquia persiste;
- template e implantação são separados;
- itens podem ser editados;
- documentos esperados são vinculáveis;
- progresso usa dados reais.

## 19. Critérios de bloqueio

O release deve ser bloqueado se houver:

- falha P0 ou P1;
- teste E2E crítico falhando;
- RLS não testado;
- acesso cruzado entre tenants;
- migration que não roda do zero;
- migration destrutiva sem aprovação;
- dado que desaparece após recarregar;
- endpoint sem persistência;
- mock em fluxo produtivo;
- botão de ação crítica sem contrato;
- erro de console que impede uso;
- build ou deploy inconsistente;
- ausência de rollback;
- backup não confirmado.

## 20. Relatório de execução

Ao final da execução, registrar:

```text
Produto: Integral One
Versão/commit:
Ambiente:
Data/hora UTC:
Banco/schema:
Migrations aplicadas:
Suíte automatizada:
Suíte E2E:
Testes RLS:
Testes de tenant:
Fluxos PASSOU:
Fluxos FALHOU:
Bloqueios:
Evidências:
Decisão: aprovado | bloqueado
```

## 21. Definição final de pronto

O MVP está pronto para homologação somente quando:

- todos os fluxos críticos possuem teste E2E;
- todas as migrations rodam em banco vazio;
- migrations foram testadas em banco com dados;
- RLS e autorização foram testados;
- o usuário conclui jornadas reais;
- os dados persistem;
- nenhuma tela crítica usa mock;
- nenhum sucesso é artificial;
- regressão foi executada;
- evidências estão registradas;
- pendências estão classificadas;
- nenhum bloqueio crítico permanece.

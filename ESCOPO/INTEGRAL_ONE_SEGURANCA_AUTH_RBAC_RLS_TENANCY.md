# Integral One
## Autenticação, Papéis, Permissões, RLS e Isolamento Multi-Tenant

**Versão:** 1.0  
**Data:** 16 de novembro de 2026  
**Escopo:** fundação de segurança do MVP SaaS

---

## 1. Objetivo

Definir uma fundação de segurança consistente para o Integral One, garantindo que:

- somente usuários autenticados acessem áreas protegidas;
- usuários desativados sejam bloqueados;
- cada usuário opere somente nas organizações autorizadas;
- cada organização enxergue apenas seus próprios dados;
- papéis controlem ações permitidas;
- RLS reforce o isolamento no PostgreSQL/Supabase;
- o backend nunca confie em IDs ou permissões enviados pelo frontend;
- todas as decisões relevantes sejam auditáveis.

Este documento é obrigatório para a implementação da Fase 1. Nenhum módulo de negócio deve ser considerado pronto sem cumprir estas regras.

## 2. Princípio central de segurança

Existem três perguntas independentes para cada requisição:

1. **Identidade:** quem é o usuário?
2. **Organização:** em qual tenant ele está operando?
3. **Autorização:** esse usuário pode executar essa ação nesse recurso?

Autenticação responde somente à primeira pergunta. Login válido não concede acesso global.

## 3. Modelo conceitual

```text
auth.users
   │
   └── user_profiles
          │
          └── organization_members
                 │
                 ├── organizations
                 ├── member_roles
                 └── project_scopes
```

### 3.1 Entidades principais

#### `auth.users`

Gerenciada pelo Supabase Auth. Não duplicar senha ou credencial nessa tabela.

#### `user_profiles`

Dados não sensíveis do usuário:

- `user_id`;
- nome de exibição;
- telefone opcional;
- idioma;
- fuso horário;
- status global;
- data de criação;
- data de atualização.

#### `organizations`

Tenant lógico do SaaS:

- `id`;
- nome legal;
- nome de exibição;
- país;
- moeda padrão;
- fuso horário padrão;
- status;
- proprietário inicial;
- timestamps.

#### `organization_members`

Associação do usuário a uma organização:

- `id`;
- `organization_id`;
- `user_id`;
- status (`invited`, `active`, `suspended`, `removed`);
- cargo opcional;
- data de entrada;
- data de saída;
- convidado por;
- timestamps.

#### `roles`

Papéis configuráveis, com escopo global da plataforma ou da organização.

#### `permissions`

Permissões atômicas no formato:

```text
{module}.{resource}.{action}
```

Exemplos:

```text
crm.leads.read
crm.leads.create
crm.leads.update
crm.leads.archive
contracts.contracts.read
norms.templates.manage
organization.members.invite
```

#### `member_roles`

Associação entre membro e papel, sempre com escopo explícito.

#### `project_scopes`

Escopo opcional para restringir um membro a projetos específicos.

## 4. Autenticação

### 4.1 Método inicial

O MVP utilizará Supabase Auth com:

- e-mail e senha;
- recuperação de senha;
- alteração de senha;
- confirmação de e-mail conforme política da organização;
- sessão persistente;
- refresh token gerenciado pelo cliente oficial;
- logout local e remoto quando necessário.

Provedores sociais não fazem parte do primeiro corte, mas a arquitetura não deve impedir sua inclusão futura.

### 4.2 Fluxo de cadastro

1. usuário informa nome, e-mail e senha;
2. frontend valida formato e requisitos básicos;
3. Supabase Auth cria a identidade;
4. backend cria ou completa `user_profiles`;
5. usuário cria uma organização ou aceita convite;
6. backend cria `organization_members` com status adequado;
7. o primeiro usuário da nova organização recebe `org_admin`;
8. toda operação é registrada em auditoria.

O frontend não pode criar diretamente uma associação administrativa sem que o backend valide a condição de proprietário ou convite.

### 4.3 Requisitos de senha

Requisitos mínimos recomendados:

- mínimo de 12 caracteres;
- impedir senha igual ao e-mail;
- permitir frases longas;
- não exigir regras arbitrárias que reduzam usabilidade;
- nunca registrar senha em logs;
- nunca retornar senha em respostas de API.

### 4.4 Login

Após login, o cliente deve:

1. obter a sessão;
2. consultar o perfil;
3. consultar organizações ativas;
4. escolher a organização ativa ou solicitar seleção;
5. carregar permissões efetivas;
6. liberar apenas rotas autorizadas.

A aplicação não deve exibir dados de negócio enquanto a organização ativa ainda não estiver resolvida.

### 4.5 Logout

O logout deve:

- invalidar a sessão no cliente;
- limpar organização ativa;
- limpar caches sensíveis;
- cancelar requisições pendentes quando possível;
- redirecionar para a tela de login;
- impedir retorno a telas protegidas pelo botão voltar.

### 4.6 Recuperação de senha

Regras:

- sempre responder de forma que não revele se um e-mail existe;
- aplicar rate limit;
- usar link de uso único e expiração;
- validar domínio/redirect permitido;
- registrar tentativa sem armazenar token em claro;
- nunca mostrar token de recuperação na tela.

## 5. Sessão e contexto de segurança

Cada requisição autenticada deve produzir um contexto interno semelhante a:

```ts
{
  userId: string,
  organizationId: string,
  memberId: string,
  roleIds: string[],
  permissionKeys: string[],
  projectIds: string[] | null,
  sessionId: string,
  requestId: string
}
```

Esse contexto deve ser derivado no servidor a partir do token e do banco.

Nunca aceitar do frontend como autoridade:

- `organization_id`;
- `role`;
- `permission`;
- `is_admin`;
- `user_id`;
- `member_id`.

Esses valores podem existir como filtros de interface, mas devem ser ignorados ou conferidos no backend.

## 6. Papéis do MVP

### 6.1 `platform_admin`

Escopo global limitado à administração da plataforma.

Pode:

- administrar configurações globais;
- consultar organizações conforme política interna;
- suspender organização por procedimento formal;
- acessar auditoria técnica necessária.

Não deve acessar dados comerciais de clientes por padrão. Acesso de suporte deve ser temporário, justificado e auditado.

### 6.2 `org_admin`

Escopo de uma organização.

Pode:

- editar dados da organização;
- convidar e desativar membros;
- atribuir papéis permitidos;
- administrar configurações da organização;
- acessar todos os módulos liberados para o tenant.

Não pode:

- alterar dados de outra organização;
- conceder `platform_admin`;
- alterar políticas globais da plataforma.

### 6.3 `manager`

Pode operar os módulos da organização e visualizar registros necessários à gestão, conforme permissões atribuídas.

### 6.4 `operator`

Opera registros próprios ou explicitamente atribuídos. Não recebe acesso global por padrão.

### 6.5 `client_manager`

Usuário externo vinculado a uma organização cliente. Acesso limitado aos clientes, contratos, projetos e tarefas compartilhados com ele.

### 6.6 `client_user`

Pode consultar e responder tarefas ou solicitações atribuídas. Não acessa valores comerciais, usuários internos ou configurações administrativas, salvo concessão explícita.

### 6.7 `viewer`

Somente leitura nos recursos permitidos. Não pode criar, editar, arquivar, convidar ou alterar configurações.

## 7. Matriz de permissões mínima

| Recurso | platform_admin | org_admin | manager | operator | client_manager | client_user | viewer |
|---|---:|---:|---:|---:|---:|---:|---:|
| Organização | gerenciar | gerenciar | ler | ler | ler limitado | ler limitado | ler |
| Membros | gerenciar conforme política | gerenciar | ler | não | não | não | não |
| Papéis | global | atribuir permitidos | solicitar | não | não | não | não |
| Leads | suporte auditado | gerenciar | gerenciar | próprios | não | não | leitura limitada |
| Clientes | suporte auditado | gerenciar | gerenciar | atribuídos | atribuídos | atribuídos | leitura |
| Serviços | global/configuração | gerenciar | gerenciar | ler | ler compartilhados | ler compartilhados | ler |
| Contratos | suporte auditado | gerenciar | gerenciar | ler atribuídos | ler autorizados | não por padrão | ler |
| Projetos | suporte auditado | gerenciar | gerenciar | atribuídos | autorizados | atribuídos | ler |
| Tarefas | suporte auditado | gerenciar | gerenciar | atribuídas | autorizadas | atribuídas | ler |
| Normas/template | global/configuração | gerenciar | gerenciar | ler | ler compartilhado | ler compartilhado | ler |
| Auditoria | técnica | tenant | tenant | próprios | próprios | próprios | conforme política |

Esta matriz é um ponto inicial. A implementação deve usar permissões atômicas, não condicionais espalhados pelo frontend.

## 8. Autorização no backend

### 8.1 Pipeline obrigatório

Toda rota protegida deve executar nesta ordem:

```text
1. extrair token
2. validar sessão
3. carregar usuário
4. resolver organização ativa autorizada
5. carregar membro
6. carregar papéis e permissões
7. validar permissão da ação
8. validar escopo do recurso
9. executar consulta tenant-scoped
10. registrar evento sensível
```

### 8.2 Falhas de autorização

Usar respostas consistentes:

- `401 UNAUTHENTICATED` — não há sessão válida;
- `403 FORBIDDEN` — sessão válida, mas sem permissão;
- `404 NOT_FOUND` — recurso não existe ou não pertence ao escopo visível.

Para reduzir enumeração de dados, uma tentativa de acessar um ID de outro tenant pode responder `404`, sem revelar que o registro existe.

## 9. Isolamento por tenant

### 9.1 Regra de dados

Toda tabela de negócio deve possuir:

```sql
organization_id uuid NOT NULL REFERENCES public.organizations(id)
```

Exceções somente para tabelas realmente globais, como catálogo público de permissões. Exceções devem ser documentadas.

### 9.2 Consultas

Nunca fazer:

```sql
select * from leads where id = $1;
```

Fazer:

```sql
select *
from leads
where id = $1
  and organization_id = $organization_id;
```

Melhor ainda: aplicar RLS e usar uma função/repositório que não permita omitir o contexto.

### 9.3 Criação

O `organization_id` deve vir do contexto autenticado no servidor:

```ts
const organizationId = securityContext.organizationId;
await repository.create({
  ...validatedInput,
  organizationId,
});
```

Se o payload enviar outro tenant, ignorar e registrar tentativa suspeita quando apropriado.

### 9.4 Relações entre tenants

Não permitir relações cruzadas acidentais:

- cliente e contrato devem pertencer à mesma organização;
- contrato e projeto devem pertencer à mesma organização;
- tarefa e projeto devem pertencer à mesma organização;
- membro e projeto devem pertencer à mesma organização.

Usar validação no serviço e constraints/triggers quando necessário.

## 10. RLS no Supabase/PostgreSQL

### 10.1 Requisitos

RLS deve estar habilitado em toda tabela de negócio exposta ao cliente Supabase.

```sql
alter table public.leads enable row level security;
alter table public.customers enable row level security;
alter table public.projects enable row level security;
```

Ativar também `FORCE ROW LEVEL SECURITY` quando o modelo de conexão exigir e após validar o comportamento do papel usado pela aplicação.

### 10.2 Função de associação

Criar função estável para verificar associação:

```sql
create or replace function public.is_org_member(target_org uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = target_org
      and m.user_id = auth.uid()
      and m.status = 'active'
  );
$$;
```

Requisitos da função:

- `security definer` somente quando necessário;
- `search_path` fixo;
- proprietário confiável;
- sem privilégio excessivo;
- teste específico contra abuso.

### 10.3 Política base de leitura

Exemplo:

```sql
create policy leads_select_same_org
on public.leads
for select
to authenticated
using (public.is_org_member(organization_id));
```

### 10.4 Política base de inserção

```sql
create policy leads_insert_same_org
on public.leads
for insert
to authenticated
with check (public.is_org_member(organization_id));
```

O backend ainda deve definir o tenant. A política é uma segunda barreira, não substituto da autorização de domínio.

### 10.5 Política de atualização

```sql
create policy leads_update_same_org
on public.leads
for update
to authenticated
using (public.is_org_member(organization_id))
with check (public.is_org_member(organization_id));
```

Quando houver restrição por papel, adicionar função específica:

```sql
public.has_org_permission(organization_id, 'crm.leads.update')
```

### 10.6 Política de exclusão

Preferir arquivamento a exclusão física. Se exclusão for permitida:

```sql
create policy leads_delete_same_org
on public.leads
for delete
to authenticated
using (
  public.has_org_permission(organization_id, 'crm.leads.archive')
);
```

## 11. Funções auxiliares de RLS

Recomenda-se criar funções centralizadas:

- `current_user_id()`;
- `is_org_member(organization_id)`;
- `has_org_role(organization_id, role_key)`;
- `has_org_permission(organization_id, permission_key)`;
- `can_access_project(project_id)`;
- `can_access_customer(customer_id)`.

Essas funções devem:

- ser pequenas;
- ter testes SQL;
- não executar lógica imprevisível;
- evitar recursão entre políticas;
- ter índices adequados;
- não expor informações de outros tenants.

## 12. Escopo por projeto

Quando um usuário não puder ver toda a organização, o acesso deve ser filtrado por associação:

```text
organization_members
  └── project_scopes
          └── projects
```

Regra:

- `org_admin` e `manager` podem receber visão organizacional;
- `operator` vê somente projetos atribuídos;
- `client_manager` vê somente projetos compartilhados;
- `client_user` vê somente tarefas explicitamente atribuídas.

Não implementar escopo somente no frontend.

## 13. Auditoria e segurança operacional

Registrar, no mínimo:

- login bem-sucedido;
- login recusado;
- logout;
- recuperação de senha solicitada;
- convite criado/aceito/recusado;
- membro ativado/desativado;
- papel atribuído/removido;
- organização alterada;
- tentativa de acesso negada;
- troca de organização ativa;
- alterações de dados sensíveis.

Não registrar:

- senha;
- access token;
- refresh token;
- chave privada;
- valor completo de segredo.

## 14. Rate limiting e proteção

Aplicar limites em:

- login;
- recuperação de senha;
- convite;
- criação de tokens;
- endpoints de exportação;
- uploads;
- operações de alto custo.

Em produção multi-instância, não depender apenas de memória local do processo. Usar provedor compartilhado ou gateway apropriado.

## 15. Testes obrigatórios de segurança

### 15.1 Autenticação

- cadastro válido;
- e-mail duplicado;
- senha inválida;
- login válido;
- senha incorreta;
- usuário inativo;
- logout;
- sessão expirada;
- refresh;
- recuperação de senha;
- rate limit.

### 15.2 Autorização

- cada papel acessa somente ações permitidas;
- usuário sem permissão recebe `403` ou resposta equivalente;
- cliente não acessa administração;
- viewer não edita;
- operator não acessa carteira alheia.

### 15.3 Isolamento entre tenants

Criar organização A e B e testar:

- listar dados de A usando usuário de B;
- buscar ID de A usando usuário de B;
- alterar payload para trocar `organization_id`;
- editar recurso de A;
- excluir/arquivar recurso de A;
- baixar documento de A;
- exportar dados de A;
- usar filtros vazios ou globais;
- acessar URL direta de recurso de A;
- consultar relatórios e notificações.

Todos devem falhar com segurança.

### 15.4 Teste SQL/RLS

Cada tabela de negócio deve possuir testes que comprovem:

- leitura permitida no tenant correto;
- leitura negada no tenant incorreto;
- inserção com tenant autorizado;
- inserção forçando tenant diferente;
- atualização cruzada;
- exclusão cruzada;
- papel sem permissão;
- usuário removido da organização.

## 16. Checklist de implementação

### Identidade

- [ ] Supabase Auth configurado;
- [ ] redirects de produção e homologação definidos;
- [ ] recuperação de senha testada;
- [ ] sessão persistente testada;
- [ ] logout testado;
- [ ] usuário inativo bloqueado.

### Organização

- [ ] `organizations` criada;
- [ ] `organization_members` criada;
- [ ] primeiro proprietário definido;
- [ ] convite seguro implementado;
- [ ] troca de organização validada;
- [ ] organização ativa nunca vem apenas do frontend.

### RBAC

- [ ] permissões catalogadas;
- [ ] papéis criados;
- [ ] associação membro-papel criada;
- [ ] backend valida permissões;
- [ ] frontend apenas reflete autorização;
- [ ] atribuição de papel auditada.

### RLS

- [ ] RLS habilitado em tabelas de negócio;
- [ ] políticas de select;
- [ ] políticas de insert;
- [ ] políticas de update;
- [ ] políticas de delete/archive;
- [ ] funções auxiliares testadas;
- [ ] nenhuma tabela crítica sem política;
- [ ] índices de tenant criados.

### Testes

- [ ] testes de autenticação;
- [ ] testes de autorização;
- [ ] testes de isolamento por API;
- [ ] testes SQL/RLS;
- [ ] teste E2E com duas organizações;
- [ ] testes após recarregar;
- [ ] testes sem sessão;
- [ ] testes de IDs forjados.

## 17. Critérios de aceite

Esta fundação só será aprovada quando:

1. usuário novo conseguir se cadastrar;
2. usuário conseguir entrar e sair;
3. sessão sobreviver ao recarregamento;
4. usuário inativo for bloqueado;
5. organização puder ser criada;
6. membro puder ser convidado e desativado;
7. papel puder ser atribuído conforme regra;
8. backend rejeitar ação sem permissão;
9. RLS impedir leitura cruzada;
10. RLS impedir alteração cruzada;
11. RLS impedir exclusão cruzada;
12. alteração manual de IDs não burlar o isolamento;
13. logs não exporem segredos;
14. os testes automatizados passarem;
15. o fluxo for validado no navegador em ambiente de homologação.

## 18. Regra de parada segura

A implementação deve parar e registrar bloqueio se:

- a migration puder apagar ou corromper dados;
- houver dúvida sobre o tenant proprietário de dados existentes;
- uma política RLS puder expor registros;
- uma chave ou credencial necessária não estiver disponível;
- o comportamento de produção não puder ser validado com segurança.

Não contornar um bloqueio de segurança com mock, bypass, service role exposta ou desativação de RLS.


# SEGREGAÇÃO-01 — matriz de perfis e permissões

## Estado atual

O backend reconhece hoje as chaves persistidas `admin`, `manager`, `commercial`, `operational` e `viewer` em `organization_members.profile_key`. A matriz canônica está em `src/security.js` (`PROFILE_MATRIX`) e é exposta somente a usuários autenticados por `GET /api/permissions`.

Cada requisição continua derivando a organização ativa da sessão e sendo limitada por autorização no backend e RLS. Nenhum perfil recebe acesso a outro tenant por esta matriz.

## Perfis obrigatórios

| Perfil | Escopo | Acesso efetivo | Estado |
| --- | --- | --- | --- |
| Administrador Master | tenants autorizados | administração, CRM, catálogo, contratos, projetos, ISO e operação | usa `admin`; não é superusuário global |
| Administrador da organização | tenant ativo | administração completa do tenant | usa `admin` |
| Comercial | carteira/tenant CRM | leads, atividades, clientes, contatos, catálogo em leitura e contratos em leitura | usa `commercial`; sem ISO, operação interna, GED administrativo ou medições |
| Financeiro | tenant ativo | contratos, catálogo em leitura, medições em leitura/revisão e documentos em leitura | pendente de chave persistida e guards de registros atribuídos |
| Consultor | registros atribuídos | clientes, projetos, ISO, documentos e agenda em leitura | pendente de chave persistida e guards de atribuição |
| Auditor | registros atribuídos | somente leitura de clientes, projetos, ISO, documentos e agenda | pendente de chave persistida e guards de atribuição |
| Gestor de Projetos | registros atribuídos | projetos, tarefas, equipes, agenda e progresso | pendente de chave persistida e guards de atribuição |
| Cliente/Visualizador | portal do próprio cliente | somente portal e dados explicitamente compartilhados | portal/RLS; não recebe permissões internas |
| Operacional | operação atribuída/tenant | execução de projetos, ISO e operação conforme permissões existentes | usa `operational` |

## Pendência de persistência

O constraint remoto de `organization_members.profile_key` ainda aceita somente as cinco chaves legadas. Não é seguro mapear Financeiro, Consultor, Auditor ou Gestor de Projetos para `manager`, `operational` ou `viewer`, pois isso ampliaria acesso. A criação dessas chaves exige migration versionada com guards de atribuição e aplicação confirmada no Supabase.

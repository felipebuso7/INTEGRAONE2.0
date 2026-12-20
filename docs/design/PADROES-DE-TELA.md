# Padrões de tela

## Lista

1. Breadcrumb opcional e discreto.
2. PageHeader: título, descrição curta e botão primário alinhado à direita.
3. Toolbar: busca com largura mínima 280px, filtros explícitos, limpar filtros.
4. Tabela com colunas de negócio; IDs técnicos somente em detalhe administrativo.
5. Ações por registro: visualizar, editar, arquivar conforme permissão.
6. Loading preserva dimensões; vazio explica “ainda não há registros” e oferece ação.
7. Paginação informa faixa e total real; erro oferece tentar novamente.

## Criação e edição

- Preferir página dedicada para contratos/projetos e drawer para registro curto.
- Seções: dados essenciais → relacionamento → operação → observações.
- Labels acima dos campos; ajuda abaixo; erro imediatamente abaixo.
- Rodapé fixo do formulário: Cancelar à esquerda, Salvar à direita.
- Bloquear duplo envio e preservar dados em erro.
- Confirmar arquivamento com nome do registro e consequência.

## Detalhe

- PageHeader com voltar, status e ações autorizadas.
- Resumo acima da dobra; abas: dados, relacionamentos, documentos, histórico.
- Histórico sempre append-only visualmente; nunca misturar com edição.

## Dashboard

- Contexto no header: organização, tenant, período e perfil traduzido.
- Hero com próxima ação real, não número decorativo.
- Indicadores clicáveis com origem.
- Atenção priorizada por urgência.
- Jornada com progresso calculado de registros persistidos.

## Login

- Rota pública sem sidebar, breadcrumb, tenant, UUID ou cadastro público.
- Desktop em duas colunas; formulário entre 400–460px.
- Mobile vira uma coluna, com painel institucional compacto e sem overflow.
- Recuperação em estado/rota separado.
- Erro não revela existência do e-mail; limpa senha e mantém e-mail.

## Sidebar e Topbar

Grupos únicos e sem duplicação:

1. Visão geral — Dashboard
2. Comercial — Leads, Atividades, Clientes, Contratos
3. Catálogo e serviços — LPU, Serviços contratados
4. Operação — Projetos, Tarefas, Agenda
5. Documentos — GED, Evidências
6. Gestão ISO — Normas, Implantações, Requisitos
7. Administração — Organização, Usuários, Perfis, Identidade visual, Auditoria

O Portal do cliente deve ser uma experiência separada para client_viewer, não um item administrativo genérico. A lista final deve vir da permissão real do backend; URL direta deve retornar acesso negado.

Desktop usa sidebar fixa, sempre expandida e sem controle de recolhimento. Mobile usa drawer com backdrop, fecha após navegação e mantém foco no botão de abertura. O item ativo usa fundo, barra lateral e aria-current, não apenas cor.


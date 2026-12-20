# Design System — especificação

## Tokens

Fonte de verdade futura: um bloco de tokens global, não CSS por tela. Os tokens da direção visual devem ser expostos como CSS custom properties e consumidos por todos os componentes.

## Componentes

| Componente | Variantes | Estados obrigatórios | Critério |
|---|---|---|---|
| Button | primary, secondary, tertiary, danger, icon | hover, focus, pressed, disabled, loading | largura estável durante loading; ação real |
| Input | text, email, password, search | focus, error, disabled, readonly | label persistente, ajuda e erro associados |
| Select | single, multi | focus, error, disabled, loading | opção vazia compreensível; teclado |
| Textarea | short, long | focus, error, disabled | contador quando houver limite |
| Field | label, required, help, error | normal, error, disabled | label e aria-describedby |
| DatePicker | date, datetime | loading, error, disabled | não expor input nativo cru sem contexto |
| MoneyInput | BRL | invalid, min/max, disabled | valor formatado e payload numérico distinto |
| PhoneInput | BR | invalid, disabled | máscara sem bloquear edição |
| Card | default, interactive, highlighted | hover, focus | não usar card clicável sem indicação |
| Table | compact, comfortable | loading, empty, error | cabeçalho, ordenação, ações e responsividade |
| Badge | neutral, success, warning, danger, info | normal | texto compreensível, não apenas cor |
| Tabs | underline, pill | active, focus, disabled | aria-selected e foco |
| Modal/Drawer | confirm, form, detail | open, loading, error | foco preso, Escape, mobile |
| Toast | success, error, info | enter, dismiss | não substituir erro junto ao campo |
| EmptyState | contextual | action/no-action | explica causa e próximo passo |
| Skeleton | text, card, table | loading | não parecer dado real |
| PageHeader | title, description, primary action | loading/no-action | uma ação principal |
| Breadcrumbs | root + path | current, focus | não duplicar o título |
| Sidebar | expandida no desktop/notebook, drawer no mobile | active, hover, focus | um inventário de rotas |
| Topbar | tenant, user, actions | loading, menu open | perfil amigável, logout visível |
| UserMenu | profile, settings, logout | open, focus | Minha conta fica aqui, não no Dashboard |

## Regras de implementação

1. Não criar variação visual por tela quando a semântica é a mesma.
2. Toda ação mutável deve ter loading, erro contextual e confirmação quando destrutiva.
3. Todo componente deve funcionar com teclado e alvo de toque mínimo de 44×44px.
4. Estado vazio nunca deve ser um 0 sem explicação.
5. O sucesso só aparece após resposta persistida do backend.
6. Componentes devem aceitar conteúdo real e não conter arrays de demonstração.


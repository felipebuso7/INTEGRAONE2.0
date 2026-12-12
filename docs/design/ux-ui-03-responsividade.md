# Checklist de responsividade e acessibilidade — UX/UI 03/03

Data: 2026-11-26.

| Viewport | Código responsivo | Prova visual E2E |
|---|---|---|
| 320×844 | Implementado por media queries e contenção de overflow | Pendente por suíte completa |
| 360×844 | Implementado | Pendente |
| 375×844 | Implementado | Pendente |
| 390×844 | Implementado | Pendente |
| 414×896 | Implementado | Pendente |
| 768×1024 | Implementado | Pendente |
| 1024×768 | Implementado | Pendente |
| 1280×720 | Implementado | Pendente |
| 1440×900 | Implementado; login, busca e navegação comercial testados | Parcial |

Checklist aplicado no código:

- foco visível e área mínima de controles;
- menu mobile recolhível;
- tabelas com rolagem contida;
- conteúdo principal sem `min-width` herdado;
- drawer e formulários com largura fluida;
- preferência por movimento reduzido;
- estados de loading, vazio, erro e sucesso preservados.

Não foram declarados contraste e ausência de sobreposição em todos os viewports porque a matriz visual completa depende das credenciais E2E e da execução integral.

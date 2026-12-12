# Next sprint — recovery closure

Data: 2026-11-26

## Ordem obrigatória

1. Corrigir o bootstrap E2E: capturar a causa da resposta de sessão/permissões que deixa `data-auth-state=bootstrap-error`; validar usuário, tenant e configuração sem inserir credenciais no repositório.
2. Tornar o runner E2E autossuficiente: subir um servidor controlado por `webServer`/fixture, aguardar health check e encerrar somente o processo filho criado pelo teste.
3. Reexecutar primeiro os testes administrativos e de login; depois toda a suíte de 29 E2E.
4. Revalidar CUA/Playwright em desktop, tablet e celular, com console e rede.
5. Só então atualizar a classificação e iniciar homologação formal.

## Critério de saída

- E2E completo sem falhas ou com defeitos classificados e corrigidos;
- login e bootstrap em `ready` para todos os perfis homologados;
- nenhuma tela contaminada;
- refresh e rotas diretas funcionando;
- evidência visual e de console/rede anexada;
- nenhuma alteração de dados produtivos.

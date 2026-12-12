# Auditoria de usabilidade das telas

## Correções aplicadas

- navegação agora identifica a seção ativa com `aria-current`;
- tabelas passaram a ter rolagem horizontal em telas estreitas;
- layout móvel recebeu navegação em grade e melhor distribuição dos campos;
- `textarea` recebeu dimensionamento consistente;
- botões em processamento ficam desabilitados para evitar duplo envio;
- carregamentos de organizações, usuários e catálogo exibem estado explícito;
- mensagens de erro não expõem detalhes técnicos do Supabase;
- perfis sem `members.manage` não veem navegação administrativa, reduzindo cliques que terminariam em `403`;
- perfil comercial passou a aparecer na edição de membros;
- a tela LPU informa claramente quando a estrutura do Supabase não está aplicada, em vez de apresentar somente erro genérico;
- respostas vazias continuam distinguindo “nenhum registro” de “falha de carregamento”.

## Persistência

As ações de criação, edição e arquivamento continuam chamando endpoints reais do backend. Não foram adicionados dados locais, arrays de substituição ou sucessos artificiais.

A persistência real foi confirmada por inspeção de código e contratos de endpoint para os módulos disponíveis. A validação completa no Supabase permanece bloqueada para o catálogo porque as tabelas correspondentes ainda retornam HTTP 404 no ambiente remoto.

## Validação

- aplicação local reiniciada em `localhost:3000`;
- HTML servido após a correção contém estados de carregamento, responsividade e mensagem operacional do catálogo;
- typecheck, lint, build e testes automatizados aprovados;
- 26 testes aprovados e 1 teste de login real pulado por falta de credenciais E2E.

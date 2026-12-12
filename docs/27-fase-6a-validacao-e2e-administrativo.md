# Fase 6A — Validação E2E administrativa

## Confirmado

- Migration `005_admin_profiles.sql` aplicada no Supabase real.
- Usuário administrador real abriu a tela de Usuários.
- Usuário real do segundo tenant foi associado pela tela administrativa.
- Perfil Operacional foi exibido e a edição de nome foi persistida após a correção do formulário.
- O controle de status Ativo/Inativo e o diálogo de confirmação foram adicionados à interface.
- Typecheck, lint, build e testes contratuais foram executados.

## Não confirmado

- A confirmação posterior do estado Inativo e a tentativa de login do usuário desativado não foram observadas até o fim.
- A validação navegacional dos perfis Comercial e Operacional contra endpoint administrativo não foi concluída.

## Bloqueio

O controle do navegador perdeu a conexão após a confirmação JavaScript de desativação (`Emulation.setFocusEmulationEnabled`/timeout CDP). Sem observar o retorno persistido, o bloqueio de login e o 403 do endpoint, a fase não pode ser aprovada.

## Próxima ação

Reabrir uma sessão limpa, concluir a sequência desativar → login bloqueado → reativar → login permitido e testar os perfis Comercial/Operacional, registrando status HTTP e evidência após recarregar.

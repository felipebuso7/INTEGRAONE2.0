# Integral One V2 — Validação de recuperação por e-mail

## Confirmado

- O endpoint existe e não revela se um e-mail está cadastrado quando o provedor está configurado.
- Tokens são hashados, expiram, são de uso único e invalidam sessões após redefinição.
- Sem configuração, o endpoint retorna bloqueio operacional `503` e não registra envio artificial.
- A UI exibe a mensagem de bloqueio real.

## Bloqueio externo

`BLOQUEIO EXTERNO — provedor de e-mail não configurado`.

`EMAIL_PROVIDER`, `EMAIL_FROM` e `EMAIL_API_KEY` estão ausentes. Nenhum provedor foi escolhido, nenhuma conta foi criada e nenhum e-mail foi enviado.

## Ação necessária

O responsável deve fornecer um provedor transacional autorizado e suas variáveis via secret manager ou `.env.local` não versionado. O endpoint deve então ser integrado ao cliente oficial desse provedor, com destinatário de teste autorizado e registro apenas do identificador da mensagem.

## Evidência necessária

- conexão validada sem imprimir chave;
- mensagem enviada ao endereço autorizado;
- identificador da mensagem;
- link de recuperação recebido;
- token expirado/reutilizado rejeitado;
- nova senha aceita e sessões anteriores invalidadas.

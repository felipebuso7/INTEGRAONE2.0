# Integral One
## Regras de Qualidade, Antimock, Prevenção de Regressões, Homologação e Go-Live

**Versão:** 1.0  
**Data:** 16 de novembro de 2026  
**Uso:** obrigatório para desenvolvimento, homologação e publicação

---

## 1. Objetivo

Este documento impede que o Integral One seja considerado pronto apenas porque:

- uma tela abriu;
- um botão apareceu;
- um teste unitário passou;
- um health check respondeu `200`;
- um dado foi exibido em memória;
- uma mensagem de sucesso foi apresentada;
- o build terminou sem erro.

Uma funcionalidade somente poderá avançar para homologação ou produção quando houver evidência de fluxo completo, persistência, segurança e usabilidade.

## 2. Definições

### 2.1 Mock

Qualquer dado, retorno, lista ou comportamento criado apenas para simular uma funcionalidade que ainda não está conectada ao backend ou ao banco.

Exemplos proibidos em fluxo operacional:

- arrays fixos usados como lista principal;
- resposta `200` sem salvar;
- contador inventado;
- registro criado apenas no `localStorage`;
- token demo mostrado na tela;
- retorno fixo para esconder erro;
- API fake usada sem identificação explícita em teste.

### 2.2 Tela falsa

Interface que aparenta executar uma operação, mas:

- não possui endpoint real;
- não persiste dados;
- não informa que está indisponível;
- mostra dados que não vêm da fonte oficial;
- permite ação que não produz efeito real.

### 2.3 Fallback indevido

Comportamento que converte falha de infraestrutura ou ausência de implementação em sucesso aparente.

Exemplo proibido:

```js
try {
  return await api.load();
} catch {
  return demoRecords;
}
```

Comportamento aceitável:

```js
try {
  return await api.load();
} catch (error) {
  showError('Não foi possível carregar os dados. Tente novamente.');
  throw error;
}
```

## 3. Regras obrigatórias contra mocks

### Regra 1 — Fonte de verdade explícita

Cada tela deve declarar qual é sua fonte de verdade:

- PostgreSQL/Supabase;
- serviço de domínio;
- API autorizada;
- storage privado;
- fila/evento, quando aplicável.

Se a fonte de verdade estiver indisponível, a tela deve mostrar erro ou estado não disponível, nunca inventar dados.

### Regra 2 — Todo botão deve ter contrato

Antes de criar um botão, documentar:

- ação;
- endpoint ou comando;
- permissão necessária;
- estado de carregamento;
- resposta de sucesso;
- resposta de erro;
- atualização esperada na tela.

Botão sem contrato deve ser removido ou ficar explicitamente desabilitado em ambiente de desenvolvimento.

### Regra 3 — Sucesso só após persistência

Uma mensagem de sucesso só pode aparecer depois de:

1. resposta bem-sucedida do backend;
2. confirmação da transação;
3. atualização ou invalidação do cache;
4. renderização do registro retornado pela fonte oficial.

### Regra 4 — Dados de teste separados

Mocks só podem existir em:

- testes unitários;
- testes de contrato;
- fixtures E2E isoladas;
- storybooks;
- ambientes explicitamente marcados como `test`.

Mocks não podem ser importados pelo bundle de produção.

### Regra 5 — Demo mode proibido em produção

O build de produção deve falhar se encontrar:

- `DEMO_MODE=true`;
- `USE_MOCK=true`;
- repositório fake em rota de negócio;
- seed demo usado como fonte de dados;
- token demo;
- senha fixa;
- credencial de teste;
- `localhost` em endpoint produtivo.

### Regra 6 — Erros não podem ser mascarados

Não usar:

- `catch {}` vazio;
- `catch` que retorna lista vazia sem registrar erro;
- `return true` após falha;
- status alterado para concluído sem validação;
- mensagem genérica sem `requestId` em erro de backend.

### Regra 7 — Rotas inexistentes devem falhar claramente

Se a função ainda não existir:

- não retornar dados fictícios;
- não simular salvamento;
- retornar erro técnico controlado;
- mostrar ao usuário que a função ainda não está disponível;
- registrar a pendência no backlog.

Em produção, uma funcionalidade não entregue deve estar fora da navegação principal, não mascarada.

## 4. Regras contra regressões

### 4.1 Fonte única de contrato

Para cada recurso deve existir contrato único de:

- campos;
- tipos;
- enums;
- validações;
- respostas;
- erros;
- permissões.

Frontend e backend devem usar o mesmo contrato versionado ou uma geração equivalente.

### 4.2 Nenhuma alteração sem teste relacionado

Toda mudança deve possuir pelo menos um dos itens:

- teste novo;
- teste corrigido;
- evidência de reteste manual;
- justificativa documentada para mudança somente visual.

### 4.3 Proteção de rotas existentes

Antes de alterar um endpoint:

1. identificar consumidores;
2. verificar resposta atual;
3. criar teste de contrato;
4. alterar de forma compatível;
5. executar consumidores afetados;
6. validar no navegador.

### 4.4 Migrations seguras

Obrigatório:

- migration versionada;
- alteração não destrutiva por padrão;
- backup ou snapshot antes de produção;
- rollback documentado;
- validação de índices e constraints;
- teste em banco de homologação.

Proibido sem aprovação formal:

- `DROP TABLE`;
- `DROP COLUMN`;
- apagar tenant;
- alterar dados reais em massa;
- desabilitar RLS;
- tornar coluna obrigatória sem plano para dados existentes.

### 4.5 Regressão visual

Para telas críticas, validar:

- desktop;
- notebook;
- largura mobile;
- estados vazio, carregando, sucesso e erro;
- formulário inválido;
- tabela com muitos registros;
- usuário sem permissão.

## 5. Critério de pronto por funcionalidade

Uma funcionalidade só pode ser marcada como `PRONTA` quando todos os itens forem verdadeiros:

- [ ] existe na interface;
- [ ] existe no backend;
- [ ] consulta ou grava fonte real;
- [ ] possui migration quando necessária;
- [ ] possui validação frontend;
- [ ] possui validação backend;
- [ ] respeita autenticação;
- [ ] respeita autorização;
- [ ] respeita tenant;
- [ ] possui tratamento de erro;
- [ ] possui estado de carregamento;
- [ ] possui estado vazio;
- [ ] permite recarregamento sem perder dados;
- [ ] possui teste automatizado;
- [ ] foi testada no navegador;
- [ ] foi retestada após a última alteração;
- [ ] não usa mock no fluxo de produção;
- [ ] possui critério de aceite aprovado;
- [ ] possui evidência registrada.

## 6. Evidências mínimas

Cada fluxo deve registrar:

- commit ou versão;
- ambiente;
- usuário de teste;
- organização/tenant de teste;
- horário do teste em UTC;
- procedimento executado;
- resposta observada;
- resultado esperado;
- resultado obtido;
- screenshot ou vídeo quando útil;
- logs sem segredos;
- IDs de registros criados;
- resultado do reteste.

Nunca registrar em evidência:

- senha;
- access token;
- refresh token;
- service role key;
- valores completos de secrets.

## 7. Checklist de homologação

### 7.1 Preparação do ambiente

- [ ] projeto de homologação separado de produção;
- [ ] banco de homologação identificado;
- [ ] variáveis de ambiente conferidas por nome e presença;
- [ ] nenhuma credencial de produção exposta em logs;
- [ ] migrations aplicadas em ordem;
- [ ] versão/commit registrado;
- [ ] backup ou snapshot do ambiente de homologação disponível;
- [ ] domínio de homologação identificado;
- [ ] e-mail de teste configurado;
- [ ] storage de teste configurado;
- [ ] filas/jobs de teste identificados;
- [ ] rollback conhecido.

### 7.2 Autenticação

- [ ] cadastro de usuário;
- [ ] validação de campos obrigatórios;
- [ ] e-mail duplicado tratado;
- [ ] senha inválida rejeitada;
- [ ] login válido;
- [ ] credencial inválida rejeitada;
- [ ] sessão persiste após recarregar;
- [ ] logout funciona;
- [ ] botão voltar não reabre área protegida;
- [ ] usuário desativado é bloqueado;
- [ ] recuperação de senha funciona;
- [ ] link expirado é rejeitado;
- [ ] rate limit funciona;
- [ ] mensagens não revelam se o e-mail existe.

### 7.3 Organizações e tenant

- [ ] organização pode ser criada;
- [ ] proprietário inicial recebe papel correto;
- [ ] convite funciona;
- [ ] membro pode ser desativado;
- [ ] troca de organização funciona;
- [ ] organização ativa persiste corretamente;
- [ ] usuário A não lista dados de B;
- [ ] usuário A não acessa ID de B;
- [ ] usuário A não edita dados de B;
- [ ] usuário A não exclui dados de B;
- [ ] exportação é tenant-scoped;
- [ ] documentos são tenant-scoped;
- [ ] notificações são tenant-scoped.

### 7.4 CRM

- [ ] criar prospect;
- [ ] editar prospect;
- [ ] pesquisar prospect;
- [ ] filtrar por status;
- [ ] filtrar por responsável;
- [ ] registrar atividade;
- [ ] criar follow-up;
- [ ] reagendar;
- [ ] transferir responsável;
- [ ] histórico de transferência aparece;
- [ ] vendedor vê apenas carteira autorizada;
- [ ] gestor vê escopo permitido;
- [ ] oportunidade perdida exige motivo;
- [ ] dados persistem após recarregar.

### 7.5 Proposta e conversão

- [ ] criar proposta;
- [ ] adicionar serviço do catálogo;
- [ ] preço de referência carregado;
- [ ] desconto explícito;
- [ ] versão da proposta criada;
- [ ] proposta enviada;
- [ ] aceite registrado;
- [ ] conversão cria cliente;
- [ ] repetição da conversão não duplica dados;
- [ ] histórico do prospect permanece;
- [ ] proposta aceita fica vinculada ao cliente.

### 7.6 Clientes

- [ ] criar cliente;
- [ ] editar cliente;
- [ ] adicionar contato;
- [ ] editar contato;
- [ ] arquivar cliente conforme regra;
- [ ] visualizar contratos;
- [ ] visualizar serviços;
- [ ] visualizar projetos;
- [ ] busca funciona;
- [ ] dados persistem.

### 7.7 Serviços e contratos

- [ ] serviço é criado no catálogo;
- [ ] serviço pode ser arquivado;
- [ ] contrato pode ser criado;
- [ ] cliente pode ter vários contratos;
- [ ] contrato pode ter vários serviços;
- [ ] preço é congelado no item contratado;
- [ ] quantidade é validada;
- [ ] moeda é exibida corretamente;
- [ ] desconto respeita permissão;
- [ ] serviço pode ser associado a projeto;
- [ ] alterações ficam no histórico;
- [ ] contrato cancelado não gera nova operação sem autorização.

### 7.8 Portal do cliente

- [ ] convite do cliente funciona;
- [ ] cliente acessa somente sua organização;
- [ ] cliente vê somente projetos compartilhados;
- [ ] cliente não acessa painel interno;
- [ ] cliente não vê valores não autorizados;
- [ ] cliente consegue consultar pendências;
- [ ] cliente envia documento;
- [ ] documento fica pendente de análise;
- [ ] cliente acompanha o status;
- [ ] agenda compartilhada aparece;
- [ ] cliente não acessa documento de outro projeto.

### 7.9 Normas e implantação ISO

- [ ] criar norma;
- [ ] criar fase;
- [ ] criar cláusula;
- [ ] criar requisito;
- [ ] criar item;
- [ ] editar item;
- [ ] ordenar estrutura;
- [ ] criar tarefa padrão;
- [ ] criar documento esperado;
- [ ] usar template em cliente/projeto;
- [ ] gerar cópia operacional sem alterar template original;
- [ ] cliente consegue enviar evidência;
- [ ] consultor consegue analisar;
- [ ] devolução exige comentário;
- [ ] progresso reflete dados reais.

### 7.10 Qualidade técnica

- [ ] build passa;
- [ ] lint passa, se aplicável;
- [ ] testes unitários passam;
- [ ] testes de integração passam;
- [ ] testes E2E passam;
- [ ] testes RLS passam;
- [ ] testes de tenant passam;
- [ ] nenhum endpoint crítico retorna 5xx;
- [ ] nenhum endpoint de negócio retorna 503 por ausência de implementação;
- [ ] nenhum erro crítico no console;
- [ ] nenhum erro de rede no fluxo crítico;
- [ ] nenhuma consulta sem escopo de tenant;
- [ ] nenhum segredo aparece no bundle;
- [ ] logs possuem request ID;
- [ ] monitoramento recebe erros.

## 8. Checklist de go-live

### 8.1 Produto e operação

- [ ] escopo do release aprovado;
- [ ] funcionalidades fora do escopo ocultas ou claramente identificadas;
- [ ] manual mínimo do usuário publicado;
- [ ] responsáveis internos definidos;
- [ ] canal de suporte definido;
- [ ] usuários iniciais cadastrados;
- [ ] empresas iniciais revisadas;
- [ ] dados importados conferidos;
- [ ] política de arquivamento definida;
- [ ] termos de uso e privacidade revisados.

### 8.2 Segurança

- [ ] RLS habilitado em tabelas de negócio;
- [ ] políticas revisadas;
- [ ] teste de acesso cruzado aprovado;
- [ ] service role nunca está no frontend;
- [ ] secrets configurados no ambiente correto;
- [ ] 2FA habilitado para contas administrativas;
- [ ] rate limiting ativo;
- [ ] logs sem dados sensíveis;
- [ ] headers de segurança configurados;
- [ ] CORS restrito;
- [ ] redirects de autenticação restritos;
- [ ] permissões de suporte revisadas;
- [ ] conta de teste removida ou desativada.

### 8.3 Banco e dados

- [ ] backup recente confirmado;
- [ ] restauração testada em ambiente separado;
- [ ] retenção de backup documentada;
- [ ] migrations aplicadas;
- [ ] versão do schema registrada;
- [ ] índices críticos presentes;
- [ ] constraints críticas presentes;
- [ ] jobs de limpeza definidos;
- [ ] dados de teste removidos da produção;
- [ ] nenhuma migration destrutiva pendente.

### 8.4 Deploy

- [ ] commit de release identificado;
- [ ] build de produção aprovado;
- [ ] deploy em preview validado;
- [ ] variáveis de produção conferidas sem revelar valores;
- [ ] domínio correto configurado;
- [ ] certificado HTTPS válido;
- [ ] migrations executadas no momento planejado;
- [ ] smoke test executado;
- [ ] rollback testado ou procedimento confirmado;
- [ ] logs de build limpos de erros críticos;
- [ ] status do deploy `Ready`.

### 8.5 Smoke test pós-publicação

Executar imediatamente após o deploy:

1. abrir a aplicação;
2. acessar login;
3. entrar com usuário de teste autorizado;
4. confirmar sessão;
5. abrir dashboard;
6. criar registro de teste permitido;
7. recarregar;
8. confirmar persistência;
9. sair;
10. entrar novamente;
11. testar uma rota protegida sem sessão;
12. testar acesso entre dois tenants;
13. confirmar bloqueio;
14. consultar health check;
15. consultar logs por erros críticos.

## 9. Critérios de bloqueio do go-live

O go-live deve ser bloqueado se existir qualquer item abaixo:

- autenticação instável;
- recuperação de senha não testada;
- sessão não persiste;
- usuário desativado consegue entrar;
- RLS ausente ou não comprovado;
- acesso cruzado entre tenants;
- endpoint crítico retornando 5xx;
- dados desaparecem após recarregar;
- botão de operação crítica não persiste;
- mock em fluxo de produção;
- migration destrutiva sem plano;
- backup não comprovado;
- rollback desconhecido;
- segredo exposto;
- proposta/contrato/cliente duplicado por repetição da ação;
- portal do cliente permite acesso fora do escopo;
- erro crítico não observado ou sem responsável.

## 10. Critérios de aprovação

### Homologação aprovada

Pode ser marcada quando:

- todos os fluxos críticos passam em ambiente de homologação;
- falhas restantes são classificadas e aceitas;
- nenhum P0 ou P1 permanece aberto;
- isolamento entre tenants foi comprovado;
- evidências estão registradas;
- proprietário do produto aprova o comportamento.

### Go-live aprovado

Pode ser marcado quando:

- homologação foi aprovada;
- backup e restauração foram comprovados;
- rollback está definido;
- produção possui variáveis corretas;
- deploy está `Ready`;
- smoke test pós-publicação passou;
- monitoramento e suporte estão ativos;
- a decisão foi registrada com data, versão e responsáveis.

## 11. Registro final de release

Todo release deve deixar um registro contendo:

```text
Produto: Integral One
Ambiente: homologação | produção
Versão/commit:
Data UTC:
Responsável técnico:
Responsável de produto:
Banco/schema:
Migrations aplicadas:
Backup confirmado:
Rollback:
Testes automatizados:
Smoke test:
Pendências aceitas:
Decisão: aprovado | bloqueado
```

## 12. Regra final

Nenhuma frase abaixo é evidência suficiente, isoladamente:

- “o ambiente está saudável”;
- “o build passou”;
- “a tela está pronta”;
- “o endpoint respondeu”;
- “o botão funciona”;
- “o banco está conectado”.

O produto só está pronto quando o usuário completa o fluxo real, o banco persiste, a permissão é respeitada, o tenant permanece isolado e o comportamento é comprovado por teste e evidência.

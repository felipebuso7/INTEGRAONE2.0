# Cenários E2E formais

**Data:** 2026-11-26  
**Dados:** somente fixtures identificáveis de homologação; nunca produção.

## Jornada comercial

1. Login como Comercial.
2. Criar, listar, pesquisar, editar e arquivar lead com justificativa.
3. Converter lead uma única vez.
4. Confirmar cliente persistido e histórico.
5. Criar contrato com serviços LPU.
6. Recarregar e verificar relacionamentos e totais.
7. Repetir tentativas com usuário sem permissão e tenant B.

## Jornada ISO

1. Administrador cria/abre ISO 9001.
2. Confirma as cinco fases padrão.
3. Cria item textual, item de upload e dependência.
4. Vincula norma a serviço, contrato e cliente.
5. Confirma implantação versionada automática.
6. Consultor atribui responsável e prazo.
7. Cliente responde e envia evidência real.
8. Consultor rejeita com justificativa; cliente reenvia; consultor aprova.
9. Conclui tarefa e verifica progresso, Agenda, Dashboard e Portal.
10. Recarrega e consulta histórico.

## Segurança e Storage

Para cada papel — Administrador, Comercial, Consultor, Gestor, Financeiro, Auditor e Cliente — executar leitura, criação, edição, arquivamento, acesso direto por URL e ID alterado. Repetir bilateralmente com dois tenants e dois clientes. Para documentos, confirmar upload, download autorizado, recusa cruzada, URL assinada e vínculo de tenant/cliente.

**Estado:** cenários definidos; execução formal bloqueada até confirmar o schema remoto e as credenciais/fixtures administrativas.


# Critérios de aceite do UAT

Data: 2026-11-30

O produto só será aprovado para preparação de go-live quando:

- os sete perfis concluírem os cenários com credenciais independentes;
- o fluxo Lead → Cliente → Contrato → Serviço persistir após refresh;
- o fluxo Norma → Implantação → Tarefas → Documentos → Aprovação → Progresso persistir;
- a Agenda criar, editar e listar eventos recorrentes no banco remoto;
- dois tenants não conseguirem ler, editar, arquivar ou baixar registros cruzados;
- GED, Portal, treinamento, alocação, medição e BM refletirem os mesmos registros autorizados;
- migrations, RLS, Storage e constraints forem confirmados remotamente;
- não existirem P0 ou P1 abertos;
- os resultados automatizados, técnicos e humanos estiverem separados e evidenciados.

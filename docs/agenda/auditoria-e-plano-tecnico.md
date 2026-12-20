# Agenda e ritos — auditoria e plano técnico

> Direção visual realizada com `unslop by @heydamir`.

## Direção visual

**Produto:** calendário operacional para clientes, projetos, implantação ISO e ritos.

**Personalidade:** preciso, calmo e orientado à execução.

**Universo:** agenda de trabalho, prazos, evidências e reuniões de qualidade.

**Momentos:** a grade temporal e o próximo evento relevante.

**Assinatura:** uma linha de tempo discreta que conecta cada evento ao contexto operacional.

## Estado real encontrado

- **Persistido:** `calendar_events`, participantes, ocorrências e histórico são suportados por migrations PostgreSQL e pelas rotas em `src/agenda.js`.
- **Backend:** existem leitura, criação, edição, reagendamento, conclusão, cancelamento, recorrência, conflitos e validação de vínculos.
- **Integrações:** a Agenda valida cliente, contrato, serviço, projeto, tarefa, implantação ISO, fase, treinamento e alocação conforme o contexto ativo.
- **Segurança:** as consultas e gravações derivam o tenant da sessão e filtram por `organization_id`; o acesso deve continuar dependente de RLS e das policies remotas.
- **Interface reaproveitável:** `src/agenda-ui-final.js` já possui Dia, Semana, Mês, Lista, mini calendário, drawer, busca, status e navegação temporal.
- **Problema estrutural:** `agenda-ui-final.js`, `agenda-interface-rebuild.js` e patches posteriores adicionam estilos sucessivos. Isso comprime o conteúdo, empilha filtros e deixa áreas vazias.
- **Não implementado nesta etapa:** e-mail, notificações externas e qualquer mudança de regra de negócio.

## Sprint da base visual

1. Consolidar a largura da Agenda em 100% do conteúdo disponível.
2. Fixar o layout em sidebar + área principal no desktop.
3. Organizar período, busca, status e visões em uma toolbar previsível.
4. Reduzir os indicadores para uma grade compacta de quatro colunas, duas no celular.
5. Preservar a grade temporal e o drawer existentes.
6. Validar que os estados vazio, erro, loading e ações de criação continuam reais.
7. Executar lint, typecheck, build e testes específicos da Agenda.

## Critério de aceite

- nenhum filtro fica empilhado no desktop;
- a área principal ocupa a largura disponível;
- os quatro indicadores têm mesma altura e alinhamento;
- a grade Dia/Semana/Mês/Listagem continua acessível;
- nenhum endpoint, tabela, RLS ou dado é alterado;
- a interface não usa mock nem arrays como fonte de dados.

# Matriz de testes funcionais — CRM / Leads

Data: 2026-11-19  
Ambiente: homologação local autenticada, servidor atualizado em `http://localhost:3001`  
Evidência automatizada: `tests/e2e/crm-leads-form.spec.mjs` e `tests/crm-contract.test.mjs`

| Cenário | Resultado esperado | Resultado obtido | Status |
|---|---|---|---|
| Empresa e contato válidos | Criar lead e persistir | HTTP 201; registro consultado por API | PASS |
| Empresa ausente | Rejeitar com erro de campo | HTTP 400, `companyName` | PASS |
| Contato ausente | Rejeitar com erro de campo | HTTP 400, `contactName` | PASS |
| E-mail inválido | Rejeitar com erro de campo | HTTP 400, `email` | PASS |
| E-mail válido | Aceitar e persistir | Criado e reconsultado | PASS |
| Telefone fixo com 10 dígitos | Persistir somente os dígitos | `1134567890` persistido | PASS |
| Celular com 11 dígitos | Persistir somente os dígitos | `11999999999` persistido | PASS |
| Telefone incompleto | Rejeitar | HTTP 400, mensagem de DDD/dígitos | PASS |
| Telefone colado com máscara | Formatar na tela e normalizar no backend | Máscara exibida; dígitos persistidos | PASS |
| Telefone colado sem máscara | Aplicar máscara dinâmica | Máscara aplicada durante a digitação | PASS |
| Telefone não numérico | Rejeitar, não tratar como vazio | HTTP 400 após correção na validação compartilhada | PASS |
| Exclusão completa do telefone | Aceitar campo opcional vazio | Lead criado sem telefone | PASS |
| R$ 0,00 / R$ 0,01 / R$ 99,90 | Interpretar corretamente | Valores persistidos em reais | PASS |
| R$ 1.500,50 | Não confundir separadores | `1500.50` persistido | PASS |
| R$ 100.000,00 | Preservar milhares | `100000.00` persistido | PASS |
| Valor vazio | Tratar como zero sem `NaN` | Zero persistido; nenhum `NaN` | PASS |
| Valor inválido/negativo | Rejeitar | HTTP 400 | PASS |
| Serviço, origem, etapa, follow-up e observações | Enviar e reabrir valores | Valores confirmados na resposta e após reload | PASS |
| Edição de lead | Atualizar sem criar outro | PATCH 200; toast de atualização; API confirma | PASS |
| Persistência após reload | Manter todos os campos | Lead localizado novamente por busca/API | PASS |
| Duplo envio | Criar apenas uma vez | Botão desabilitado; uma criação observada | PASS |
| Falha simulada de API | Manter formulário e mensagem humana | Toast “Não foi possível salvar o lead. Tente novamente.” | PASS |
| Duplicidade | Impedir registro ativo equivalente | HTTP 409 | PASS |
| Sessão expirada | Bloquear acesso e pedir novo login | Cobertura do guard de autenticação existente; não simulada neste teste | PENDENTE |
| Usuário sem permissão | Bloquear criação/edição | Identidade dedicada não configurada no ambiente | PENDENTE EXTERNO |
| Tenant A contra Tenant B | Bloquear leitura/edição cruzada | Fixture B independente não disponível; teste anota bloqueio | PENDENTE EXTERNO |

## Causas corrigidas

- `src/crm/lead-inputs.js`: telefone contendo texto era normalizado para vazio; agora retorna erro de validação.
- `src/components/ui/phase2.js`: regexes dentro do template de script perdiam as barras invertidas; isso quebrava a máscara monetária e a validação de telefone. A geração do script agora preserva `\\D`, `\\d` e `\\.`.
- `src/components/ui/phase2.js`: edição dependia apenas de estado de uma instância do runtime; o identificador também é preservado no formulário e usado na submissão.
- `src/components/ui/phase2.js`: erro de rede `Failed to fetch` não é mais exposto ao usuário; é convertido em mensagem operacional em português.
- `src/server.js`: removida uma injeção duplicada do script de onboarding que podia disputar a montagem da tela.

## Limitações reais

Os cenários de usuário sem permissão e isolamento bilateral não podem ser aprovados com a credencial atual porque o ambiente remoto ainda não fornece identidades independentes/tenants independentes confirmados. Nenhum dado artificial ou Service Role foi usado para contornar isso.

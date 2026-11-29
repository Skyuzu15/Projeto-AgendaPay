# Quality Scenarios — Estímulo, Resposta e Métrica

> **Status:** proposta  
> **Importante:** todas as métricas são **valores-alvo**. Não representam medições realizadas.

## Formato

| ID | Atributo | Estímulo | Resposta esperada do sistema | Métrica de valor-alvo | Verificação proposta |
|---|---|---|---|---|---|
| QS-01 | Desempenho | Cliente consulta a lista de serviços | Resposta vem do cache ou do PostgreSQL com paginação | p95 ≤ 300 ms com 100 requisições simultâneas | teste de carga sintética |
| QS-02 | Desempenho | Cliente cria um agendamento | Reserva transacionada, regra de conflito aplicada e evento enfileirado | p95 ≤ 500 ms, sem contar dependências assíncronas | teste de carga e teste de concorrência |
| QS-03 | Desempenho | Pagamento é enviado ao gateway | Timeout e retry são limitados pelo orçamento da operação | p95 ≤ 2 s e nenhuma tentativa excede 500 ms | teste de falha controlada |
| QS-04 | Disponibilidade | Serviço recebe tráfego normal | Requisições válidas recebem resposta e dependências estão monitoradas | disponibilidade mensal ≥ 99,9% | SLI calculado a partir de requisições |
| QS-05 | Resiliência | Redis fica indisponível | Cache é contornado e leituras consultam PostgreSQL | nenhuma reserva inconsistente; bypass visível em log | teste de falha do Redis |
| QS-06 | Resiliência | PostgreSQL fica indisponível | Escritas são rejeitadas com 503 e estado não é alterado | zero alteração parcial confirmada | teste de falha do banco |
| QS-07 | Resiliência | Gateway de pagamento fica indisponível | Circuit breaker abre e novas chamadas falham rápido | ≥ 95% das respostas em até 300 ms durante falha | teste do circuit breaker |
| QS-08 | Consistência | Dois clientes tentam reservar o mesmo horário | Constraint impede duas reservas ativas | zero dupla reserva para o mesmo profissional e período | teste concorrente e constraint do banco |
| QS-09 | Consistência | Evento é entregue mais de uma vez | Consumidor identifica eventId já processado | zero efeito duplicado em pagamento ou notificação | teste de idempotência |
| QS-10 | Segurança | Cliente acessa agendamento de outro cliente | Autorização rejeita a operação | 100% das respostas 403 sem revelar existência do recurso | teste de autorização |
| QS-11 | Segurança | Payload contém dados excessivos ou secretos | Validação e filtro impedem registro e persisteção indevida | zero segredo em logs e banco | teste de validação e revisão de logs |
| QS-12 | Rastreabilidade | Investigação de uma requisição | requestId e correlationId ligam requisição, eventos e dependências | 100% das requisições com identificador de correlação | inspeção de logs |
| QS-13 | Recuperação | Falha grave em uma versão | Nova versão é revertida para imagem anterior | rollback ≤ 15 min | ensaio de implantação |
| QS-14 | Recuperação | Banco precisa ser restaurado | Backup e procedimento documentado são usados | RPO ≤ 15 min e RTO ≤ 60 min | exercício de restauração |
| QS-15 | Escalabilidade | Cresce o número de clientes profissionais | Mais réplicas de API ativas | taxa de leitura ≥ 1.000 req/s como valor-alvo | teste de escala horizontal |
| QS-16 | Manutenibilidade | Módulo é alterado | Dependências internas e contratos públicos são verificados | build bloqueado se regra arquitetural ou teste de contrato falhar | CI e teste de arquitetura |
| QS-17 | Operabilidade | Fila de eventos cresce | Relay aplica backpressure e alerta é disparado | backlog processado em p95 ≤ 5 min | teste do relay e dashboard |
| QS-18 | Cache | Serviço ou agenda é alterado | Chaves relacionadas são invalidadas | zero leitura de valor antigo após invalidação bem-sucedida | teste de cache e log de invalidação |

## Cenários prioritários

Os cenários QS-01, QS-02, QS-04, QS-07, QS-08, QS-12 e QS-13 são prioritários para a primeira versão, pois representam desempenho, disponibilidade, resiliência, consistência, rastreabilidade e reversibilidade.

## Pressupostos de medição

- carga sintética, sem dados pessoais;
- ambiente representativo do alvo de implantação;
- falhas de rede externa que não fazem parte do SLI são excluídas, desde que registradas;
- métricas separadas por módulo, código de status e tipo de operação;
- resultados de teste devem ser versionados e associados à versão da aplicação.

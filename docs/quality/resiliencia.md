# Estratégia de Resiliência

> **Status:** proposta  
> **Escopo:** timeouts, retry, circuit breaker, degradação, bulkhead e idempotência.  
> **Metas:** todos os limites quantitativos são **valores-alvo** propostos para validação futura.

## Princípios

1. Falhar de forma explícita é preferível a retornar sucesso incorreto.
2. Repetir somente quando a operação é segura.
3. Nunca duplicar cobrança, reserva ou notificação.
4. Separar timeout externo do orçamento total da requisição.
5. PostgreSQL permanece como fonte de verdade.
6. Redis indisponível não pode corromper estado de negócio.
7. Toda falha técnica deve ser observável por requestId e correlationId.

## Timeouts propostos

| Dependência | Timeout | Observação |
|---|---:|---|
| conexão PostgreSQL | 2.000 ms | falha rápida e nova tentativa no pool |
| consulta PostgreSQL | 2.000 ms | cancelamento ao atingir o limite |
| comando Redis de leitura | 100 ms | fallback para PostgreSQL |
| comando Redis de escrita de cache | 150 ms | falha de cache não invalida a operação de domínio |
| gateway de pagamento | 500 ms | por tentativa |
| tentativa de publicação Redis | 500 ms | outbox retém o evento |
| total da operação de pagamento | 2.000 ms | orçamento total, incluindo tentativas e esperas |
| total da requisição HTTP | 10.000 ms | limite externo da API |

**Verificação do orçamento (valor-alvo):** 3 tentativas × 500 ms, acrescidas das esperas de 100 ms e 200 ms, resultam em 1.800 ms e permanecem dentro do orçamento de 2.000 ms da operação de pagamento. Qualquer alteração no timeout por tentativa exige recalcular este total.

## Retry

| Situação | Repetir? | Política |
|---|---|---|
| timeout do gateway | sim, se idempotency key existir | até 3 tentativas, espera exponencial com jitter |
| erro de conexão | sim, se idempotency key existir | mesma política |
| resposta 5xx do gateway | sim, se idempotency key existir | mesma política |
| resposta 4xx de regra | não | devolver erro de domínio |
| timeout PostgreSQL | limitado | repetir apenas operação idempotente |
| falha Redis de cache | não para a requisição | ler do PostgreSQL |
| publicação de evento | sim | relay usa backoff e outbox |
| consumidor de evento | sim | backoff local, sem perder o registro de idempotência |

### Parâmetros propostos

- tentativas totais: 3;
- espera inicial: 100 ms;
- multiplicador: 2;
- espera máxima: 1.000 ms;
- jitter total: até 50% da espera;
- limite global de repetição: orçamento total da requisição.

## Circuit breaker do gateway

| Parâmetro | Valor-alvo |
|---|---:|
| janela mínima | 20 chamadas ou 30 s |
| taxa de falha para abrir | > 50% |
| duração aberta | 30 s |
| chamadas em half-open | 3 |
| critério para fechar | 3 sucessos consecutivos |

### Estados

~~~mermaid
stateDiagram-v2
    [*] --> FECHADO
    FECHADO --> ABERTO: taxa de falha excede o limite
    ABERTO --> SEMIABERTO: fim da espera
    SEMIABERTO --> FECHADO: três sucessos
    SEMIABERTO --> ABERTO: nova falha
~~~

## Degradação por dependência

| Dependência indisponível | Resposta |
|---|---|
| Redis cache | continuar por PostgreSQL e registrar cache bypass |
| Redis Pub/Sub | outbox retém eventos; relay republica após recuperação |
| PostgreSQL | rejeitar escritas com 503; leitura de catálogo pode usar cache apenas se a política permitir |
| gateway de pagamento | abrir circuito e devolver PAYMENT_PROVIDER_UNAVAILABLE |
| provedor de notificação | registrar falha de entrega e usar retry; não desfazer o agendamento |
| Nginx | healthcheck externo falha; verificar processo, configuração e upstream |

## Bulkhead e limitação

- limite de 100 requisições por segundo por cliente como valor-alvo;
- pool PostgreSQL limitado por réplica;
- fila de notificação separada da fila de pagamento;
- gateway possui limite de chamadas concorrentes;
- payload máximo de 1 MiB;
- eventos com payload máximo de 256 KiB.

## Idempotência

| Operação | Chave |
|---|---|
| criar agendamento | Idempotency-Key do cliente |
| criar pagamento | Idempotency-Key do cliente |
| cancelar agendamento | Idempotency-Key do cliente |
| consumir evento | eventId |
| solicitar reembolso | paymentId e versão do estado |

A mesma chave com payload diferente retorna conflito. A chave é mantida por 24 horas como valor-alvo inicial.

## Testes de resiliência obrigatórios

1. timeout do gateway;
2. gateway retorna 500 duas vezes e depois sucesso;
3. gateway permanece indisponível e o circuito abre;
4. Redis cai durante uma leitura cacheada;
5. Redis cai durante publicação de evento;
6. PostgreSQL indisponível durante criação;
7. duas requisições simultâneas usam a mesma Idempotency-Key;
8. consumidor recebe o mesmo eventId duas vezes;
9. cancelamento concorrente;
10. retomada do relay após backlog.

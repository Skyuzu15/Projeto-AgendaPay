# Plano de Observabilidade

> **Status:** proposta  
> **Princípio:** logs estruturados, métricas de baixa cardinalidade e rastreamento por requestId/correlationId.  
> **Metas:** limiares, retenções e percentis são **valores-alvo** de projeto, não observações de produção.

## Identificadores

| Identificador | Origem | Propagação |
|---|---|---|
| requestId | requisição HTTP ou UUID gerado | resposta, logs, spans |
| correlationId | caso de uso ou evento de domínio | eventos, gateway, consumidor |
| eventId | evento de domínio | outbox, relay e consumidor |
| traceId | OpenTelemetry | propagação HTTP e spans |

## Logs estruturados

### Campos obrigatórios

- timestamp;
- level;
- message;
- service;
- environment;
- requestId;
- correlationId;
- eventId, quando houver;
- module;
- operation;
- outcome;
- durationMs;
- errorCode, quando houver;
- metadata sem dado sensível.

### Níveis

| Nível | Uso |
|---|---|
| info | operação normal relevante |
| warn | fallback, retry, circuito aberto ou evento repetido |
| error | falha que interrompe a operação |
| debug | detalhe habilitado apenas em desenvolvimento |

## Logs propostos para cache

~~~json
{
  "timestamp": "2026-01-15T14:30:00.000Z",
  "level": "info",
  "message": "cache.operation",
  "module": "catalogo",
  "operation": "get",
  "outcome": "hit",
  "cacheKey": "catalogo:services:v1:list:page:1",
  "durationMs": 3,
  "requestId": "uuid",
  "correlationId": "uuid"
}
~~~

Valores de outcome: hit, miss, invalidation, bypass e error.

## Logs propostos para eventos

~~~json
{
  "timestamp": "2026-01-15T14:30:01.000Z",
  "level": "info",
  "message": "event.published",
  "module": "agendamento",
  "eventType": "agendamento.criado",
  "eventId": "uuid",
  "correlationId": "uuid",
  "requestId": "uuid",
  "outcome": "success"
}
~~~

~~~json
{
  "timestamp": "2026-01-15T14:30:01.050Z",
  "level": "info",
  "message": "event.consumed",
  "module": "pagamentos",
  "eventType": "agendamento.criado",
  "eventId": "uuid",
  "correlationId": "uuid",
  "outcome": "success",
  "duplicate": false
}
~~~

Os exemplos são contratos ilustrativos, não registros de execução real.

## Métricas

| Métrica | Tipo | Rótulos permitidos | Uso |
|---|---|---|---|
| http_requests_total | counter | método, rota, status | volume e erro |
| http_request_duration_seconds | histogram | método, rota | latência |
| cache_operations_total | counter | módulo, operação, resultado | hit, miss, invalidação |
| cache_operation_duration_seconds | histogram | módulo, operação | latência do cache |
| events_published_total | counter | evento, módulo | publicação |
| events_consumed_total | counter | evento, módulo, resultado | consumo |
| event_processing_lag_seconds | histogram | evento | atraso |
| outbox_pending_events | gauge | módulo | backlog |
| outbox_unconfirmed_events | gauge | evento | eventos publicados sem confirmação na inbox |
| inbox_processed_events_total | counter | módulo, evento | eventos confirmados pelo consumidor |
| reconciliation_republished_total | counter | evento | republicações feitas pela reconciliação |
| reconciliation_failures_total | counter | etapa | falhas do processo de reconciliação |
| payment_gateway_requests_total | counter | resultado | chamada externa |
| payment_gateway_duration_seconds | histogram | resultado | latência externa |
| circuit_breaker_state | gauge | componente | estado do circuito |
| postgres_query_duration_seconds | histogram | operação | banco |
| redis_command_duration_seconds | histogram | operação | cache e eventos |

Rótulos de URL usam template de rota, nunca UUID ou identificador de recurso.

## Traces

Spans mínimos:

- requisição HTTP;
- consulta de banco;
- operação de cache;
- publicação e consumo de evento;
- chamada ao gateway;
- transação de negócio.

## Painéis

1. **Saúde geral:** disponibilidade, requisições, 5xx e latência.
2. **Cache:** hit, miss, invalidação, bypass e latência.
3. **Eventos:** publicados, consumidos, duplicados, atraso, backlog, eventos sem confirmação na inbox e republicações da reconciliação.
4. **Pagamentos:** chamadas, resultado, latência, retry e circuito.
5. **Dependências:** PostgreSQL, Redis e gateway.
6. **Versão:** versão em execução, horário de implantação e taxa de erro por versão.

## Alertas propostos

| Alerta | Condição inicial |
|---|---|
| API indisponível | a verificação de saúde externa falha três vezes |
| erro alto | 5xx > 14,4% por 5 min |
| latência alta | p95 de leitura > 300 ms por 15 min |
| circuit breaker aberto | estado ABERTO por 5 min |
| outbox acumulada | pendentes > 1.000 por 10 min |
| falha de consumidor | taxa de erro de consumo > 5% por 10 min |
| cache inativo | hit < 50% por 30 min e tráfego cacheável > 0 |
| evento sem confirmação | outbox_unconfirmed_events > 0 por mais de 15 min |
| reconciliação falhando | reconciliation_failures_total > 0 por 10 min |
| perda acima do SLO-11 | eventos sem confirmação após 15 min > 1% do total publicado |

## Retenção e acesso

- logs de aplicação: retenção proposta de 14 dias;
- métricas: retenção proposta de 30 dias;
- traces: retenção proposta de 7 dias;
- acesso por perfil de menor privilégio;
- dados de payload de usuário não são gravados em log.

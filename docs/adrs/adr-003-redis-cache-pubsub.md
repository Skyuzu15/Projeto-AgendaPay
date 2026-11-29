# ADR-003 — Redis para Cache e Pub/Sub

- **Status:** aceito como proposta;
- **Data:** 2026-11-16;
- **Decisores:** equipe do projeto.

## Contexto

O catálogo e a disponibilidade são consultados com frequência. Os módulos também precisam comunicar eventos de agendamento e pagamento sem criar dependência de implementação entre eles.

## Decisão

Usar Redis com duas responsabilidades lógicas:

1. cache distribuído no padrão cache-aside;
2. transporte de eventos por Pub/Sub.

### Cache

- chaves namespaced por contexto e versão;
- TTL para todas as entradas;
- serialização JSON com versão de esquema;
- invalidação explícita após alteração;
- fallback para PostgreSQL quando o cache falhar;
- cache nunca decide autorização nem consistência financeira.

### Eventos

- canais correspondem aos eventos canônicos;
- payload contém eventId, schemaVersion, occurredAt, correlationId e dados mínimos;
- consumidores são idempotentes;
- PostgreSQL permanece como fonte de verdade;
- outbox transacional store eventos até publicação;
- cada consumidor grava o eventId processado em uma caixa de entrada (inbox) no próprio esquema;
- o relay pode republicar evento sem confirmação registrada na inbox do consumidor.

### Confirmação de consumo e reconciliação

O Redis Pub/Sub não oferece confirmação de entrega. Por isso, a confirmação de consumo é feita no PostgreSQL: cada consumidor mantém uma inbox com o eventId, o instante de processamento e o resultado.

O relay marca o evento como publicado, mas isso não significa consumo. Um processo de reconciliação, executado a cada 5 minutos, compara a outbox com as inboxes dos consumidores e republica os eventos sem confirmação após a janela definida, com limite de 3 republicações por evento.

Como os consumidores são idempotentes, a republicação não duplica efeitos de negócio. A janela de reconciliação e o limite de republicações são **valores-alvo** de projeto.

## TTL propostos

| Dado | TTL | Justificativa |
|---|---:|---|
| lista de serviços ativos | 300 s | muda com baixa frequência |
| detalhe de serviço | 300 s | mesma janela da lista |
| disponibilidade por dia | 60 s | deprecia rapidamente quando há reservas |
| perfil público | 600 s | baixo volume de alteração |

Os TTLs são **valores-alvo** de projeto e podem ser ajustados por medição futura.

## Invalidação

| Evento ou ação | Chaves afetadas |
|---|---|
| serviço criado ou alterado | services:list e services:{id} |
| agenda alterada | availability:{professionalId}:{date} |
| agendamento criado ou cancelado | availability:{professionalId}:{date} |
| serviço desativado | services:list e services:{id} |

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| somente PostgreSQL | mais simples, mas maior carga para leituras repetidas |
| Memcached | bom cache, mas não atende Pub/Sub |
| RabbitMQ ou Kafka | mais garantias, porém complexidade operacional fora do escopo |
| chamada direta entre módulos | acopla implementação e prejudica evolução |

## Riscos e mitigação

| Risco | Mitigação |
|---|---|
| Pub/Sub perder mensagem | outbox, inbox do consumidor e reconciliação com republicação |
| consumidor duplicar processamento | deduplicação por eventId |
| Redis ficar indisponível | bypass de cache e leitura no PostgreSQL |
| dados velhos no cache | TTL e invalidação |
| payload evoluir | schemaVersion e compatibilidade testada |

## Consequências

Redis melhora o caminho de leitura, mas exige observabilidade de hit, miss, invalidação, latência, memória e falhas de conexão. Esses sinais aparecem nos SLOs e no plano de observabilidade.

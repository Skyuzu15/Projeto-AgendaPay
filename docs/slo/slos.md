# SLOs e SLIs — Propostas

> **Status:** proposta  
> **Janela padrão:** 30 dias corridos  
> **Regra:** os valores abaixo são **valores-alvo** de projeto; não há histórico real de produção.

## Definições

- **SLI:** medida quantitativa do comportamento do serviço;
- **SLO:** objetivo para o SLI em uma janela;
- **erro budget:** margem de falha permitida antes de congelar mudanças;
- **burn rate:** velocidade de consumo do orçamento de erro.

## SLIs e SLOs

| ID | SLI | Cálculo proposto | SLO valor-alvo | Erro budget em 30 dias | Janela de alerta |
|---|---|---|---:|---:|---|
| SLO-01 | Disponibilidade | requisições válidas sem erro de infraestrutura ÷ requisições válidas | ≥ 99,9% | 43,2 min | 1 h e 5 min |
| SLO-02 | Latência de leitura | percentil 95 da latência HTTP de leituras | ≤ 300 ms | não se aplica | 5 min e 1 h |
| SLO-03 | Latência de escrita | percentil 95 da latência HTTP de escritas | ≤ 500 ms | não se aplica | 5 min e 1 h |
| SLO-04 | Taxa de erro 5xx | respostas 5xx ÷ respostas totais | < 1% | conforme SLO-01 | 5 min e 1 h |
| SLO-05 | Sucesso de pagamento | tentativas tecnicamente aceitas ÷ tentativas elegíveis | ≥ 99,5% | 3 h 36 min | 30 min e 6 h |
| SLO-06 | Latência de pagamento | percentil 95 do total da operação | ≤ 2 s | não se aplica | 10 min |
| SLO-07 | Atraso de evento | instante de consumo menos instante de ocorrência | p95 ≤ 5 min | < 1% acima de 15 min | 10 min e 1 h |
| SLO-08 | Eficiência do cache | cache hits ÷ (hits + misses) em consultas cacheáveis | ≥ 70% | não se aplica | 30 min |
| SLO-09 | Integridade da agenda | reservas ativas sobrepostas no mesmo profissional | 0 | não se aplica | imediata |
| SLO-10 | Rastreabilidade | requisições com requestId e correlationId | 100% | 0 | imediata |
| SLO-11 | Perda de evento após reconciliação | eventos publicados sem registro na inbox do consumidor após 15 min ÷ eventos publicados | < 1% | não se aplica | 15 min e 1 h |

## Confirmação de consumo de eventos

O Redis Pub/Sub não confirma entrega. A confirmação usada pelo SLI de perda é o registro do eventId na inbox do consumidor, gravado no PostgreSQL do próprio contexto.

| Parâmetro | Valor-alvo |
|---|---:|
| intervalo da reconciliação | 5 min |
| janela sem confirmação antes de republicar | 15 min |
| limite de republicações por evento | 3 |
| janela de avaliação do SLI de perda | 15 min |

O SLI de perda só é considerado conforme depois da reconciliação; antes disso, o evento permanece na outbox e aparece como atraso, não como perda.

## Exclusões

- respostas 4xx causadas pelo cliente não entram na disponibilidade, desde que o tempo de resposta esteja dentro do limite;
- recusa legítima do gateway não conta como falha técnica de pagamento;
- manutenção planejada é excluída somente se comunicada previamente e registrada;
- indisponibilidade externa que dure mais de dez minutos cria evento e exige revisão do SLO.

## Política de error budget

- orçamento consumido abaixo de 50%: ritmo normal de mudanças;
- entre 50% e 75%: mudanças sensíveis exigem revisão adicional;
- acima de 75%: prioridade para confiabilidade e estabilização;
- esgotado: mudanças não relacionadas a confiabilidade ficam bloqueadas até decisão do Product Owner e da equipe.

## Alertas de burn rate

Valores propostos para alerta rápido:

| Condição | Ação |
|---|---|
| 5xx > 14,4% por 5 min e > 10% por 1 h | paging imediato |
| 5xx > 6% por 30 min | alerta de advertência |
| disponibilidade projetada abaixo de 99,9% na janela | alerta de incidente |
| p95 de leitura > 300 ms por 15 min | investigar cache e banco |
| backlog de eventos > 1.000 por 10 min | verificar relay e consumidores |
| circuit breaker aberto por mais de 5 min | impacto em pagamentos |
| duplicidade de reserva detectada | parar reservas até análise |

## Fonte de dados proposta

- Nginx ou API para disponibilidade e latência;
- histogramas de baixa cardinalidade no processo;
- métricas de cache no adaptador Redis;
- métricas de publicação e consumo no relay e consumidores;
- logs estruturados para auditoria e investigação.

## Reporte

Painel com:

- disponibilidade e taxa de erro;
- latência por rota e método;
- cache hit e miss;
- fila de eventos e atraso;
- estado do circuit breaker;
- latência e resultado do gateway;
- saúde do PostgreSQL e Redis.

Os relatórios devem indicar explicitamente **valor-objetivo**, **valor-medido** e **período de medição**. Nenhum valor medido deve ser preenchido sem execução do teste correspondente.

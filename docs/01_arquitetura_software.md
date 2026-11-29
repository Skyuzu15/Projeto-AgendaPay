# 2. Arquitetura de Software

> **Projeto:** AgendaPay — API de agendamento de serviços com pagamentos  
> **Status:** proposta arquitetural  
> **Escopo:** documentação arquitetural, DDD, APIs e dados, qualidade, resiliência, observabilidade e entrega contínua.  
> **Metas quantitativas:** todos os números deste documento e dos anexos são **valores-alvo** de projeto, nunca resultados de execução ou medições realizadas.

## Índice

- 2.1 Documentação arquitetural
- 2.2 Estilos arquiteturais e DDD
- 2.3 Integração, APIs e dados
- 2.4 Qualidade, resiliência e observabilidade
- 2.5 Entrega contínua
- Mapa de rastreabilidade

---

## 2.1 Documentação arquitetural — 0,5 ponto

### 2.1.1 C4 nível 1 — Contexto

~~~mermaid
C4Context
    title C4 Nível 1 — AgendaPay

    Person(cliente, "Cliente", "Agenda serviço e paga.")
    Person(profissional, "Profissional", "Informa disponibilidade.")
    Person(admin, "Administrador", "Mantém catálogo e usuários.")

    System(agendapay, "AgendaPay", "API REST de agendamento e pagamento.")
    System_Ext(gateway, "Gateway de Pagamento Simulado", "Processa transações simuladas.")
    System_Ext(notificacoes, "Provedor de Notificações Simulado", "Registra mensagens simuladas.")

    Rel(cliente, agendapay, "Usa", "HTTPS/JSON")
    Rel(profissional, agendapay, "Usa", "HTTPS/JSON")
    Rel(admin, agendapay, "Administra", "HTTPS/JSON")
    Rel(agendapay, gateway, "Paga e reembolsa", "HTTPS/JSON")
    Rel(agendapay, notificacoes, "Notifica", "Adaptador simulado")
~~~

Documento completo: docs/c4/c4-contexto.md.

### 2.1.2 C4 nível 2 — Contêineres

~~~mermaid
C4Container
    title C4 Nível 2 — Contêineres do AgendaPay

    Person(usuario, "Usuário", "")
    System_Ext(gateway, "Gateway de Pagamento Simulado", "")

    System_Boundary(app, "AgendaPay") {
        Container(nginx, "Nginx", "Proxy reverso", "TLS e roteamento.")
        Container(api, "Aplicação REST", "Node.js, TypeScript, Express", "Módulos, casos de uso, cache, eventos e resiliência.")
        ContainerDb(postgres, "PostgreSQL", "Banco relacional", "Fonte de verdade e transações.")
        ContainerDb(redis, "Redis", "Cache e Pub/Sub", "Cache-aside e eventos; não é fonte de verdade.")
    }

    Rel(usuario, nginx, "Usa", "HTTPS/JSON")
    Rel(nginx, api, "Encaminha", "HTTP interno")
    Rel(api, postgres, "Lê e grava", "SQL")
    Rel(api, redis, "Cachea e troca eventos", "Redis")
    Rel(api, gateway, "Processa pagamento", "HTTPS/JSON")
~~~

Documento completo: docs/c4/c4-containers.md.

### 2.1.3 ADRs

| ADR | Decisão | Status | Artefato |
|---|---|---|---|
| ADR-001 | monólito modular (modulith) em vez de monólito simples ou microsserviços | aceito como proposta | docs/adrs/adr-001-monolito-modular.md |
| ADR-002 | PostgreSQL relacional com esquema por contexto | aceito como proposta | docs/adrs/adr-002-postgresql.md |
| ADR-003 | Redis para cache-aside e Pub/Sub, com outbox | aceito como proposta | docs/adrs/adr-003-redis-cache-pubsub.md |
| ADR-004 | Nginx e Docker Compose | aceito como proposta | docs/adrs/adr-004-nginx-docker-compose.md |
| ADR-005 | GitHub Actions e implantação contínua | aceito como proposta | docs/adrs/adr-005-ci-cd-implantacao-continua.md |
| ADR-006 | timeout, retry, circuit breaker e idempotência no gateway | aceito como proposta | docs/adrs/adr-006-resiliencia-pagamento.md |

#### Decisão principal: monólito versus modulith

A escolha é o **monólito modular (modulith)**:

- uma aplicação e uma imagem;
- módulos separados por Bounded Context;
- regras e tabelas encapsuladas;
- interfaces públicas entre contextos;
- eventos Redis Pub/Sub para fatos assíncronos;
- transações locais simples;
- possibilidade de extração futura sem antecipá-la.

O monólito em camadas foi rejeitado porque não evidencia os contextos. Microsserviços foram rejeitados porque elevam custo operacional sem necessidade para o escopo.

### 2.1.4 Quality Scenarios

Formato: estímulo → resposta → métrica.

| ID | Estímulo | Resposta | Métrica valor-alvo |
|---|---|---|---|
| QS-01 | consulta de catálogo | cache ou PostgreSQL paginado | p95 ≤ 300 ms com 100 simultâneos |
| QS-02 | criação de agendamento | transação, conflito e evento | p95 ≤ 500 ms |
| QS-03 | gateway lento | timeout, espera e circuito | p95 total ≤ 2 s |
| QS-04 | tráfego normal | serviço monitorado | disponibilidade ≥ 99,9% |
| QS-08 | reserva simultânea | constraint impede conflito | zero dupla reserva |
| QS-12 | investigação | IDs ligam requisição e evento | 100% com correlação |
| QS-13 | versão defeituosa | rollback da aplicação | rollback ≤ 15 min |

Documento completo: docs/quality/quality-scenarios.md.

---

## 2.2 Estilos arquiteturais e DDD — 1,0 ponto

### 2.2.1 Context Map

~~~mermaid
flowchart LR
    subgraph S[Suporte]
        U[Usuários e Profissionais]
        C[Catálogo de Serviços]
        P[Pagamentos]
    end
    subgraph N[Núcleo]
        A[Agendamento]
    end
    subgraph G[Genérico]
        T[Notificações]
    end

    U -->|identidade| A
    U -->|identidade| C
    U -->|identidade| P
    U -->|identidade| T
    C -->|serviço, duração, preço| A
    A -->|agendamento.criado| P
    A -->|agendamento.cancelado| P
    P -->|pagamento.confirmado| A
    P -->|pagamento.falhou| A
    P -->|pagamento.reembolsado| A
    A -->|agendamento.criado| T
    A -->|agendamento.cancelado| T
    P -->|pagamento.confirmado| T
    P -->|pagamento.falhou| T
    P -->|pagamento.reembolsado| T
~~~

- **Núcleo:** Agendamento;
- **Suporte:** Catálogo, Pagamentos e Usuários/Profissionais;
- **Genérico:** Notificações;
- **Relação principal:** Agendamento publica eventos para Pagamentos e Notificações; Pagamentos devolve o estado de pagamento ao Agendamento.
- **Contagem:** são cinco contextos de domínio; a infraestrutura é núcleo técnico compartilhado e não aparece no mapa como contexto de negócio.

Documento completo: docs/ddd/context-map.md.

### 2.2.2 Bounded Contexts

| Bounded Context | Aggregate roots | Tabelas sugeridas | Interface e eventos |
|---|---|---|---|
| Usuários e Profissionais | User, Professional | usuarios.users, usuarios.professionals | autenticação e perfil público |
| Catálogo de Serviços | Service | catalogo.services | serviço, preço e duração |
| Agendamento | Appointment, ProfessionalSchedule | agendamento.appointments, agendamento.schedules | agendamento.criado e agendamento.cancelado |
| Pagamentos | Payment | pagamentos.payments | consome agendamento; publica pagamento.confirmado, pagamento.falhou e pagamento.reembolsado |
| Notificações | Notification | notificacoes.notifications | consome eventos, sem comandos de retorno |

Relação detalhada: docs/ddd/bounded-contexts.md.

### 2.2.3 Modelo do contexto de Agendamento

**Aggregate root principal:** Appointment.

#### Entities

| Entity | Aggregate | Identidade |
|---|---|---|
| Appointment | Appointment | AppointmentId |
| ScheduleWindow | ProfessionalSchedule | ScheduleWindowId |
| RecurrenceRule | ProfessionalSchedule | composta pela raiz |

#### Value Objects

| Value Object | Conteúdo |
|---|---|
| AppointmentId, ClientId, ProfessionalId, ServiceId | UUID |
| TimeRange | início e fim em UTC |
| Money | centavos e moeda |
| AppointmentStatus | estado permitido |
| CancellationReason | código e descrição opcional |
| PriceSnapshot | valor, moeda e instante de captura |

#### Invariantes principais

1. início anterior ao fim;
2. duração igual à do serviço capturado;
3. preço maior que zero;
4. nenhum intervalo ativo sobreposto para o mesmo profissional;
5. cliente e profissional distintos;
6. transições de estado válidas;
7. confirmação de pagamento não regride para pendente;
8. cancelamento preserva motivo e instante;
9. Agendamento não decide o estado financeiro.

Modelo completo: docs/ddd/agendamento-modelo.md.

---

## 2.3 Integração, APIs e dados — 0,5 ponto

### 2.3.1 OpenAPI 3

Contrato: openapi/openapi.yaml.

| Grupo | Endpoints principais |
|---|---|
| Autenticação | POST /api/v1/auth/register, POST /api/v1/auth/login, POST /api/v1/auth/refresh |
| Serviços | GET/POST /api/v1/services, GET/PATCH /api/v1/services/{serviceId} |
| Profissionais | GET /api/v1/professionals, GET /api/v1/professionals/{professionalId}, GET /api/v1/professionals/{professionalId}/availability |
| Agendamentos | GET/POST /api/v1/appointments, GET /api/v1/appointments/{appointmentId}, POST /api/v1/appointments/{appointmentId}/cancel |
| Pagamentos | GET/POST /api/v1/payments, GET /api/v1/payments/{paymentId}, POST /api/v1/payments/{paymentId}/refund |

O contrato inclui:

- segurança Bearer JWT;
- Idempotency-Key em operações sensíveis;
- X-Request-Id;
- envelope de erro;
- schemas para serviço, profissional, disponibilidade, agendamento e pagamento;
- extensões x-events nas operações que geram eventos;
- gatilho único de pagamento: a tentativa nasce do consumo de agendamento.criado e a rota POST /api/v1/payments apenas retoma a tentativa existente, com unicidade de pagamento ativo por agendamento.

### 2.3.2 PostgreSQL

Decisão:

- uma instância relacional;
- esquemas separados por contexto;
- transações e constraints;
- UUID, timestamptz e dinheiro em centavos;
- snapshot do preço no agendamento;
- constraint de exclusão para impedir agenda sobreposta;
- referências externas por UUID; exceção consciente: chave estrangeira de `pagamentos.pagamentos` para `agendamento.appointments`, com leitura direta da tabela pelo módulo de Pagamentos, decisão registrada no ADR-001.

ADR: docs/adrs/adr-002-postgresql.md.

### 2.3.3 Redis

Decisão:

- cache-aside para catálogo, perfil e disponibilidade;
- TTL entre 60 e 600 segundos, conforme dado;
- invalidação explícita;
- Pub/Sub para eventos;
- outbox transacional e consumidores idempotentes;
- inbox de consumo por consumidor, usada como confirmação;
- reconciliação periódica que republica eventos sem confirmação;
- PostgreSQL como fonte de verdade.

ADR: docs/adrs/adr-003-redis-cache-pubsub.md.

---

## 2.4 Qualidade, resiliência e observabilidade — 0,5 ponto

### 2.4.1 SLOs e SLIs

| ID | SLI | Valor-alvo | Janela |
|---|---|---:|---|
| SLO-01 | disponibilidade | ≥ 99,9% | 30 dias |
| SLO-02 | latência p95 de leitura | ≤ 300 ms | 5 min/1 h |
| SLO-03 | latência p95 de escrita | ≤ 500 ms | 5 min/1 h |
| SLO-04 | taxa de erro 5xx | < 1% | 5 min/1 h |
| SLO-05 | sucesso técnico de pagamento | ≥ 99,5% | 30 min/6 h |
| SLO-06 | latência p95 de pagamento | ≤ 2 s | 10 min |
| SLO-07 | atraso p95 de evento | ≤ 5 min | 10 min/1 h |
| SLO-08 | taxa de acerto do cache | ≥ 70% | 30 min |
| SLO-09 | reservas sobrepostas | 0 | imediata |
| SLO-11 | eventos sem confirmação do consumidor após reconciliação | < 1% | 15 min/1 h |

Documento completo: docs/slo/slos.md.

### 2.4.2 Resiliência

| Mecanismo | Aplicação |
|---|---|
| timeout | gateway 500 ms por tentativa; total de pagamento 2 s, com orçamento verificado de 3 × 500 ms + 300 ms = 1.800 ms; banco e Redis com limites próprios |
| retry | falhas transitórias, até 3 tentativas, espera exponencial com jitter, somente com idempotência |
| circuit breaker | gateway abre acima de 50% de falha em 20 chamadas ou 30 s; fallback 503 estável |
| bulkhead | pools e filas limitados por operação |
| degradação | Redis indisponível leva ao PostgreSQL; outbox preserva eventos |
| falha segura | indisponibilidade do PostgreSQL rejeita escrita sem simular sucesso |
| idempotência | Idempotency-Key para comandos e eventId para consumidores |

Documento completo: docs/quality/resiliencia.md.

### 2.4.3 Observabilidade

- logs JSON com requestId, correlationId, eventId, módulo, operação e resultado;
- métricas HTTP, cache, eventos, gateway, circuito, banco e Redis;
- traces OpenTelemetry;
- dashboards por domínio;
- alertas por burn rate e invariantes;
- logs propostos para cache hit, cache miss, invalidação, publicação e consumo.

Documento completo: docs/quality/observabilidade.md.

---

## 2.5 Entrega contínua — 0,5 ponto

### 2.5.1 Pipeline

Arquivo: .github/workflows/ci-cd.yml.

O esqueleto contém jobs de verificação, imagem, testes de ambiente e produção. A imagem é construída uma vez e propagada por etiqueta SHA. Cada job de implantação obtém o código do repositório para copiar os scripts versionados. Produção exige aprovação e rollback em falha da verificação de saúde.

Documento completo: docs/ci-cd/pipeline.md.

### 2.5.2 Estratégia de implantação e rollback

- implantação contínua simples com substituição da réplica do Compose;
- download da imagem por digest e recriação do serviço da API;
- verificação de saúde interna, teste de fumaça externo e só então promoção da versão;
- registro da implantação em andamento em deploying-image, da versão implantada em pending-image, da promovida em current-image e da anterior em previous-image, no host de implantação;
- rollback para o digest anterior registrado: current-image enquanto a nova versão está pendente e previous-image depois da promoção; automático em falha de saúde ou de fumaça e manual em regressão de métricas;
- migrações no padrão expandir-contract;
- nenhuma reversão destrutiva de banco;
- tráfego progressivo e blue/green ficam como evolução, pois exigem orquestrador fora do Compose de referência.

Documento completo: docs/ci-cd/deploy-strategy.md.

### 2.5.3 Runbook de incidentes

O runbook cobre:

1. API indisponível ou muitos 5xx;
2. Redis indisponível;
3. PostgreSQL indisponível;
4. gateway de pagamento indisponível;
5. backlog ou perda aparente de eventos;
6. dupla reserva;
7. regressão de implantação.

Cada incidente possui detecção, impacto, mitigação, recuperação e escalonamento.

Documento completo: docs/runbook/runbook.md.

---

## Mapa de rastreabilidade deste entregável

| Item da rubrica | Evidência principal | Arquivos de apoio |
|---|---|---|
| 2.1 C4 nível 1 | diagrama C4Context | docs/c4/c4-contexto.md |
| 2.1 C4 nível 2 | diagrama C4Container | docs/c4/c4-containers.md |
| 2.1 ADRs | decisão e alternativas | docs/adrs/adr-001 a adr-006 |
| 2.1 Quality Scenarios | estímulo → resposta → métrica | docs/quality/quality-scenarios.md |
| 2.2 Context Map | domínios, subdomínios e relações | docs/ddd/context-map.md |
| 2.2 Bounded Contexts | responsabilidades e eventos | docs/ddd/bounded-contexts.md |
| 2.2 Entities, VOs e Aggregates | modelo do Agendamento | docs/ddd/agendamento-modelo.md |
| 2.3 OpenAPI 3 | contrato principal | openapi/openapi.yaml |
| 2.3 ADR PostgreSQL | justificativa e alternativas | docs/adrs/adr-002-postgresql.md |
| 2.3 ADR Redis | justificativa e alternativas | docs/adrs/adr-003-redis-cache-pubsub.md |
| 2.4 SLO/SLI | tabela e error budget | docs/slo/slos.md |
| 2.4 Resiliência | timeout, retry e circuito | docs/quality/resiliencia.md |
| 2.4 Observabilidade | logs, métricas, traces e alertas | docs/quality/observabilidade.md |
| 2.5 Pipeline | arquivo CI/CD | .github/workflows/ci-cd.yml |
| 2.5 Implantação e rollback | estratégia e gatilhos | docs/ci-cd/deploy-strategy.md |
| 2.5 Runbook | procedimentos de incidente | docs/runbook/runbook.md |
| 2.5 Backup e restauração | procedimento de backup, RPO e RTO | docs/ci-cd/backup.md |

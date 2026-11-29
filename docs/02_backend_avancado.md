# Entregável 3 — Back-end Avançado

> **Projeto:** AgendaPay — API REST de agendamento de serviços com pagamentos online  
> **Arquitetura:** monólito modular (modulith) em Node.js + TypeScript  
> **Insumos:** documentos 1 e 2 deste projeto (escopo, arquitetura e decisões canônicas)

## 3.1 Objetivo e stack

O back-end implementa a API REST descrita em openapi/openapi.yaml, com cinco módulos de domínio que se comunicam por eventos no Redis Pub/Sub e compartilham somente o núcleo técnico (cache, mensageria, autenticação técnica, logs e métricas).

| Item | Escolha | Versão declarada |
|---|---|---|
| Linguagem | TypeScript em modo estrito | 5.7 |
| Runtime | Node.js | 24 (imagem node:24-alpine) |
| Framework HTTP | Express | 4.21 |
| Banco de dados | PostgreSQL | 16 (imagem postgres:16-alpine) |
| Cache e mensageria | Redis | 7 (imagem redis:7-alpine) |
| Proxy reverso | Nginx | 1.27 (imagem nginx:1.27-alpine) |
| Validação de entrada | Zod | 3.24 |
| Hash de senha | Argon2id (@node-rs/argon2) | 2.x |
| Logs | Pino (JSON) | 9.x |
| Testes | Vitest | 2.1 |
| Orquestração | Docker Compose | formato v2 |

A modularidade é real no código: cada contexto tem pastas `domain`, `application`, `infrastructure` e `presentation`, e nenhum módulo importa repositório interno de outro. A comunicação entre contextos acontece por eventos `agendamento.criado`, `agendamento.cancelado`, `pagamento.confirmado`, `pagamento.falhou` e `pagamento.reembolsado`.

## 3.2 Estrutura do código

~~~text
src/
  server.ts                     bootstrap: configuracao, pool, redis, servicos, relay e consumidores
  app.ts                        composicao do Express e middlewares globais
  config/env.ts                 variaveis de ambiente validadas com Zod
  shared/
    cache/                      cliente Redis e cache-aside
    database/                   pool, transacoes e helpers de consulta
    errors/                     hierarquia de erros e catalogo concreto
    events/                     nomes canonicos, envelope, outbox, inbox, publicador e consumidor
    http/                       request-id, autenticacao, async handler e tratamento de erros
    logger/                     logger JSON com contexto de requisicao
    resilience/                 circuit breaker
  modules/
    agendamento/                dominio, casos de uso, repositorio, consumidor e rotas
    pagamentos/                 dominio, casos de uso, repositorio, gateway, consumidor e rotas
    usuarios/                   cadastro, login, refresh e perfil profissional
    catalogo/                   servicos com cache e invalidacao
    notificacoes/               notificacoes geradas a partir de eventos
  workers/event-relay.ts        publicacao da outbox e reconciliacao
docker/
  nginx/nginx.conf              proxy reverso
  postgres/init/001_schema.sql  esquema por contexto, outbox e inbox
tests/unit/                     testes unitarios
~~~

Regras de dependencia aplicadas:

- `presentation` depende de `application`; `application` depende de `domain` e de interfaces de infraestrutura injetadas;
- `domain` nao importa Express, PostgreSQL, Redis nem qualquer biblioteca externa;
- SQL e clientes de infraestrutura ficam apenas em `infrastructure`;
- a communication entre contextos usa a publicação de eventos, nunca acesso direto a tabelas alheias; o contexto de Agendamento lê apenas a projeção pública `catalogo.v_servicos_publicados`.

## 3.3 Cache Redis com cache-aside

### 3.3.1 Estratégia

O acesso segue o padrão cache-aside em src/shared/cache/cache-aside.ts:

1. a aplicação tenta ler a chave no Redis;
2. em `hit`, devolve o valor desserializado e registra o log `cache.operation` com `outcome: hit`;
3. em `miss`, carrega da fonte de verdade, grava no Redis com TTL e registra o log com `outcome: miss`;
4. em falha do Redis, a requisição continua pela fonte de verdade e o log registra `outcome: error`, sem derrubar a API;
5. quando o cache está desabilitado, o resultado é `outcome: bypass`.

### 3.3.2 TTL por contexto

| Chave | TTL | Variável | Justificativa |
|---|---|---|---|
| `catalogo:services:v1:list:*` | 300 s | CACHE_TTL_CATALOGO_SECONDS | catálogo muda com pouca frequência |
| `profissionais:v1:*` | 600 s | CACHE_TTL_PROFISSIONAIS_SECONDS | perfil profissional muda raramente |
| `agenda:v1:disponibilidade:*` | 60 s | CACHE_TTL_AGENDA_SECONDS | disponibilidade muda a cada nova reserva |
| padrão para demais leituras | 120 s | CACHE_TTL_SECONDS | valor-alvo de projeto |

Os valores são **valor-alvo** de projeto e podem ser ajustados por variável de ambiente.

### 3.3.3 Invalidação

A invalidação é feita por evento de domínio, não por tempo:

- criação, alteração e desativação de serviço invalidam o prefixo `catalogo:services:v1:` por varredura incremental (`SCAN` com `MATCH`), em src/shared/cache/cache-aside.ts;
- criação e cancelamento de agendamento invalidam a disponibilidade do profissional (`agenda:v1:disponibilidade:<profissional>:`);
- o consumidor de Agendamento também invalida essa disponibilidade quando o pagamento falha: a reserva deixa de ocupar o horário e o `UPDATE` retorna o `profissional_id` usado como prefixo (src/modules/agendamento/application/consumidores-agendamento.ts);
- a invalidação registra log `cache.operation` com `outcome: invalidation`, chave afetada e quantidade removida.

### 3.3.4 Logs de cache

~~~json
{
  "timestamp": "2026-03-10T13:00:00.000Z",
  "level": "info",
  "message": "cache.operation",
  "outcome": "miss",
  "cacheKey": "catalogo:services:v1:list:1:20",
  "ttlSeconds": 300,
  "durationMs": 3.12,
  "requestId": "0f1c0f6e-6c0a-4f2a-9b1a-5f0f2b6f1a11",
  "correlationId": "0f1c0f6e-6c0a-4f2a-9b1a-5f0f2b6f1a11",
  "service": "agendapay-api",
  "environment": "development"
}
~~~

Valores de `outcome`: `hit`, `miss`, `invalidation`, `bypass` e `error`. O exemplo é contrato ilustrativo, não registro de execução real.

## 3.4 Eventos com Redis Pub/Sub

### 3.4.1 Fluxo de publicação

1. o caso de uso grava o evento na tabela `outbox.events` **dentro da mesma transação** da regra de negócio (src/shared/events/outbox-repository.ts);
2. o relay (src/workers/event-relay.ts) lê a outbox a cada `OUTBOX_POLL_INTERVAL_MS` e publica no canal `agendapay.eventos`;
3. após a publicação, a linha recebe `published_at`; falhas incrementam `publish_attempts` e registram `last_error`;
4. o relay de reconciliacao republica eventos publicados sem confirmacao apos a janela definida, ate o limite de `RECONCILIATION_MAX_REPUBLISHES`.

Esse desenho evita a perda de evento entre a gravacao do estado e a publicacao, sem depender da entrega do Pub/Sub.

### 3.4.2 Envelope

~~~json
{
  "eventId": "9f1b0f0e-3d3e-4f2a-9a1c-6c1f0b5f2a22",
  "occurredAt": "2026-03-10T13:00:00.000Z",
  "schemaVersion": 1,
  "correlationId": "0f1c0f6e-6c0a-4f2a-9b1a-5f0f2b6f1a11",
  "type": "agendamento.criado",
  "aggregate": { "id": "8c0f...", "type": "Agendamento" },
  "payload": {
    "agendamentoId": "8c0f...",
    "profissionalId": "7b1f...",
    "clienteId": "6a2e...",
    "inicio": "2026-03-12T13:00:00.000Z",
    "fim": "2026-03-12T14:00:00.000Z",
    "valorCentavos": 12000,
    "moeda": "BRL"
  }
}
~~~

O envelope é validado com Zod na entrada do consumidor: evento com tipo fora do catálogo canônico é descartado e registrado em log.

### 3.4.3 Logs de publicação e de consumo

~~~json
{
  "level": "info",
  "message": "event.published",
  "eventType": "agendamento.criado",
  "eventId": "9f1b0f0e-3d3e-4f2a-9a1c-6c1f0b5f2a22",
  "correlationId": "0f1c0f6e-6c0a-4f2a-9b1a-5f0f2b6f1a11",
  "aggregateId": "8c0f...",
  "canal": "agendapay.eventos",
  "durationMs": 1.8
}
~~~

~~~json
{
  "level": "info",
  "message": "event.consumed",
  "eventType": "agendamento.criado",
  "eventId": "9f1b0f0e-3d3e-4f2a-9a1c-6c1f0b5f2a22",
  "correlationId": "0f1c0f6e-6c0a-4f2a-9b1a-5f0f2b6f1a11",
  "consumidor": "agendapay",
  "outcome": "success",
  "duplicate": false,
  "durationMs": 12.4
}
~~~

### 3.4.4 Confirmação de consumo e idempotência

- cada consumidor grava a confirmação em `inbox.consumidores` com a chave `(consumidor, event_id)`;
- o segundo recebimento do mesmo evento é identificado como duplicado e não repete o efeito;
- a confirmação atualiza `confirmed_at` na outbox, base do SLO-11 (eventos sem confirmação após reconciliação inferior a 1%, valor-alvo);
- o gatilho de pagamento é único: a tentativa nasce do consumo de `agendamento.criado` e a rota `POST /api/v1/payments` apenas retoma a tentativa existente, com unicidade de pagamento ativo por agendamento garantida pelo índice parcial `pagamentos_unico_ativo_idx`.

### 3.4.5 Consumidores registrados e gatilho de pagamento

O bootstrap em `src/server.ts` registra três consumidores no `EventSubscriber`, cada um com seu rótulo na confirmação da inbox:

| Rótulo | Eventos tratados | Efeito |
|---|---|---|
| `agendamento` | `pagamento.confirmado`, `pagamento.falhou` | atualiza o status da reserva para `CONFIRMADO` ou `FALHO`; quando o pagamento falha, invalida o cache de disponibilidade do profissional, porque o horário volta a ficar livre |
| `pagamentos` | `agendamento.criado` | inicia a tentativa de pagamento do agendamento |
| `notificacoes` | `agendamento.criado`, `agendamento.cancelado`, `pagamento.confirmado` | gera as notificações do usuário |

O consumidor de Pagamentos fica em `src/modules/pagamentos/application/consumidor-pagamentos.ts` e chama `PagamentoService.iniciarPorAgendamento(agendamentoId, correlationId)`. A idempotência não depende apenas da inbox: o serviço consulta o pagamento ativo do agendamento e só cria um registro novo quando não existe pagamento em `PENDENTE`, `PROCESSANDO` ou `CONFIRMADO`, o que evita segunda cobrança quando o mesmo evento é reprocessado. Cada consumo bem-sucedido gera o log estruturado `payment.triggered_by_agendamento` com `eventId`, `correlationId`, `agendamentoId`, `pagamentoId` e `status`; evento sem `agendamentoId` no payload é registrado como `payment.trigger_skipped` e não cria pagamento.

### 3.4.6 Pagamento sem chamada externa dentro da transação

O fluxo de pagamento separa o trabalho de banco do trabalho externo, para não segurar conexão do pool durante a chamada ao gateway (até 2 s com repetições):

| Etapa | Escopo | Operações |
|---|---|---|
| 1 | transação curta | verifica idempotência, verifica pagamento ativo, cria o pagamento como `PENDENTE` e registra a chave de idempotência |
| 2 | fora de transação | registra a tentativa e chama `gateway.autorizar` |
| 3 | transação curta | atualiza o status para `CONFIRMADO` ou `FALHOU` e grava o evento na outbox |

Se o gateway lançar `GatewayIndisponivelError`, o pagamento **permanece gravado**: ele volta ao status `PENDENTE`, com a contagem de tentativas preservada, e o erro é registrado no log `payment.gateway_unavailable` e propagado. A idempotência continua válida porque a chave foi confirmada na etapa 1, e a unicidade de pagamento ativo por agendamento é garantida pelo índice parcial `pagamentos_unico_ativo_idx`. A tentativa é retomada depois pela rota `POST /api/v1/payments` ou por nova entrega do evento `agendamento.criado`, que o consumidor processa de forma idempotente.

Limitação conhecida: se o processo cair entre a etapa 2 e a etapa 3, o pagamento fica em `PROCESSANDO` e não é retomado automaticamente; a evolução prevista é tratar `PROCESSANDO` como estado retomável.

## 3.5 Docker Compose

### 3.5.1 Serviços

| Serviço | Imagem | Porta exposta | Função |
|---|---|---|---|
| api | construída a partir do Dockerfile, publicada por digest no pipeline | 8080 (interna) | API REST, relay e consumidores |
| postgres | postgres:16-alpine | — | fonte de verdade, schemas por contexto, outbox e inbox |
| redis | redis:7-alpine | — | cache-aside e Pub/Sub |
| nginx | nginx:1.27-alpine | `HTTP_PORT` (8088 por padrão) | proxy reverso e entrada pública |

### 3.5.2 Recursos declarados

- **volumes nomeados**: `postgres-data` e `redis-data`, com persistência entre recriações de contêiner;
- **healthchecks**: `pg_isready` no PostgreSQL, `redis-cli ping` no Redis, `wget /health/ready` na API e `wget /health/live` no Nginx, com `depends_on` na condição `service_healthy`;
- **proxy reverso**: docker/nginx/nginx.conf encaminha para `api:8080`, repassa `X-Request-Id` e `X-Forwarded-*`, define timeouts de 2 s para conexão e 30 s para leitura, e uma nova tentativa em caso de erro, timeout ou 502/503/504;
- **variáveis**: todas as configurações ficam em `.env` (modelo em `.env.example`), com `env_file` no serviço da API e interpolação do Compose para portas, segredos e timeouts;
- **imagem por digest**: `APP_IMAGE` é lida do ambiente, de modo que o pipeline implanta exatamente a versão construída e registrada.

### 3.5.3 Subida com um comando

~~~text
docker compose up -d --build
docker compose ps
~~~

A sequência aplica o esquema inicial automaticamente: o PostgreSQL executa docker/postgres/init/001_schema.sql na primeira criação do volume. Para ambientes já existentes, o comando `npm run migrate`, executado em um ambiente com as dependências de desenvolvimento instaladas, aplica os arquivos ainda não registrados em `public.schema_migrations`.

## 3.6 API: requisição, identificação e erros

### 3.6.1 Request ID e correlação

O middleware src/shared/http/request-context.middleware.ts:

- aceita `X-Request-Id` e `X-Correlation-Id` quando válidos (8 a 128 caracteres) e gera UUID quando ausentes;
- devolve `X-Request-Id` na resposta;
- cria um logger filho com `requestId` e `correlationId`, presente em **todos** os logs da requisição;
- registra, ao final, `http.request.completed` com método, rota, status e duração.

O `correlationId` atravessa a fronteira assíncrona: ele é gravado no envelope do evento e lido pelos consumidores, o que permite seguir uma reserva do cliente até a notificação.

### 3.6.2 Tratamento centralizado de erros

O middleware src/shared/http/error-handler.middleware.ts converte qualquer erro no envelope único da API:

~~~json
{
  "error": {
    "code": "SCHEDULE_CONFLICT",
    "message": "O profissional já possui reserva neste intervalo",
    "details": { "profissionalId": "7b1f...", "inicio": "2026-03-12T13:00:00.000Z" },
    "correlationId": "0f1c0f6e-6c0a-4f2a-9b1a-5f0f2b6f1a11"
  }
}
~~~

### 3.6.3 Domínio, aplicação e infraestrutura

A distinção é feita pela hierarquia de src/shared/errors/base-error.ts:

| Categoria | Classes | Mensagem ao cliente | Log |
|---|---|---|---|
| domínio | DomainError: conflito de agenda, transição inválida, serviço indisponível, pagamento não reembolsável | a própria, com detalhes | warn, com código |
| aplicação | ApplicationError: entrada inválida, operação não permitida, conflito de idempotência | a própria, com detalhes | warn, com código |
| infraestrutura | InfrastructureError: banco, cache, gateway e broker indisponíveis | mensagem genérica, sem detalhes | error, com causa e pilha |

Assim, falha de banco, cache ou gateway nunca expõe detalhe interno ao cliente, enquanto regra de negócio continua explicada de forma útil. Erros de validação do Zod são traduzidos para `VALIDATION_ERROR` com a lista de campos.

## 3.7 Resiliência implementada no código

- **timeout por tentativa**: 500 ms por chamada ao gateway (src/modules/pagamentos/infrastructure/gateway/gateway-resiliente.ts);
- **repetição**: até 3 tentativas com espera de 100 ms e 200 ms, somente para operações idempotentes, com a chave de idempotência preservada;
- **orçamento**: 3 × 500 ms + 300 ms de espera = 1.800 ms, dentro da janela de 2.000 ms do pagamento;
- **circuit breaker**: abre com mais de 50% de falhas em 20 chamadas dentro de 30 s, permanece aberto por 30 s e aceita 3 chamadas de teste em estado semiaberto;
- **banco**: transações curtas e delimitadas, com `ROLLBACK` em qualquer falha; os repositórios de Agendamento e de Pagamentos aceitam um `client` opcional e, dentro de `withTransaction`, a escrita do domínio, o registro de idempotência e a inserção do evento na outbox usam o mesmo cliente da transação, portanto são confirmados ou revertidos juntos; a chamada ao gateway fica fora de qualquer transação, conforme a seção 3.4.6;
- **agenda**: a restrição de exclusão `appointments_sem_conflito` impede reservas sobrepostas no próprio banco, e o erro do PostgreSQL é traduzido para `SCHEDULE_CONFLICT`.

## 3.8 Verificação executada

Os comandos abaixo foram executados neste projeto:

| Verificação | Comando | Resultado |
|---|---|---|
| verificação de tipos | `npm run typecheck` | sem erros (código de saída 0) |
| testes unitários | `npm test` | 11 arquivos, 32 testes aprovados (código de saída 0) |
| cobertura | `npm test -- --coverage` | relatório do provedor v8 gerado na pasta `coverage/` (18,71% de linhas no total do código) |
| compilação | `npm run build` | compilação TypeScript concluída (código de saída 0) |
| pipeline de CI/CD | GitHub Actions, push em `main` no repositório público | execução aprovada: verificação de tipos e testes, construção da imagem e publicação em `ghcr.io/skyuzu15/projeto-agendapay:<sha>`, com as etapas de implantação concluídas e aviso de ambiente não configurado |

Cobertura dos testes unitários: cache-aside (hit, miss, invalidação e bypass), circuit breaker (abertura e recuperação), gateway resiliente (orçamento de repetição e aprovação direta), domínio do agendamento (transições de estado), catálogo de eventos canônicos e envelope, serviço de pagamentos (retomada idempotente sem segunda cobrança), consumidor de Pagamentos (registro, início do pagamento, idempotência no evento repetido e descarte de evento sem identificador), consumidor de Agendamento (invalidação do cache de disponibilidade quando o pagamento falha), pagamento sem chamada externa em transação (gateway chamado sem conexão do pool em uso, falha do gateway mantendo o pagamento pendente e status e evento gravados na mesma transação), escrita transacional da outbox (mesmo cliente da transação para escrita do domínio, idempotência e evento) e serviço de autenticação (cadastro com hash, recusa genérica de credenciais e renovação de token). A cobertura global de 18,71% de linhas reflete o escopo unitário da suíte: rotas HTTP, adaptadores de banco e clientes de infraestrutura não são exercitados sem o ambiente com Docker.

Limitação declarada: o ambiente de desenvolvimento usado não possui Docker, portanto a subida do Compose e a verificação de integração com PostgreSQL e Redis não foram executadas aqui; o procedimento está documentado e o pipeline de CI/CD executa a verificação de imagem e o teste de fumaça no ambiente de testes.

## 3.9 Observabilidade aplicada ao código

| Elemento | Implementação |
|---|---|
| logs de cache | `cache.operation` com `outcome`, `cacheKey`, TTL e duração |
| logs de publicação | `event.published` e `event.publish_failed` com tipo, `eventId` e canal |
| logs de consumo | `event.consumed`, `event.consume_failed` e `event.consume_rejected` com consumidor e duplicidade |
| requisição | `http.request.completed` com rota, status e duração |
| correlação | `requestId` e `correlationId` em todos os logs, inclusive nos eventos |
| falhas de infraestrutura | log `error` com causa e pilha; mensagem pública genérica |

As métricas, dashboards e alertas permanecem descritos em docs/quality/observabilidade.md e docs/slo/slos.md, com os mesmos nomes de evento usados no código.

## 3.10 Mapa de rastreabilidade do entregável

| Item da rubrica | Onde está evidenciado |
|---|---|
| cache Redis com TTL | src/shared/cache/cache-aside.ts, src/shared/cache/cache-keys.ts, 3.3.2 |
| invalidação de cache | src/shared/cache/cache-aside.ts, 3.3.3 |
| logs de hit, miss e invalidação | src/shared/cache/cache-aside.ts, 3.3.4 |
| eventos com Pub/Sub | src/shared/events/*, src/workers/event-relay.ts, 3.4 |
| logs de publicação e consumo | src/shared/events/event-publisher.ts, src/shared/events/event-subscriber.ts, 3.4.3 |
| confirmação de consumo e reconciliação | src/shared/events/inbox-repository.ts, src/workers/event-relay.ts, 3.4.4 |
| consumidor de Pagamentos e início do pagamento | src/modules/pagamentos/application/consumidor-pagamentos.ts, src/modules/pagamentos/application/pagamento.service.ts, src/server.ts, 3.4.5 |
| escrita transacional da outbox | src/shared/database/pool.ts, src/modules/agendamento/infrastructure/agendamento-repository.ts, src/modules/pagamentos/infrastructure/pagamento-repository.ts, 3.7 |
| gateway fora da transação e pagamento retomável | src/modules/pagamentos/application/pagamento.service.ts, 3.4.6 |
| invalidação do cache quando o pagamento falha | src/modules/agendamento/application/consumidores-agendamento.ts, src/shared/cache/cache-keys.ts, 3.3.3 |
| Docker Compose com API, PostgreSQL, Redis e Nginx | docker-compose.yml, 3.5.1 |
| proxy reverso | docker/nginx/nginx.conf, 3.5.2 |
| healthchecks, volumes e `.env` | docker-compose.yml, .env, .env.example, 3.5.2 |
| subida com um comando | 3.5.3 |
| código modular com DTOs, serviços e controllers | src/modules/*, 3.2 |
| request ID nos logs | src/shared/http/request-context.middleware.ts, 3.6.1 |
| tratamento centralizado de erros | src/shared/http/error-handler.middleware.ts, 3.6.2 |
| distinção entre erro de domínio e de infraestrutura | src/shared/errors/base-error.ts, 3.6.3 |
| resiliência de pagamento | src/shared/resilience/circuit-breaker.ts, src/modules/pagamentos/infrastructure/gateway/*, 3.7 |
| consistência com a arquitetura e o OpenAPI | openapi/openapi.yaml, docs/01_arquitetura_software.md |

## 3.11 Limitações conhecidas

- o gateway de pagamento é um adaptador simulado, conforme a rubrica; nenhum dado de cartão é tratado;
- a entrega do Pub/Sub continua sendo *at-most-once*; a garantia de recuperação vem da outbox, da inbox e da reconciliação;
- o cache assume consistência eventual; leituras financeiras não usam cache;
- a implantação em host único usa uma réplica da API, como declarado no ADR de CI/CD;
- a suíte atual é unitária: testes de integração com PostgreSQL e Redis entram no pipeline de CI/CD quando houver ambiente com Docker.


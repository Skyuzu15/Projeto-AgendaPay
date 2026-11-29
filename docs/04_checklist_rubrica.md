# Entregável 5 — Checklist final: rubrica, arquivos e evidências

> **Projeto:** AgendaPay — API REST de agendamento de serviços com pagamentos online  
> **Disciplinas:** Arquitetura de Software (3,0), Back-end Avançado (3,0) e Tech Forge (3,0)  
> **Finalidade:** permitir que cada item da rubrica seja localizado em um arquivo do projeto e conferido rapidamente.

## 1. Como ler este checklist

- **Presente** significa que a evidência documental ou de código existe no arquivo indicado e pode ser aberta para conferência.
- A coluna **Verificação** traz o comando ou o caminho exato usado para checar o item.
- Todo número quantitativo dos artefatos é **valor-alvo** ou proposta; nenhum resultado de execução, métrica observada, cliente real ou pessoa real é afirmado.
- Este checklist não substitui a leitura dos documentos: ele indica onde cada item foi tratado.

## 2. Painel dos entregáveis

| # | Disciplina | Entregável | Documento principal | Anexos |
|---|---|---|---|---|
| 1 | Projeto | Projeto do sistema | docs/00_projeto.md | — |
| 2 | Arquitetura de Software (3,0) | Arquitetura de Software | docs/01_arquitetura_software.md | docs/c4/, docs/adrs/, docs/ddd/, docs/quality/, docs/slo/, docs/ci-cd/, docs/runbook/, openapi/openapi.yaml, .github/workflows/ci-cd.yml, scripts/ |
| 3 | Back-end Avançado (3,0) | Back-end Avançado | docs/02_backend_avancado.md | src/, tests/unit/, docker/, docker-compose.yml, Dockerfile, .env.example, scripts/migrate.ts |
| 4 | Tech Forge (3,0) | Tech Forge | docs/03_tech_forge.md | docs/jira/, docs/cynefin/, docs/agile/ |
| 5 | Avaliação final | Checklist rubrica para arquivo | docs/04_checklist_rubrica.md | — |

## 3. Bloco A — Projeto

| Item da rubrica | Onde está | Verificação | Situação |
|---|---|---|---|
| Identificação do projeto, problema e público-alvo | docs/00_projeto.md, seções 1 e 2 | abrir o arquivo | Presente |
| Objetivo do produto e escopo incluído e excluído | docs/00_projeto.md, seção 3 | abrir o arquivo | Presente |
| Stack obrigatória (Node.js, TypeScript, Express, PostgreSQL, Redis, Nginx, Docker Compose, GitHub Actions) | docs/00_projeto.md, seção 4 | busca por `node.js`, `typescript`, `express`, `postgresql`, `redis`, `nginx`, `docker compose`, `github actions` | Presente |
| Arquitetura escolhida: monólito modular com eventos via Redis Pub/Sub | docs/00_projeto.md, seção 5; docs/01_arquitetura_software.md | busca por `monólito modular` e `Pub/Sub` | Presente |
| Fluxo principal do cliente, do login ao pagamento | docs/00_projeto.md, seção 6 | abrir o diagrama | Presente |
| Regra de disparo do pagamento | docs/00_projeto.md, seção 6.3 | busca por `agendamento.criado` | Presente |
| Papéis e regras de acesso | docs/00_projeto.md, seção 7 | busca por `CLIENT`, `PROFESSIONAL`, `ADMIN` | Presente |
| Premissas, riscos e limitações declaradas | docs/00_projeto.md, seção 8 | abrir o arquivo | Presente |

## 4. Bloco B — Arquitetura de Software (3,0)

| Item da rubrica | Onde está | Verificação | Situação |
|---|---|---|---|
| 2.1 C4 nível 1 (Contexto) | docs/c4/c4-contexto.md | diagrama Mermaid `flowchart LR` | Presente |
| 2.1 C4 nível 2 (Contêineres) | docs/c4/c4-containers.md | diagrama Mermaid `flowchart TB` | Presente |
| 2.1 ADR "monólito versus modulith" | docs/adrs/adr-001-monolito-modular.md | seções Contexto, Decisão, Alternativas e Consequências | Presente |
| 2.1 Decisão consciente sobre acesso direto ao banco entre contextos | docs/adrs/adr-001-monolito-modular.md, seção "Acesso direto ao banco entre contextos"; docs/ddd/context-map.md, regra 8 | trade-off e evolução futura registrados | Presente |
| 2.1 ADR PostgreSQL | docs/adrs/adr-002-postgresql.md | idem | Presente |
| 2.1 ADR Redis | docs/adrs/adr-003-redis-cache-pubsub.md | idem | Presente |
| 2.1 ADR Nginx e Docker Compose | docs/adrs/adr-004-nginx-docker-compose.md | idem | Presente |
| 2.1 ADR CI/CD | docs/adrs/adr-005-ci-cd-implantacao-continua.md | idem | Presente |
| 2.1 ADR resiliência do gateway | docs/adrs/adr-006-resiliencia-pagamento.md | idem | Presente |
| 2.1 Quality Scenarios com estímulo, resposta e métrica | docs/quality/quality-scenarios.md | tabela QS-01 a QS-13 | Presente |
| 2.2 Context Map com relações entre contextos | docs/ddd/context-map.md | tabela de relações e diagrama | Presente |
| 2.2 Bounded Contexts com responsabilidades e eventos | docs/ddd/bounded-contexts.md | cinco contextos de domínio | Presente |
| 2.2 Entities, Value Objects e Aggregates do Agendamento | docs/ddd/agendamento-modelo.md | tabelas de entidades, VOs e agregados | Presente |
| 2.3 Contrato OpenAPI 3 | openapi/openapi.yaml | `openapi: 3.0.3` e 18 operações | Presente |
| 2.3 ADR PostgreSQL justificado | docs/adrs/adr-002-postgresql.md | alternativas avaliadas | Presente |
| 2.3 ADR Redis justificado | docs/adrs/adr-003-redis-cache-pubsub.md | alternativas avaliadas | Presente |
| 2.4 SLOs e SLIs com error budget | docs/slo/slos.md | tabela SLO-01 a SLO-11 | Presente |
| 2.4 Resiliência: timeout, retry e circuit breaker | docs/quality/resiliencia.md; docs/adrs/adr-006-resiliencia-pagamento.md | busca por `500 ms`, `3 tentativas`, `50%` | Presente |
| 2.4 Observabilidade: logs, métricas, traces e alertas | docs/quality/observabilidade.md | correlação por `requestId` e `correlationId` | Presente |
| 2.5 Esqueleto de GitHub Actions | .github/workflows/ci-cd.yml | jobs `verify`, `image`, `deploy-test`, `deploy-production` | Presente |
| 2.5 Estratégia de implantação e rollback | docs/ci-cd/deploy-strategy.md | marcadores `pending-image`, `current-image`, `previous-image`, `deploying-image` | Presente |
| 2.5 Pipeline, scripts de apoio e documentação | docs/ci-cd/pipeline.md; scripts/deploy.sh, scripts/promote.sh, scripts/rollback.sh, scripts/backup.sh | abrir o diretório | Presente |
| 2.5 Runbook de incidentes | docs/runbook/runbook.md | sete incidentes com Detecção, Impacto, Mitigação, Recuperação e Escalonamento | Presente |
| 2.5 Backup e restauração com RPO e RTO | docs/ci-cd/backup.md | busca por `RPO` e `RTO` | Presente |

## 5. Bloco C — Back-end Avançado (3,0)

| Item da rubrica | Onde está | Verificação | Situação |
|---|---|---|---|
| Cache Redis com padrão cache-aside | src/shared/cache/cache-aside.ts | método `getOrSet` | Presente |
| TTL por contexto de leitura | src/config/env.ts; docs/02_backend_avancado.md, seção 3.3.2 | variáveis `CACHE_TTL_SECONDS` e afins | Presente |
| Invalidação de cache por escrita | src/shared/cache/cache-aside.ts; src/modules/catalogo/application/servico.service.ts | método `invalidate` | Presente |
| Logs de hit, miss, invalidação, bypass e erro | src/shared/cache/cache-aside.ts; docs/02_backend_avancado.md, seção 3.3.4 | busca por `cache.operation` | Presente |
| Eventos com Redis Pub/Sub | src/shared/events/event-publisher.ts; src/shared/events/event-subscriber.ts; src/workers/event-relay.ts | canal `agendapay.eventos` | Presente |
| Logs de publicação e de consumo | src/shared/events/event-publisher.ts; src/shared/events/event-subscriber.ts | `event.published` e `event.consumed` | Presente |
| Outbox transacional, inbox e reconciliação | src/shared/events/outbox-repository.ts; src/shared/events/inbox-repository.ts; src/workers/event-relay.ts | busca por `outbox.events` e `inbox.consumidores` | Presente |
| docker-compose.yml com API, PostgreSQL, Redis e Nginx | docker-compose.yml | quatro serviços | Presente |
| Proxy reverso | docker/nginx/nginx.conf | `proxy_pass http://agendapay_api` | Presente |
| Healthchecks | docker-compose.yml | quatro `healthcheck:` | Presente |
| Volumes | docker-compose.yml | `postgres-data` e `redis-data` | Presente |
| Variáveis de ambiente | .env; .env.example | chaves de aplicação, banco, cache, eventos e autenticação | Presente |
| Subida com um comando | docs/02_backend_avancado.md, seção 3.5.3 | `docker compose up -d --build` | Presente |
| Código modular com DTOs, serviços e controllers | src/modules/{usuarios,catalogo,agendamento,pagamentos,notificacoes}/ | pastas domain, application, infrastructure e presentation | Presente |
| Request ID e correlação nos logs | src/shared/http/request-context.middleware.ts | `X-Request-Id` e `correlationId` | Presente |
| Tratamento centralizado de erros | src/shared/http/error-handler.middleware.ts | envelope `error.code`, `error.message`, `error.correlationId` | Presente |
| Distinção entre erro de domínio e de infraestrutura | src/shared/errors/base-error.ts | `DomainError`, `ApplicationError`, `InfrastructureError` | Presente |
| Resiliência do gateway implementada | src/shared/resilience/circuit-breaker.ts; src/modules/pagamentos/infrastructure/gateway/gateway-resiliente.ts | timeout, repetição e circuito | Presente |
| Esquema do banco por contexto | docker/postgres/init/001_schema.sql | schemas dos cinco contextos, `outbox` e `inbox` | Presente |
| Testes unitários | tests/unit/ | `npm test` | Presente |

## 6. Bloco D — Tech Forge (3,0)

| Item da rubrica | Onde está | Verificação | Situação |
|---|---|---|---|
| 4.1 Estrutura do Jira: projeto, chave, tipo, visão e responsáveis por papel | docs/jira/jira-estrutura.md, seção 1 | busca por `AGP` e `Scrum` | Presente |
| 4.1 Épicos por Bounded Context e de infraestrutura técnica | docs/jira/jira-estrutura.md, seção 2 | seis épicos, sendo cinco de domínio | Presente |
| 4.1 Tipos de issue Épico, História, Tarefa e Bug | docs/jira/jira-estrutura.md, seção 3 | tabela de tipos | Presente |
| 4.1 Fluxo To Do → In Progress → In Review → Done | docs/jira/jira-estrutura.md, seções 4 e 5 | busca pelo fluxo | Presente |
| 4.1 Responsáveis, regras de entrada e saída e campos customizados | docs/jira/jira-estrutura.md, seções 4, 6 e 7 | `Contexto`, `Componente`, `Sprint`, `Story Points`, `Risco` | Presente |
| 4.1 Lista inicial de issues com no mínimo 30 itens | docs/jira/jira-issues.md, seção 2 | 40 chaves únicas verificadas | Presente |
| 4.1 Importação em lote por CSV | docs/jira/jira-issues.md, seção 3 | bloco `csv` com 40 linhas | Presente |
| 4.2 Classificação Cynefin e estratégias de manejo | docs/cynefin/cynefin.md, seções 1 a 3 | cinco domínios classificados | Presente |
| 4.2 Decisões que exigem experimento e quadro de acompanhamento | docs/cynefin/cynefin.md, seções 5 e 6 | experimentos marcados como não iniciados | Presente |
| 4.3 Papéis Scrum, backlog priorizado e sprints | docs/agile/backlog.md, seções 2 a 5 | MoSCoW e quatro sprints de duas semanas | Presente |
| 4.3 Histórias com critérios de aceite e Definição de Pronto | docs/agile/backlog.md, seções 5 e 7 | formato Como… quero… para… com Given/When/Then | Presente |
| 4.3 Cerimônias e métricas como valor-alvo | docs/agile/backlog.md, seções 6 e 8 | planejamento, daily, revisão e retrospectiva | Presente |
| 4.4 Entrega incremental, ambientes, promoção e rollback | docs/agile/backlog.md, seção 9; docs/03_tech_forge.md, seção 4.4 | imagem por digest e rollback | Presente |
| Mapa de rastreabilidade do Tech Forge (43 itens) | docs/03_tech_forge.md, seção final | códigos RF-01 a RF-43 | Presente |
| PM Canvas com nove blocos | docs/agile/pm-canvas.md | blocos 1 a 9 | Presente |

## 7. Inventário de arquivos do projeto

~~~text
docs/
  00_projeto.md                      projeto e escopo
  01_arquitetura_software.md         entregável 2
  02_backend_avancado.md             entregável 3
  03_tech_forge.md                   entregável 4
  04_checklist_rubrica.md            entregável 5
  c4/c4-contexto.md, c4-containers.md
  adrs/adr-001..adr-006
  ddd/context-map.md, bounded-contexts.md, agendamento-modelo.md
  quality/quality-scenarios.md, resiliencia.md, observabilidade.md
  slo/slos.md
  ci-cd/pipeline.md, deploy-strategy.md, backup.md
  runbook/runbook.md
  jira/jira-estrutura.md, jira-issues.md
  cynefin/cynefin.md
  agile/backlog.md, pm-canvas.md
openapi/openapi.yaml
.github/workflows/ci-cd.yml
scripts/deploy.sh, promote.sh, rollback.sh, backup.sh, migrate.ts
src/
  server.ts, app.ts, config/env.ts, types/express.d.ts
  shared/{cache,database,errors,events,http,logger,resilience}
  modules/{usuarios,catalogo,agendamento,pagamentos,notificacoes}
  workers/event-relay.ts
tests/unit/
docker-compose.yml, Dockerfile, .env, .env.example
docker/nginx/nginx.conf, docker/postgres/init/001_schema.sql
~~~

## 8. Consistência entre os artefatos

| Regra de consistência | Como é garantida | Resultado da conferência |
|---|---|---|
| Cinco eventos canônicos em documentos, código e logs | revisão textual dos arquivos Markdown e TypeScript do projeto | apenas `agendamento.criado`, `agendamento.cancelado`, `pagamento.confirmado`, `pagamento.falhou` e `pagamento.reembolsado` |
| Cinco Bounded Contexts e infraestrutura como núcleo técnico | Context Map, ADRs, Jira, PM Canvas e código | consistente nos quatro entregáveis |
| Números quantitativos como valor-alvo | marcação explícita e contagem por busca textual | 80 ocorrências de `valor-alvo` nos 30 arquivos Markdown do projeto |
| Nomes de logs de aplicação distintos dos nomes de evento | prefixo `aplicacao.` nos logs internos do contexto de Agendamento | sem colisão com o catálogo de eventos |
| Rotas da API iguais ao contrato OpenAPI | controllers do Express e openapi/openapi.yaml | base `/api/v1`, autenticação, serviços, agendamentos e pagamentos |
| Estratégia de implantação compatível entre pipeline, scripts e runbook | marcadores `deploying-image`, `pending-image`, `current-image` e `previous-image` | idênticos em documentos e scripts |
| Sem afirmação de execução real | revisão textual dos artefatos | nenhuma métrica observada de produção, cliente real ou nome de pessoa; os resultados da seção 9 são execuções reais e reproduzíveis |

## 9. Verificações executadas neste projeto

| Verificação | Comando | Resultado |
|---|---|---|
| Verificação de tipos | `npm run typecheck` | sem erros, código de saída 0 |
| Testes unitários | `npm test` | 11 arquivos, 32 testes aprovados, código de saída 0 |
| Cobertura dos testes | `npm test -- --coverage` | relatório do provedor v8 gerado na pasta `coverage/` (18,71% de linhas no total do código) |
| Compilação | `npm run build` | compilação TypeScript concluída, código de saída 0 |
| Pipeline de CI/CD | GitHub Actions, push em `main` | execução aprovada no repositório público: verificação de tipos e testes, imagem publicada por SHA no GitHub Container Registry e etapas de implantação com aviso de ambiente não configurado |

Limitação declarada: o ambiente de desenvolvimento não possui Docker; por isso a subida do Compose e os testes de integração com PostgreSQL e Redis não foram executados localmente. O procedimento está documentado em docs/02_backend_avancado.md, seção 3.5.3, e o pipeline de CI/CD executa a verificação de imagem e a fumaça no ambiente de testes.

## 10. Lacunas conhecidas

1. a suíte é unitária; a integração com PostgreSQL e Redis depende de ambiente com Docker;
2. o gateway de pagamento é um adaptador simulado, conforme a rubrica, e não trata dados reais de cartão;
3. o Pub/Sub mantém entrega at-most-once; a recuperação de eventos depende de outbox, inbox e reconciliação;
4. a implantação em host único usa uma réplica da API, como registrado no ADR de CI/CD; rolling e blue-green permanecem como evolução futura;
5. o Jira, os ambientes e o quadro do PM Canvas são propostas documentais: não há instância configurada nem execução registrada;
6. a leitura direta de `agendamento.appointments` por Pagamentos e a chave estrangeira entre os schemas são uma decisão consciente do monólito modular com banco único, registrada no ADR-001; a evolução prevista é projeção local ou consulta pela interface pública do módulo de Agendamento;
7. se o processo cair entre a chamada ao gateway e a gravação do resultado, o pagamento fica em `PROCESSANDO` e não é retomado automaticamente; a evolução prevista é tratar `PROCESSANDO` como estado retomável.

## 11. Conclusão

Os quatro entregáveis anteriores cobrem os itens das três disciplinas: o projeto delimita o escopo, a arquitetura registra as decisões estruturais com diagramas, ADRs, SLOs e runbook, o back-end implementa cache, eventos, código modular e orquestração de contêineres, e o Tech Forge propõe a operação de gestão com Jira, Cynefin, Scrum e entrega incremental. Este checklist fecha a rastreabilidade item a item e deixa explícito o que é evidência de arquivo e o que é proposta.

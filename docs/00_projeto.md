# 1. Projeto — API de Agendamento de Serviços com Pagamentos

> **Nome de trabalho:** AgendaPay  
> **Status:** proposta acadêmica elaborada para documentação, implementação e avaliação  
> **Versão do documento:** 0.1  
> **Tipo de sistema:** backend monolítico modular (modulith) exposto como API REST  
> **Observação:** não há, neste documento, resultados de execução, testes de carga ou métricas reais. Todos os indicadores quantitativos apresentados são **valores-alvo** de projeto.

---

## 1.1 Resumo executivo

O AgendaPay é uma API REST que permite que clientes consultem serviços e profissionais, visualizem horários disponíveis, criem e cancelem agendamentos e realizem pagamentos online. O projeto não inclui frontend: a solução entrega o backend, sua infraestrutura de execução, a documentação arquitetural, a especificação da API, o fluxo de entrega contínua e o planejamento de gestão do projeto.

A solução será implementada como um **monólito modular**, organizado por domínios de negócio. Cada módulo encapsula regras, dados e casos de uso próprios. A comunicação entre módulos erfolgt por **eventos de domínio publicados e consumidos por Redis Pub/Sub**, evitando dependências diretas entre implementações internas.

A implantação local utiliza Docker Compose com quatro serviços principais:

- API Node.js/TypeScript/Express;
- PostgreSQL;
- Redis;
- Nginx como proxy reverso.

O código será versionado no GitHub, e o pipeline do GitHub Actions executará verificação, testes, construção da imagem e implantação automatizada conforme estratégia definida na seção de Entrega Contínua.

---

## 1.2 Objetivo do projeto

Desenvolver um backend seguro e observável para agendamento de serviços, com foco em:

1. separação clara de responsabilidades por contexto de domínio;
2. consistência das regras de negócio e das invariantes transacionais;
3. integração assíncrona entre módulos por eventos;
4. uso de cache distribuído para reduzir carga no PostgreSQL;
5. resiliência nas integrações externas simuladas;
6. entrega contínua automatizada e reversível;
7. rastreabilidade entre decisões técnicas, código, testes, Jira e documentação.

### 1.2.1 Objetivos específicos

- autenticar clientes, profissionais e administradores;
- cadastrar e consultar serviços;
- cadastrar e consultar profissionais;
- calcular e disponibilizar horários disponíveis;
- criar, listar, consultar e cancelar agendamentos;
- registrar pagamentos associados a agendamentos;
- notificar os participantes sobre eventos relevantes;
- expor logs estruturados, métricas operacionais e identificadores de correlação;
- disponibilizar a aplicação por meio de Docker Compose com um único comando de inicialização.

---

## 1.3 Problema e proposta de valor

O agendamento online de serviços costuma envolver informações distribuídas entre catálogo, agenda, pagamento e comunicação. Quando essas responsabilidades são implementadas sem fronteiras explícitas, surgem problemas como:

- duplicação de regras;
- dependência direta entre partes do sistema;
- inconsistência entre horário reservado e pagamento confirmado;
- consultas repetidas ao banco de dados;
- baixa rastreabilidade de erros entre módulos;
- Implantação e reversão manuais.

A proposta do AgendaPay é organizar essas capacidades em contextos de domínio independentes, conectando-os por contratos de API e eventos. A arquitetura prioriza rastreabilidade, testabilidade e evolução incremental sem introduzir a complexidade operacional de microsserviços para o escopo académico.

---

## 1.4 Escopo

### 1.4.1 Dentro do escopo

- API REST versionada em `/api/v1`;
- autenticação e autorização por papéis;
- cadastro e consulta de serviços;
- cadastro e consulta de profissionais;
- regras e consulta de disponibilidade;
- criação, listagem, consulta e cancelamento de agendamentos;
- criação e consulta de pagamentos;
- gateway de pagamento externo **simulado**;
- notificações externas **simuladas**;
- cache distribuído com Redis;
- eventos de domínio com Redis Pub/Sub;
- persistência PostgreSQL;
- proxy reverso Nginx;
- ambiente local com Docker Compose;
- pipeline GitHub Actions;
- documentação arquitetural, ADRs, diagramas C4, SLOs, resiliência e runbook;
- planejamento de projeto no Jira e backlog priorizado.

### 1.4.2 Fora do escopo

- frontend web ou mobile;
- processamento real de cartão;
- liquidação financeira, conciliação contábil ou repasses a profissionais;
- envio real de e-mail, SMS ou push;
- marketplace com múltiplos proprietários e execução paralela de serviços;
- planejamento otimizado por algoritmos de pesquisa operacional;
- operação em nuvem gerenciada de alta disponibilidade;
- migração para microsserviços dentro do escopo desta disciplina;
- alegação de desempenho, disponibilidade ou taxa de erro já comprovada em produção.

---

## 1.5 Personas e stakeholders

| Persona/stakeholder | Necessidade principal | Permissões previstas |
|---|---|---|
| Cliente | encontrar profissional, reservar horário e pagar | consultar catálogo, gerenciar próprios agendamentos e pagamentos |
| Profissional | gerenciar disponibilidade e agendamentos | consultar e confirmar agenda própria |
| Administrador | manter catálogo, usuários e parâmetros da agenda | acesso administrativo auditável |
| Equipe de desenvolvimento | evoluir o sistema com segurança | alterar código, executar testes e pipelines |
| Equipe de operações | entender falhas e restaurar o serviço | acesso a métricas, logs e runbook |
| Professor/avaliador | verificar aderência à arquitetura e às práticas | consultar documentação, código, evidências de projeto e Jira |

### 1.5.1 Papéis de autorização

Os papéis são propostos:

- `CLIENT`;
- `PROFESSIONAL`;
- `ADMIN`.

As permissões serão aplicadas no backend; a ocultação de controles no cliente não é considerada uma medida de segurança, pois não há frontend neste projeto.

---

## 1.6 Capacidades principais e fluxo de negócio

### 1.6.1 Capacidades

1. **Identidade e acesso** — cadastro, login, renovação de token e controle de papéis.
2. **Catálogo** — manutenção de serviços, preço, duração e estado.
3. **Profissionais** — dados profissionais, especialidades e agenda disponível.
4. **Agendamento** — consulta de disponibilidade, criação, listagem e cancelamento.
5. **Pagamentos** — criação da tentativa de pagamento, confirmação, falha e reembolso.
6. **Notificações** — confirmação de agenda e pagamento, cancelamento e avisos.
7. **Infraestrutura compartilhada** — persistência, cache, mensageria, autenticação técnica, registros de log e métricas.

### 1.6.2 Fluxo principal de reserva

1. O cliente consulta `GET /api/v1/services` e `GET /api/v1/professionals`.
2. O cliente consulta a disponibilidade de um profissional.
3. O cliente envia uma requisição idempotente para criar um agendamento.
4. O módulo de Agendamento valida disponibilidade, regra de negócio e preço vigente.
5. A reserva e um registro de outbox são gravados no PostgreSQL na mesma transação.
6. O relay publica `agendamento.criado` no Redis Pub/Sub.
7. Pagamentos consome o evento e registra a tentativa no gateway simulado.
8. Notificações consome o evento e prepara a comunicação simulada.
9. O gateway simulado devolve o resultado.
10. Pagamentos publica `pagamento.confirmado` ou `pagamento.falhou`.
11. Agendamento e Notificações consomem o resultado e atualizam seus estados.
12. O cancelamento segue fluxo simétrico, com `agendamento.cancelado` e possível reembolso.

> **Regra de gatilho único do pagamento:** o início da tentativa de pagamento é disparado pelo consumo de `agendamento.criado` pelo módulo de Pagamentos. A rota `POST /api/v1/payments` é idempotente e serve para retomar uma tentativa pendente ou falhada; ela não cria uma segunda cobrança para o mesmo agendamento, pois existe uma restrição de unicidade de pagamento ativo por agendamento e o resultado da tentativa automática é reutilizado.

> **Precisão técnica:** Redis Pub/Sub oferece entrega *at-most-once* e não possui retenção de mensagens. Portanto, PostgreSQL permanece como fonte de verdade; consumidores serão idempotentes; cada consumidor registrará o eventId processado em uma caixa de entrada (inbox) no próprio esquema; e um processo de reconciliação comparará a outbox com as inboxes e republicará, a cada 5 minutos, os eventos sem confirmação, com limite de 3 republicações por evento. A publicação no Redis, por si só, não representa confirmação de consumo.

---

## 1.7 Visão arquitetural de alto nível

```mermaid
flowchart LR
    C[Cliente ou profissional] -->|HTTPS / JSON| N[Nginx]
    N --> A[API REST - Monólito Modular]

    subgraph API [Aplicação Node.js + TypeScript]
        U[Módulo Usuários]
        CAT[Módulo Catálogo]
        AG[Módulo Agendamento]
        PG[Módulo Pagamentos]
        NT[Módulo Notificações]
    end

    A --> U
    A --> CAT
    A --> AG
    A --> PG
    A --> NT

    AG -. eventos .-> R[(Redis Pub/Sub)]
    R -. entrega .-> PG
    R -. entrega .-> NT
    PG -. eventos .-> R
    R -. entrega .-> AG
    R -. entrega .-> NT

    U --> DB[(PostgreSQL)]
    CAT --> DB
    AG --> DB
    PG --> DB
    NT --> DB

    A <-->|cache| RC[(Redis Cache)]
    PG --> GW[Gateway de Pagamento Simulado]
    NT --> NS[Adaptador de Notificação Simulado]
```

Este desenho é apenas uma visão introdutória. Os **C4 de Contexto e Containers**, o Context Map e os ADRs serão desenvolvidos no documento **2 — Arquitetura de Software**.

---

## 1.8 Bounded contexts — resumo canônico

| Contexto | Responsabilidade | Dados primários | Não importa dados internos de |
|---|---|---|---|
| Usuários e Profissionais | identidade, autenticação, papéis e perfil profissional | usuários, credenciais, profissionais | demais contextos |
| Catálogo de Serviços | serviços, preço, duração, estado e regras comerciais | serviços, categorias, preços | demais contextos |
| Agendamento | disponibilidade, reservas, conflitos, cancelamento | horários, agendas, agendamentos | demais contextos |
| Pagamentos | tentativas, estados, gateway simulado, reembolso | pagamentos, eventos de cobrança | demais contextos |
| Notificações | preferências, templates, envio simulado e histórico | notificações, preferências, entregas | demais contextos |
| Infraestrutura técnica (não é Bounded Context de domínio) | conexão, cache, mensageria, autenticação técnica, logs e métricas | configuração e dados técnicos | regras de domínio |

São **cinco Bounded Contexts de domínio**: Usuários e Profissionais, Catálogo de Serviços, Agendamento, Pagamentos e Notificações. A infraestrutura é um núcleo técnico compartilhado, não um contexto de domínio, e por isso não participa do Context Map como contexto de negócio.

### 1.8.1 Regra de isolamento

- Cada módulo possui pastas de `domain`, `application`, `infrastructure` e `presentation`.
- Controllers chamam casos de uso do próprio módulo.
- Um módulo não importa repositórios ou regras internas de outro módulo.
- Integrações entre contextos são feitas por interfaces públicas do módulo ou eventos.
- Entidades de outros contextos são referenciadas apenas por identificadores e projeções públicas.
- O banco utiliza schemas separados por contexto, embora compartilhe uma instância PostgreSQL.

---

## 1.9 Catálogo canônico de eventos

Os nomes abaixo são a fonte de verdade para Context Map, OpenAPI, logs, testes e runbook.

| Evento | Produtor | Consumidores | Conteúdo mínimo permitido | Uso |
|---|---|---|---|---|
| `agendamento.criado` | Agendamento | Pagamentos, Notificações | `eventId`, `occurredAt`, `appointmentId`, `clientId`, `professionalId`, `serviceId`, `amountInCents`, `currency`, `startsAt`, `correlationId` | iniciar tentativa de pagamento e preparar confirmação |
| `agendamento.cancelado` | Agendamento | Pagamentos, Notificações | `eventId`, `occurredAt`, `appointmentId`, `clientId`, `reason`, `refundEligible`, `correlationId` | suspender/cancelar pagamento e avisar participantes |
| `pagamento.confirmado` | Pagamentos | Agendamento, Notificações | `eventId`, `occurredAt`, `paymentId`, `appointmentId`, `providerReference`, `amountInCents`, `correlationId` | confirmar condição de pagamento e notificar |
| `pagamento.falhou` | Pagamentos | Agendamento, Notificações | `eventId`, `occurredAt`, `paymentId`, `appointmentId`, `failureCode`, `retryable`, `correlationId` | sinalizar pendência e orientar o cliente |
| `pagamento.reembolsado` | Pagamentos | Agendamento, Notificações | `eventId`, `occurredAt`, `paymentId`, `appointmentId`, `refundReference`, `correlationId` | finalizar ajuste financeiro e avisar |

### 1.9.1 Regras do contrato de eventos

- o nome representa o fato de domínio, não a tabela que o originou;
- eventos usam versão inicial `v1`, preservada no payload como `schemaVersion: 1`;
- `eventId` e `correlationId` são UUIDs;
- dados sensíveis, credenciais e documentos pessoais não são publicados;
- o consumidor registra o `eventId` processado para idempotência;
- falha ao processar evento não desfaz a transação de origem;
- eventos de domínio não substituem a consistência transacional dentro do módulo produtor.

---

## 1.10 Convenções de API

### 1.10.1 Endereçamento e transporte

- caminho base: `/api/v1`;
- transporte externo: HTTPS;
- Nginx recebe HTTP internamente e encaminha à API;
- formato: JSON UTF-8;
- autenticação: Bearer JWT com access token e refresh token rotativo;
- datas: ISO 8601 em UTC;
- valores monetários: inteiro em centavos, acompanhado de `currency: "BRL"`;
- identificadores: UUID v4.

### 1.10.2 Requisições idempotentes

Requisições que criam ou alteram estados com consequências financeiras ou de agenda devem aceitar:

```http
Idempotency-Key: <uuid>
```

A chave deve estar associada ao usuário, à operação e ao período de retenção. A repetição com a mesma chave e o mesmo conteúdo retorna o resultado original; a mesma chave com conteúdo diferente retorna conflito.

### 1.10.3 Envelope de erro

Formato canônico:

```json
{
  "error": {
    "code": "APPOINTMENT_SLOT_UNAVAILABLE",
    "message": "O horário informado não está mais disponível.",
    "details": {},
    "correlationId": "uuid"
  }
}
```

Erros de domínio usam códigos estáveis e HTTP 4xx apropriado; falhas de infraestrutura usam HTTP 5xx, sem rastreamento interno da pilha, sem credenciais e sem erro bruto do banco na resposta.

### 1.10.4 Rastreamento

Cada requisição recebe um `X-Request-Id`; se ele não for fornecido, a API gera um identificador. O mesmo identificador é propagado em `correlationId` para eventos e chamadas externas. A resposta o inclui para facilitar o suporte.

---

## 1.11 Stack tecnológica e responsabilidades

| Tecnologia | Uso | Responsabilidade no projeto |
|---|---|---|
| Node.js LTS | runtime da API | executar a aplicação de forma consistente entre ambientes |
| TypeScript | linguagem | tipagem estática, refatoração segura e redução de erros |
| Express | framework HTTP | middlewares, roteamento, controllers e composição da API |
| PostgreSQL | banco relacional | fonte de verdade, integridade transacional e constraints |
| Redis | cache e Pub/Sub | cache-aside, invalidação e transporte de eventos de domínio |
| Nginx | proxy reverso | terminação TLS, roteamento, limites de requisição e healthcheck externo |
| Docker Compose | orquestração local | subir API, banco, cache e proxy com um comando |
| Docker | empacotamento | ambiente reproduzível da aplicação e dependências de infraestrutura |
| GitHub Actions | CI/CD | validação, testes, imagem, publicação e implantação automatizada |
| OpenTelemetry | telemetria | propagação de traces e padronização dos logs com dados de correlação |
| Prometheus + Grafana | proposta de observabilidade | coleta e visualização de métricas; não é obrigatório para execução local mínima |

As versões exatas serão fixadas em arquivos de lock e tags de imagem, evitando dependência de `latest`.

---

## 1.12 Estratégia de dados e consistência

### 1.12.1 PostgreSQL

- uma instância para o monólito modular;
- schemas separados: `usuarios`, `catalogo`, `agendamento`, `pagamentos` e `notificacoes`;
- chaves primárias UUID;
- timestamps em UTC;
- chaves estrangeiras apenas quando a relação representa integridade do próprio contexto;
- referências a outros contextos são mantidas logicamente por UUID; a exceção consciente é a chave estrangeira de `pagamentos.pagamentos` para `agendamento.appointments`, registrada no ADR-001;
- índices compostos para consultas de agenda e listagem;
- transações delimitadas no serviço de aplicação que coordena o caso de uso.

### 1.12.2 Redis

- cache de listagens e disponibilidades, no padrão cache-aside;
- TTLs diferentes conforme a volatilidade do dado;
- invalidação explícita em alterações de serviço, agenda e agendamento;
- Pub/Sub separado por namespace/channel, usando os eventos canônicos;
- Redis não é a fonte de verdade;
- ausência do Redis não pode permitir pagamento duplicado ou agendamento inconsistente.

### 1.12.3 Consistência entre módulos

- consistência forte dentro do agregado que realiza a transação;
- consistência eventual entre contextos;
- idempotência nos consumidores;
- inbox de consumo por consumidor, com o eventId e o instante de processamento;
- reconciliação periódica que republica eventos sem confirmação, com limite de tentativas;
- estado intermediário explícito, como `AGUARDANDO_PAGAMENTO`, quando necessário;
- regras de tentativa com espera exponencial e limite máximo;
- eventos duplicados não podem duplicar cobrança, reserva ou notificação.

---

## 1.13 Atributos de qualidade — metas propostas

Todos os números abaixo são **valores-alvo**, não medições realizadas.

| Atributo | Valor-alvo | Observação |
|---|---:|---|
| Disponibilidade mensal da API | 99,9% | objetivo, sem histórico de produção |
| Latência p95 para leituras | ≤ 300 ms | medição proposta com carga sintética |
| Latência p95 para escritas | ≤ 500 ms | excluindo gateway externo simulado |
| Latência p95 para operação de pagamento | ≤ 2 s | depende do comportamento do gateway simulado |
| Taxa de erro HTTP 5xx | < 1% | objetivo operacional |
| Sucesso de requisições ao gateway simulado | ≥ 99,5% | não inclui rejeição legítima do cartão |
| Eventos sem confirmação do consumidor após a reconciliação | < 1% | valor-alvo apoiado por outbox, inbox do consumidor e reconciliação |
| RPO | ≤ 15 min | proposta para backup e recuperação |
| RTO | ≤ 60 min | proposta para restauração do serviço |
| Tempo máximo de retenção da chave de idempotência | 24 h | valor inicial de projeto |

O procedimento de backup e restauração do PostgreSQL, com as metas de RPO e RTO, está descrito em docs/ci-cd/backup.md.

A definição completa de SLIs, SLOs, janelas de medição e tratamento de erros será desenvolvida no documento **2 — Arquitetura de Software**.

---

## 1.14 Segurança, privacidade e ética

- senhas armazenadas com hash resistente, preferencialmente Argon2id;
- tokens JWT com expiração curta e refresh token rotativo;
- autorização verificada no backend por papel e recurso;
- HTTPS em ambientes externos;
- segredos somente por variáveis de ambiente ou gerenciador de segredos;
- `.env` não versionado; somente `.env.example` será versionado;
- dados pessoais mínimos nos logs;
- mascaramento de token, senha, cartão e identificadores sensíveis;
- endpoint de healthcheck não expõe detalhes de infraestrutura;
- retenção e eliminação de dados conforme LGPD;
- coletas dependem de consentimento e finalidade legível;
- gateway de pagamento é simulado, portanto nenhum dado real de cartão deve ser aceito ou armazenado.

---

## 1.15 Implantação e entrega contínua

### 1.15.1 Local

```bash
docker compose up --build
```

Esse comando deve disponibilizar API, PostgreSQL, Redis e Nginx. Os healthchecks controlarão a ordem de inicialização das dependências.

### 1.15.2 Entrega contínua — proposta

O pipeline seguirá estas etapas:

1. obtainção do código;
2. instalação determinística das dependências;
3. verificação de tipos e testes;
4. execução dos testes unitários e de integração;
5. construção da imagem de contêiner imutável;
6. verificação de segurança e auditoria das dependências quando aplicáveis;
7. publicação da imagem com etiqueta igual ao SHA do commit;
8. implantação no ambiente de testes;
9. testes de fumaça;
10. implantação em produção com estratégia contínua;
11. rollback automático ou manual conforme o critério de aprovação.

O pipeline detalhado, a estratégia de implantação e o runbook de incidentes serão criados no documento **2 — Arquitetura de Software**.

---

## 1.16 Organização proposta do repositório

```text
.
├── docs/
│   ├── 00_projeto.md
│   ├── 01_arquitetura_software.md
│   ├── 02_backend_avancado.md
│   ├── 03_tech_forge.md
│   ├── 04_checklist_rubrica.md
│   ├── c4/
│   ├── adrs/
│   ├── ddd/
│   ├── quality/
│   ├── slo/
│   ├── ci-cd/
│   └── runbook/
├── openapi/
│   └── openapi.yaml
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── platform/
│   │   ├── config/
│   │   ├── database/
│   │   ├── cache/
│   │   ├── messaging/
│   │   ├── http/
│   │   ├── errors/
│   │   └── observability/
│   └── modules/
│       ├── agendamento/
│       │   ├── domain/
│       │   ├── application/
│       │   ├── infrastructure/
│       │   └── presentation/
│       ├── pagamentos/
│       ├── catalogo/
│       ├── usuarios/
│       └── notificacoes/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── contract/
├── scripts/
├── docker/
│   ├── nginx/
│   └── postgres/
├── .github/
│   └── workflows/
├── docker-compose.yml
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

A criação dos diretórios e arquivos de implementação será realizada junto dos respectivos entregáveis, para evitar artefatos vazios ou enganosos.

---

## 1.17 Premissas e decisões provisórias

| Item | Premissa proposta |
|---|---|
| Gateway de pagamento | adaptador simulado, com timeout, retry e circuit breaker |
| Notificações | adaptador de registros de log ou adaptador em memória, sem envio real |
| Fuso horário | `America/Sao_Paulo` para exibição; UTC para armazenamento |
| Moeda | real brasileiro, armazenado em centavos inteiros |
| Duração dos horários | proposta de 30 minutos, configurável por serviço |
| Cancelamento | configurável por serviço; as regras de reembolso são exemplos a validar |
| Identidade | e-mail e senha no escopo acadêmico |
| Implantação local | Docker Compose com um contêiner da API |
| Produção | implantação contínua com substituição da réplica do Compose, verificação de saúde e rollback para o digest anterior registrado |
| Ramificação | trunk-based com ramos curtos e solicitações de integração |
| Definição de pronto | código, testes, documentação, logs e métricas, critérios de aceite e atualização no Jira |
| Gestor do projeto | definido no plano do Jira; nenhuma alocação real é afirmada aqui |

---

## 1.18 Critérios de aceitação do conjunto do projeto

O projeto será considerado concluído quando:

- a API expõe os principais endpoints documentados no OpenAPI;
- existe um módulo para cada contexto delimitado;
- a criação e o cancelamento de agendamentos respeitam as invariantes do agregado;
- as ocorrências de cache hit, cache miss e invalidação são observáveis em logs estruturados;
- a publicação e o consumo de eventos são observáveis por `eventId` e `correlationId`;
- o gateway de pagamento simulado exercita timeout, retry e circuit breaker;
- `docker compose up --build` inicia o ambiente local completo;
- healthchecks demonstram a prontidão das dependências;
- a integração contínua valida build, testes e criação da imagem;
- os procedimentos de implantação e rollback estão documentados e podem ser executados;
- o Jira contém os épicos, histórias, tasks e bugs propostos;
- o checklist final da rubrica mapeia cada critério para um artefato existente.

---

## 1.19 Sequência planejada dos entregáveis

| Ordem | Entregável | Artefato principal |
|---:|---|---|
| 1 | Projeto | `docs/00_projeto.md` |
| 2 | Arquitetura de Software | `docs/01_arquitetura_software.md` e arquivos vinculados de C4, ADR, DDD, qualidade e CI/CD |
| 3 | Back-end Avançado | `docs/02_backend_avancado.md` e arquivos de implementação e infraestrutura |
| 4 | Tech Forge | `docs/03_tech_forge.md` e arquivos de planejamento do Jira e do backlog |
| 5 | Checklist final | `docs/04_checklist_rubrica.md` |

---

## 1.20 Conclusão do documento 1

O AgendaPay está definido como um monólito modular orientado a domínios, com API REST, PostgreSQL como fonte de verdade, Redis para cache e eventos, Nginx para entrada externa, Docker Compose para execução local e GitHub Actions para entrega contínua. O escopo, os eventos, as convenções de API e as metas propostas formam a base canônica para os documentos seguintes.

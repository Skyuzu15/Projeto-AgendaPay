# AgendaPay — projeto completo em um único arquivo

> **Conteúdo:** entregáveis 1 a 5 da disciplina de Tecnólogo em ADS, na ordem da rubrica, seguidos do contrato OpenAPI, da infraestrutura de contêineres e do código-fonte do back-end.

> **Natureza dos números:** todos os percentuais, latências, prazos e metas são valor-alvo ou proposta. Não há métrica observada, execução de ambiente, cliente real ou pessoa real registrada.

## Como usar este arquivo

1. **Partes I a V**: os cinco entregáveis, com o texto integral de cada documento e de seus anexos.

2. **Anexo A**: contrato da API, infraestrutura de contêineres, scripts de apoio, configuração do pipeline e código-fonte do back-end.

3. **Projeto empacotado**: o pacote agendapay-projeto.zip traz a mesma estrutura de pastas, pronta para abrir em uma IDE.


---

# Parte I — Entregável 1: Projeto


---

## Arquivo: docs > 00_projeto.md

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


---

# Parte II — Entregável 2: Arquitetura de Software


---

## Arquivo: docs > 01_arquitetura_software.md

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


---

## Arquivo: docs > c4 > c4-contexto.md

# C4 Nível 1 — Contexto do Sistema

> **Status:** proposta  
> **Sistema:** AgendaPay  
> **Escopo:** visão externa; detalhes internos aparecem no C4 Nível 2.

## Objetivo do diagrama

O diagrama mostra o sistema sob a perspectiva de usuários e sistemas externos. O backend do AgendaPay é tratado como uma única fronteira: módulos internos, banco, cache e proxy não são detalhados neste nível.

~~~mermaid
C4Context
    title C4 Nível 1 — Contexto do AgendaPay

    Person(cliente, "Cliente", "Consulta serviços, agenda um profissional e paga pelo atendimento.")
    Person(profissional, "Profissional", "Mantém sua disponibilidade e acompanha seus agendamentos.")
    Person(admin, "Administrador", "Mantém catálogo, usuários e parâmetros da agenda.")

    System(agendapay, "AgendaPay", "API REST para agendamento de serviços, consulta de disponibilidade e pagamento online.")

    System_Ext(gateway, "Gateway de Pagamento Simulado", "Processa tentativas de pagamento e devolve confirmação, recusa ou falha técnica.")
    System_Ext(notificacoes, "Provedor de Notificações Simulado", "Registra as notificações que seriam enviadas aos participantes.")
    System_Ext(github, "GitHub e GitHub Actions", "Versionamento, integração contínua, construção de imagem e implantação.")

    Rel(cliente, agendapay, "Usa", "HTTPS/JSON")
    Rel(profissional, agendapay, "Usa", "HTTPS/JSON")
    Rel(admin, agendapay, "Administra", "HTTPS/JSON")
    Rel(agendapay, gateway, "Solicita pagamento e reembolso", "HTTPS/JSON")
    Rel(agendapay, notificacoes, "Envia eventos de notificação", "HTTPS/JSON")
    Rel(github, agendapay, "Entrega versões", "Imagem de contêiner")
~~~

## Responsabilidades externas

| Elemento | Responsabilidade | Limite |
|---|---|---|
| Cliente | autenticar-se, consultar, reservar e pagar | não altera estado por acesso direto ao banco |
| Profissional | gerenciar disponibilidade e agendamentos | não consulta dados de outros clientes |
| Administrador | manter dados mestres e regras | todas as ações são auditáveis |
| Gateway simulado | decidir resultado da transação | não é fonte de verdade do pagamento |
| Provedor de notificações simulado | registrar uma notificação | não altera o estado do agendamento |
| GitHub Actions | validar e entregar artefatos | não contém regra de negócio |

## Relação com o restante da documentação

- C4 Nível 2: docs/c4/c4-containers.md
- Decisões: docs/adrs/
- Domínios: docs/ddd/context-map.md


---

## Arquivo: docs > c4 > c4-containers.md

# C4 Nível 2 — Contêineres do Sistema

> **Status:** proposta  
> **Responsabilidade:** mostrar unidades executáveis, Stores de dados e interações externas.

## Visão de contêineres

~~~mermaid
C4Container
    title C4 Nível 2 — Contêineres do AgendaPay

    Person(cliente, "Cliente", "")
    Person(profissional, "Profissional", "")
    Person(admin, "Administrador", "")

    System_Ext(gateway, "Gateway de Pagamento Simulado", "Sistema externo HTTPS")
    System_Ext(provedor_notificacoes, "Provedor de Notificações Simulado", "Sistema externo ou registro local")
    System_Ext(github, "GitHub Actions", "CI/CD")

    System_Boundary(agendapay, "AgendaPay") {
        Container(nginx, "Nginx", "Proxy reverso", "TLS, limites de requisição, roteamento e healthcheck externo.")
        Container(api, "Aplicação REST", "Node.js, TypeScript, Express", "Módulos de domínio, casos de uso, controllers, eventos, cache e resiliência.")
        ContainerDb(postgres, "PostgreSQL", "Banco relacional", "Fonte de verdade, transações, constraints e esquemas por contexto.")
        ContainerDb(redis, "Redis", "Cache e Pub/Sub", "Cache-aside, invalidação e transporte de eventos; não é fonte de verdade.")
    }

    Rel(cliente, nginx, "Usa", "HTTPS/JSON")
    Rel(profissional, nginx, "Usa", "HTTPS/JSON")
    Rel(admin, nginx, "Usa", "HTTPS/JSON")
    Rel(nginx, api, "Encaminha", "HTTP interno")
    Rel(api, postgres, "Lê e grava", "SQL parametrizado")
    Rel(api, redis, "Cachea e publica/consome eventos", "Redis")
    Rel(api, gateway, "Processa pagamento", "HTTPS/JSON")
    Rel(api, provedor_notificacoes, "Registra notificação", "Adaptador simulado")
    Rel(github, nginx, "Atualiza versão implantada", "Artefato de CI/CD")
~~~

## Catálogo de contêineres

| Contêiner | Responsabilidade | Tecnologia | Estado |
|---|---|---|---|
| Nginx | entrada externa, TLS, proxy e limites | Nginx | stateless |
| Aplicação REST | regras de negócio e API | Node.js, TypeScript, Express | stateless |
| PostgreSQL | consistência transacional | PostgreSQL | stateful |
| Redis | cache e eventos | Redis | stateful e reconstruível |

## Responsabilidades internas da aplicação

| Módulo | Responsabilidade | Interface pública |
|---|---|---|
| Usuários | identidade, autenticação e papéis | casos de uso de autenticação e perfil público |
| Catálogo | serviços, preços e duração | consulta pública de serviço |
| Agendamento | disponibilidade, reserva e cancelamento | casos de uso e eventos de agendamento |
| Pagamentos | tentativa, confirmação e reembolso | gateway e casos de uso de pagamento |
| Notificações | registro e entrega simulada | consumidor de eventos |

## Boundary de confiança

- Nginx é a única entrada pública do ambiente de aplicação.
- PostgreSQL e Redis não publicam portas para o host na implantação de referência.
- A API usa credenciais de menor privilégio para cada Store.
- O gateway de pagamento recebe apenas dados mínimos da tentativa.
- A conexão entre módulos dentro do processo é feita por interfaces do módulo; os eventos usam Redis Pub/Sub.

## Decisões relacionadas

- ADR-001 — monólito modular;
- ADR-002 — PostgreSQL;
- ADR-003 — Redis;
- ADR-004 — Nginx e Docker Compose;
- ADR-005 — CI/CD e implantação contínua.


---

## Arquivo: docs > adrs > adr-001-monolito-modular.md

# ADR-001 — Monólito Modular versus Monólito Simples e Microsserviços

- **Status:** aceito como proposta;
- **Data:** 2026-11-16;
- **Decisores:** equipe do projeto;
- **Escopo:** estilo arquitetural principal.

## Contexto

O AgendaPay possui cinco contextos de domínio, exige integração assíncrona entre eles e será avaliado como projeto acadêmico. A equipe precisa demonstrar separação conceitual, testabilidade, entrega contínua e operação simples por Docker Compose.

## Decisão

Adotar um **monólito modular (modulith)**: uma única aplicação e processo de implantação, dividida internamente em módulos por Bounded Context.

Cada módulo possui:

- domínio;
- camada de aplicação;
- adaptadores de infraestrutura;
- controllers e DTOs;
- tabelas próprias em schemas PostgreSQL;
- interface pública;
- testes próprios.

Comunicação interna:

- interface pública para consulta síncrona de dados de referência;
- eventos de domínio por Redis Pub/Sub para fatos de negócio;
- proibição de importação de repositórios internos de outro módulo.

## Acesso direto ao banco entre contextos — decisão consciente

### Contexto

No monólito modular adotado, o módulo de Pagamentos precisa do valor e do cliente do agendamento para criar a tentativa de pagamento. A implementação atual faz essa leitura de forma síncrona na tabela `agendamento.appointments`, e o schema `pagamentos` declara chave estrangeira para `agendamento.appointments`. Isso viola a leitura estrita de *modularity enforced by the compiler*, em que cada módulo só conversa com outros por interface pública e eventos.

### Decisão

Manter o acesso direto ao banco entre contextos como **decisão consciente** do monólito modular com banco único, e não como esquecimento de desenho. O estado é explícito:

- cada contexto mantém a propriedade exclusiva das suas tabelas e schemas (`usuarios`, `catalogo`, `agendamento`, `pagamentos`, `notificacoes`);
- o módulo de Pagamentos não importa repositório, serviço ou pasta interna do módulo de Agendamento: a leitura é feita por consulta SQL própria, contra a tabela do outro contexto;
- a chave estrangeira garante integridade referencial no banco, impedindo pagamento sem agendamento;
- a regra continua valendo: nenhum módulo altera dados de outro contexto; o acesso é somente de leitura, restrito a dados de referência já válidos.

### Alternativas consideradas

- **Projeção local de agendamento**: o Agendamento publica uma projeção (`agendamento_id`, `valor_centavos`, `cliente_id`) consumida por Pagamentos. **Prós:** elimina o acesso direto e a chave estrangeira, e prepares a extração do módulo. **Contras:** exige consistência eventual no dado que origina a cobrança e um mecanismo de reprocessamento.
- **Consulta pela interface pública do módulo de Agendamento**: chamada em processo à interface do módulo, que devolve o valor vigente. **Prós:** mantém o encapsulamento sem depender de evento. **Contras:** acopla Pagamentos à disponibilidade do módulo de Agendamento no mesmo processo e reintroduz sincronismo entre contextos.
- **Microsserviços com contratos assíncronos**: **prós:** isolamento máximo. **Contras:** custo operacional incompatível com o escopo acadêmico e com a decisão de ADR-001.

### Consequências

- **Positivas:** simplicidade de implementação, integridade referencial garantida pelo banco, menos uma ida ao event bus no caminho crítico da cobrança e ausência de estado duplicado.
- **Negativas:** acoplamento de schema entre dois contextos, dependência da leitura direta para o valor do agendamento e aumento do esforço de extração futura para serviços separados.

### Evolução futura

A evolução prevista, caso o projeto seja levado adiante, é substituir a leitura direta por **uma projeção local mantida por evento** ou **por uma consulta à interface pública do módulo de Agendamento**, removendo em seguida a chave estrangeira entre os schemas. O registro fica aqui para que o desvio seja conhecido, medido e datado, e não descoberto por um incidente.

## Alternativas consideradas

### Monólito em camadas horizontais

- **Prós:** menor estrutura inicial;
- **contras:** regras espalhadas, dependências amplas e contextos difíceis de testar;
- **motivo da rejeição:** não evidencia os Bounded Contexts exigidos na rubrica.

### Microsserviços

- **Prós:** implantação e escala independentes;
- **contras:** comunicação distribuída, observabilidade e operação mais complexas;
- **motivo da rejeição:** escopo acadêmico não justifica o custo operacional.

### Monólito modular

- **Prós:** isolamento de domínio, transação local simples, implantação única e evolução modular;
- **contras:** disciplina de limites de contexto e possibilidade de acoplamento indevido;
- **motivo da escolha:** melhor relação entre demonstração arquitetural e viabilidade.

## Consequências

### Positivas

- uma única imagem e pipeline;
- transações locais simples;
- testes de integração mais rápidos;
- possibilidade real de extrair módulo posteriormente;
- estrutura alinhada ao Context Map.

### Negativas

- desenvolvedores podem ignorar limites de contexto se não houver lint arquitetural;
- falhas no processo afetam todos os módulos;
- escala é inicialmente do processo completo.

## Medidas de conformidade

- regra de importação proibida entre pastas internas de módulos;
- testes de arquitetura com dependency-cruiser ou ferramenta equivalente;
- esquemas separados;
- contratos de evento versionados;
- code review obrigatório em mudanças de interface pública.

## Consequência para operação

Uma nova versão substitui a imagem inteira. A estratégia de implantação contínua e rollback é descrita no ADR-005.


---

## Arquivo: docs > adrs > adr-002-postgresql.md

# ADR-002 — PostgreSQL como Banco de Dados

- **Status:** aceito como proposta;
- **Data:** 2026-11-16;
- **Decisores:** equipe do projeto.

## Contexto

O sistema precisa preservar a consistência de reservas, evitar conflitos de horário, relacionar pagamentos a agendamentos e oferecer filtros por profissional, período, estado e serviço.

## Decisão

Usar PostgreSQL como sistema gerenciador de banco de dados relacional e fonte de verdade.

### Organização

- uma instância para o monólito modular;
- esquemas separados por contexto;
- UUID como identificador;
- timestamptz em UTC;
- dinheiro em inteiro de centavos;
- restrições de integridade no banco;
- transações nos repositórios e casos de uso.

### Decisões específicas

1. Agendamentos usam intervalo de tempo e restrição de exclusão para impedir sobreposição do mesmo profissional.
2. O preço é capturado no agendamento como fotografia imutável (snapshot).
3. Referências entre contextos usam UUID; a exceção consciente é a chave estrangeira de `pagamentos.pagamentos` para `agendamento.appointments`, que preserva a integridade referencial da cobrança, com decisão e trade-off registrados no ADR-001.
4. Consultas frequentes usam índices compostos definidos pelo plano de consulta.
5. JSONB será usado apenas quando o formato evolui sem justificar uma tabela relacional.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| MySQL | viável, mas PostgreSQL oferece recursos mais adequados para intervalos, JSONB e extensibilidade |
| MongoDB | Rejeitada: consistência e filtros relacionais são centrais |
| Banco por módulo | rejeitada no escopo inicial por custo operacional |
| Redis como banco principal | rejeitada: não garante integridade transacional |

## Consequências

### Positivas

- integridade transacional ACID;
- proteção de concorrência no banco;
- consultas relacionais e agregações;
- menor número de stores de dados;
- maturidade de ferramentas de migração e observabilidade.

### Negativas

- esquema precisa de migrações controladas;
- é possível criar índices com custo de escrita;
- escala horizontal exige particionamento ou réplicas no futuro.

## Evolução

Migrações seguem estratégia expandir-contract: primeiro adiciona estrutura compatível, depois implanta código e, por último, remove estrutura antiga. O rollback de aplicação não depende de rollback destrutivo de banco.


---

## Arquivo: docs > adrs > adr-003-redis-cache-pubsub.md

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


---

## Arquivo: docs > adrs > adr-004-nginx-docker-compose.md

# ADR-004 — Nginx e Docker Compose

- **Status:** aceito como proposta;
- **Data:** 2026-11-16;
- **Decisores:** equipe do projeto.

## Contexto

O projeto precisa iniciar API, PostgreSQL, Redis e Nginx com um único comando, proporcionando um ambiente reproduzível e manter a API fora da exposição direta.

## Decisão

Usar Docker Compose como orquestrador local e Nginx como proxy reverso.

### Serviços

| Serviço | Função |
|---|---|
| api | aplicação Node.js/TypeScript/Express |
| postgres | banco relacional |
| redis | cache e Pub/Sub |
| nginx | proxy reverso e entrada externa |

### Regras

- verificação de saúde em cada serviço;
- dependências iniciadas pela condição service_healthy;
- volumes nomeados para PostgreSQL e, se necessário, dados de Redis;
- rede privada Compose;
- somente Nginx publica porta no host;
- variáveis em .env e valores sensíveis por variáveis de ambiente;
- imagens com etiqueta imutável, sem a etiqueta latest;
- inicialização SQL opcional para criação dos esquemas.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| execução direta em Node | simples, mas não reproduz dependências |
| Nginx no host | exige configuração externa e perde isolamento |
| Kubernetes local | mais fiel à produção, porém complexo demais |
| proxy na própria API | mistura entrada, aplicação e hospedagem |

## Consequências

### Positivas

- ambiente reproduzível;
- inicialização com docker compose up --build;
- proxy consistente entre local e referência de implantação;
- verificações de saúde formalizados.

### Negativas

- Compose não oferece rolling nativo com múltiplas réplicas;
- volumes exigem backup explícito;
- ambiente local e produção podem divergir.

A implantação contínua será descrita como referência de produção e será executada no alvo real quando as credenciais e a infraestrutura forem fornecidas.


---

## Arquivo: docs > adrs > adr-005-ci-cd-implantacao-continua.md

# ADR-005 — CI/CD e Implantação Contínua

- **Status:** aceito como proposta;
- **Data:** 2026-11-16;
- **Decisores:** equipe do projeto.

## Contexto

O backend precisa validar alterações, construir imagem imutável, publicar artefato, implantar em ambiente de testes, promover para produção e permitir rollback.

O alvo de referência do projeto é um host único com Docker Compose e Nginx. Esse alvo não oferece desvio progressivo de tráfego entre múltiplas réplicas.

## Decisão

Usar GitHub Actions com pipeline em estágios e implantação contínua sobre Docker Compose.

### Estágios

1. verificação;
2. testes;
3. construção da imagem;
4. publicação com etiqueta SHA e digest;
5. implantação em testes;
6. testes de fumaça;
7. aprovação para produção;
8. implantação contínua;
9. verificação;
10. rollback automático quando a verificação de saúde ou o teste de fumaça falha.

### Estratégia de implantação

- uma réplica da API;
- a imagem é baixada por digest, nunca por etiqueta mutável;
- o serviço da API é recriado por docker compose up -d --no-deps api;
- a verificação de saúde /health/ready precisa ficar positiva por até 150 s;
- a implantação em andamento é registrada em deploying-image antes de qualquer passo que possa falhar, inclusive o download da imagem;
- a versão implantada e saudável é registrada como pendente em pending-image;
- a promoção para current-image só ocorre após o teste de fumaça externo, por scripts/promote.sh;
- a versão anterior à promovida é preservada em previous-image;
- Nginx mantém a entrada pública e remove a réplica em caso de falha.

**Limite declarado:** a recriação da réplica pode produzir indisponibilidade breve enquanto o contêiner novo inicia. Estratégias de tráfego progressivo (rolling) ou blue/green dependem de um orquestrador com múltiplas réplicas e ficam registradas como evolução futura, não como capacidade entregue por este projeto.

### Rollback

- automático quando a verificação de saúde ou o teste de fumaça falha, e também quando o pipeline é cancelado depois da recriação do contêiner;
- executa scripts/rollback.sh, que escolhe o destino pela etapa registrada no host: current-image quando há deploying-image ou pending-image, e previous-image quando a versão problemática já foi promovida; após o sucesso, a versão restaurada é registrada em current-image e previous-image;
- manual pelo runbook quando métricas de erro ou latência sinalizam regressão sem falha de saúde;
- migrações no padrão expandir-contract, compatíveis com a versão anterior.

### Versionamento e artefato

- a imagem é construída uma única vez;
- a mesma imagem é promovida entre ambientes;
- o digest é a referência de versão em produção;
- a etiqueta SHA é mantida para rastreabilidade.
- o grupo de concorrência do pipeline cancela apenas execuções de pull_request; implantações em main não são canceladas.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| implantação manual | simples, mas lenta e pouco rastreável |
| blue/green comutação ampla | exige orquestrador e configuração de proxy mais complexa |
| rolling em orquestrador | atende disponibilidade contínua, porém exige infraestrutura fora do escopo |
| substituição da réplica com Compose | escolhida por ser coerente com o alvo de referência e verificável |

## Condições de promoção

- build e testes aprovados;
- imagem sem etiqueta mutável;
- testes de fumaça do ambiente de testes aprovados;
- aprovação manual no ambiente de produção;
- verificação de saúde da nova versão positiva;
- versão registrada em current-image.

## Consequências

### Positivas

- pipeline simples e reproduzível no alvo de referência;
- versão exata identificável por digest;
- rollback sem dependência de etiqueta mutável;
- estado da implantação auditável no host.

### Negativas

- possível indisponibilidade breve durante a recriação da réplica;
- rollback depende da integridade do arquivo de estado no host;
- não há tráfego progressivo nem coexistência de réplicas.

### Mitigações

- verificação de saúde antes de aceitar a versão;
- registro imediato da versão válida;
- preservação da versão anterior em previous-image;
- testes de fumaça externos ao contêiner;
- runbook para rollback manual em regressões de métricas.

## Observação

O arquivo .github/workflows/ci-cd.yml é um esqueleto funcional. A execução real depende do registro de imagens, credenciais de implantação e do ambiente de destino.


---

## Arquivo: docs > adrs > adr-006-resiliencia-pagamento.md

# ADR-006 — Resiliência da Integração com Pagamento

- **Status:** aceito como proposta;
- **Data:** 2026-11-16;
- **Decisores:** equipe do projeto.

## Contexto

A criação de um agendamento depende da confirmação do gateway de pagamento. Falhas de rede, lentidão, respostas ambíguas e recusas legítimas precisam ser tratadas sem cobrar duas vezes.

## Decisão

Implementar uma política explícita de timeout, retry e circuit breaker para o gateway simulado. Os tempos, contagens e percentuais citados são **valores-alvo** de projeto.

### Timeout

- timeout por tentativa da chamada externa: 500 ms;
- orçamento máximo da operação de pagamento: 2.000 ms;
- verificação do orçamento: 3 × 500 ms + 300 ms de espera = 1.800 ms, dentro do limite de 2.000 ms;
- timeout separado para conexão e leitura;
- cancelamento do contexto HTTP ao atingir o limite.

Os tempos são **valores-alvo** de projeto; o gateway simulado deve respeitar o orçamento de 2 s para responder em tempo compatível.

### Retry

- até três tentativas totais para falha transitória;
- espera exponencial com jitter;
- retry somente em timeout, erro de conexão ou resposta 5xx;
- não repetir recusa de negócio ou requisição sem idempotency key;
- cada tentativa registra attempt, duração e resultado.

### Circuit breaker

- janela móvel de 20 chamadas ou 30 segundos;
- abre quando a taxa de falha excede 50%;
- permanece aberto por 30 segundos;
- entra em half-open para três chamadas de teste;
- fecha após chamadas bem-sucedidas consecutivas.

### Idempotência

- a API envia uma chave de idempotência ao gateway;
- o gateway simulado registra a chave e retorna o mesmo resultado quando a chave se repete;
- Pagamentos mantém estado intermediário antes de chamar o provedor;
- eventos duplicados são ignorados pelo eventId.

### Resposta de fallback

Quando o circuito estiver aberto, a API retorna erro temporário estável:

~~~json
{
  "error": {
    "code": "PAYMENT_PROVIDER_UNAVAILABLE",
    "message": "O serviço de pagamento está temporariamente indisponível.",
    "details": { "retryable": true },
    "correlationId": "uuid"
  }
}
~~~

O agendamento permanece em estado pendente ou é marcado como falha retryable conforme a política do caso de uso, sem falsa confirmação.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| retry infinito | pode amplificar falha e exceder orçamento |
| espera fixa | rajadas podem sincronizar novas tentativas |
| nenhuma proteção | timeout e falha em cascata ficam sem contenção |
| fila durável externa | mais robusta, porém fora do escopo de Redis Pub/Sub |

## Consequências

- maior resiliência diante de falhas transitórias;
- respostas mais rápidas quando o provedor está indisponível;
- necessidade de métricas do circuito e teste de falha;
- estado intermediário explícito no módulo de Pagamentos.


---

## Arquivo: docs > ddd > context-map.md

# Context Map — Domínios e Subdomínios

> **Status:** proposta  
> **Objetivo:** mostrar a relação entre os contextos delimitados e os eventos canônicos definidos no documento 00_projeto.md.

## Visão geral

~~~mermaid
flowchart LR
    subgraph Suporte[Subdomínio de suporte]
        U[Usuários e Profissionais]
        C[Catálogo de Serviços]
        P[Pagamentos]
    end

    subgraph Nucleo[Núcleo de domínio]
        A[Agendamento]
    end

    subgraph Generico[Subdomínio genérico]
        N[Notificações]
    end

    U -->|identidade e perfil público| A
    U -->|identidade e perfil público| C
    U -->|identidade e perfil público| P
    U -->|identidade e perfil público| N

    C -->|serviço, duração e preço vigente| A
    A -->|agendamento.criado| P
    A -->|agendamento.cancelado| P
    P -->|pagamento.confirmado| A
    P -->|pagamento.falhou| A
    P -->|pagamento.reembolsado| A

    A -->|agendamento.criado e agendamento.cancelado| N
    P -->|pagamento.confirmado, pagamento.falhou e pagamento.reembolsado| N
~~~

## Classificação dos subdomínios

| Contexto | Classificação | Justificativa |
|---|---|---|
| Agendamento | núcleo | diferencia o produto: horários, reserva, conflitos e ciclo de vida |
| Usuários e Profissionais | suporte | capacidade comum, mas essencial às regras de acesso e perfil |
| Catálogo de Serviços | suporte | importante para a oferta, mas não é o diferencial central |
| Pagamentos | suporte | importante para a conclusão financeira, com regras reutilizáveis |
| Notificações | genérico | comunicação pode ser substituída por outro adaptador sem alterar o domínio central |

Além dos **cinco contextos de domínio**, existe um núcleo técnico de infraestrutura compartilhada (cache, mensageria, autenticação técnica, registros e métricas). Ele não é um Bounded Context de domínio e, por isso, não aparece no mapa como contexto de negócio.

## Subdomínios internos

| Contexto | Subdomínio ou capacidade interna |
|---|---|
| Usuários e Profissionais | Identidade e acesso; Perfil profissional |
| Catálogo de Serviços | Cadastro de serviço; Preço e duração |
| Agendamento | Disponibilidade; Reserva; Ciclo de vida e cancelamento |
| Pagamentos | Tentativa de pagamento; Reconciliação do estado; Reembolso |
| Notificações | Preferências; Templates; Registro de entrega |

## Relações e padrões de integração

| Origem | Destino | Relação | Padrão | Contrato |
|---|---|---|---|---|
| Usuários | Agendamento | conformista | tokens JWT e perfil público | IDs, papéis e claims |
| Usuários | Pagamentos | conformista | identidade do pagador | ID e papel do cliente |
| Usuários | Catálogo | conformista | perfil público e papel de acesso | ID, nome e papel |
| Usuários | Notificações | conformista | destinatário identificado | ID, nome e canal de contato |
| Catálogo | Agendamento | cliente-compartilhante limitado | API pública de serviço | serviço, duração, preço e versão |
| Agendamento | Pagamentos | fornecedor-consumidor | evento de domínio | agendamento.criado e agendamento.cancelado |
| Pagamentos | Agendamento | fornecedor-consumidor | evento de domínio | pagamento.confirmado, pagamento.falhou e pagamento.reembolsado |
| Agendamento | Notificações | fornecedor-consumidor | evento de domínio | agendamento.criado e agendamento.cancelado |
| Pagamentos | Notificações | fornecedor-consumidor | evento de domínio | eventos de pagamento |

## Regras de integração

1. Não existe modelo de domínio compartilhado entre contextos.
2. Catálogo e Usuários fornecem projeções públicas, não entidades internas.
3. O Agendamento captura uma fotografia do preço e da duração no momento da reserva.
4. Pagamentos recebe IDs e o valor já válido; não recalcula regras do Catálogo.
5. Notificações é totalmente downstream e não emite comandos de volta.
6. O único kernel compartilhado é técnico: contratos de registro, erros, evento, cache e autenticação.
7. Eventos usam os nomes canônicos do documento 00_projeto.md.
8. A leitura direta de `agendamento.appointments` por Pagamentos e a chave estrangeira entre os schemas são uma decisão consciente do monólito modular com banco único, registrada no ADR-001; a evolução prevista é projeção local ou consulta pela interface pública do módulo de Agendamento.

## Consequências

- maior autonomia para evoluir cada contexto;
- necessidade de versionamento de eventos e adaptadores de ACL;
- consistência eventual entre reserva e pagamento;
- testes de contrato para payload e compatibilidade;
- outbox transacional para reduzir risco de perda de publicação.


---

## Arquivo: docs > ddd > bounded-contexts.md

# Bounded Contexts — Definição e Relações

> **Status:** proposta  
> **Regra:** um Bounded Context por módulo de domínio, com tabelas e interfaces próprias.

## Visão consolidada

| Contexto | Responsabilidade | Aggregate roots | Tabelas sugeridas | Publica | Consome |
|---|---|---|---|---|---|
| Usuários e Profissionais | identidade, papéis e perfil | User, Professional | usuarios.users, usuarios.professionals | nenhum evento no escopo inicial | nenhum evento de domínio no escopo inicial |
| Catálogo de Serviços | serviço, preço, duração e estado | Service | catalogo.services | nenhum evento no escopo inicial | nenhum |
| Agendamento | disponibilidade, reserva, conflito e cancelamento | Appointment, ProfessionalSchedule | agendamento.appointments, agendamento.schedules | agendamento.criado, agendamento.cancelado | pagamento.confirmado, pagamento.falhou, pagamento.reembolsado |
| Pagamentos | tentativa, estado e reembolso | Payment | pagamentos.payments, pagamentos.provider_attempts | pagamento.confirmado, pagamento.falhou, pagamento.reembolsado | agendamento.criado, agendamento.cancelado |
| Notificações | preferências, registro e entrega simulada | Notification | notificacoes.notifications | nenhum | eventos de agendamento e pagamento |

## Usuários e Profissionais

### Responsabilidade

Autenticar usuários, aplicar papéis e manter a informação pública necessária aos demais contextos.

### Linguegem própria

Usuário, papel, credencial, perfil profissional, especialidade.

### Fronteira

O módulo não decide disponibilidade, preço nem estado de pagamento.

## Catálogo de Serviços

### Responsabilidade

Manter a oferta comercial e responder qual serviço, duração e preço devem ser usados em uma reserva.

### Linguegem própria

Serviço, categoria, preço, duração, estado da oferta.

### Fronteira

O módulo não reserva horários e não processa pagamentos.

## Agendamento

### Responsabilidade

Garantir que um profissional não possua duas reservas simultâneas e controlar o ciclo de vida do agendamento.

### Linguegem própria

Agenda, janela de trabalho, horário disponível, agendamento, reserva, cancelamento.

### Fronteira

O módulo registra o valor aceito na reserva, mas não é dono do pagamento.

## Pagamentos

### Responsabilidade

Processar a tentativa de pagamento, manter estados, conversar com o gateway simulado e coordenar reembolso.

### Lingueagem própria

Tentativa, pagamento, autorização, confirmação, recusa, falha técnica, reembolso.

### Fronteira

O módulo não decide se o horário foi reservado nem altera a agenda diretamente.

## Notificações

### Responsabilidade

Interpretar eventos e registrar a mensagem correspondente ao cliente ou profissional.

### Lingueagem própria

Preferência, template, notificação, tentativa de entrega.

### Fronteira

O módulo não altera o estado de outros contextos.

## Relações assíncronas canônicas

~~~mermaid
sequenceDiagram
    participant A as Agendamento
    participant R as Redis Pub/Sub
    participant P as Pagamentos
    participant N as Notificações

    A->>R: agendamento.criado
    R-->>P: evento
    R-->>N: evento
    P->>R: pagamento.confirmado
    R-->>A: evento
    R-->>N: evento
~~~

## Regras de implementação

1. Cada módulo declara sua API pública por meio de uma pasta de interfaces públicas.
2. Imports entre módulos devem mirar apenas interfaces públicas ou contratos de evento.
3. Regras de domínio não podem ser implementadas em controllers.
4. Cada módulo possui testes unitários do domínio e testes de integração do seu adaptador de persistência.
5. Alterações de contrato de evento exigem teste de contrato e versão do payload.
6. Dados de outro contexto são referenciados por UUID e projeções; a exceção consciente é a chave estrangeira e a leitura direta de `agendamento.appointments` por Pagamentos, registradas no ADR-001.


---

## Arquivo: docs > ddd > agendamento-modelo.md

# Modelo de Domínio — Contexto de Agendamento

> **Status:** proposta  
> **Aggregate root principal:** Appointment.

## Objetivo

Detalhar Entities, Value Objects, Aggregates e invariantes do contexto de Agendamento, conforme a exigência da rubrica.

## Glossário ubiquitous language

| Termo | Significado |
|---|---|
| Agenda | conjunto de janelas de trabalho de um profissional |
| Janela de trabalho | intervalo em que um profissional aceita agendamentos |
| Horário disponível | projeção de um slot elegível, derivada da agenda e das reservas |
| Agendamento | reserva de um serviço para um profissional em um intervalo |
| Período | intervalo fechado entre início e fim do agendamento |
| Cancelamento | transição explícita que libera o horário e pode gerar reembolso |
| Confirmação de pagamento | evento externo que altera a condição financeira do agendamento |

## Aggregates

### 1. Appointment

- **Aggregate root:** Appointment;
- **Entity interna:** Appointment;
- **Identidade:** AppointmentId;
- **Lifecycle:** criado, aguardando pagamento, confirmado, cancelado, expirado ou falho;
- **Persistência:** registro único em agendamento.appointments;
- **Estado financeiro:** referência ao último estado recebido de Pagamentos, sem violar a propriedade do contexto de Pagamentos.

#### Invariantes

| ID | Invariante | Ponto de proteção |
|---|---|---|
| I-01 | startsAt deve ser anterior a endsAt | construtor e atualização da entity |
| I-02 | a duração deve corresponder à duração capturada do serviço | Aggregate e comando de criação |
| I-03 | o preço capturado deve ser maior que zero | construtor |
| I-04 | não pode existir outro agendamento ativo com período sobreposto para o mesmo profissional | transação e constraint de exclusão no PostgreSQL |
| I-05 | cliente e profissional devem ser distintos | comando de criação |
| I-06 | transições de estado devem seguir a máquina de estados | método de transição |
| I-07 | um agendamento confirmado não pode voltar a aguardar pagamento | método de transição |
| I-08 | cancelamento deve preservar o motivo e o instante | método de cancelamento |
| I-09 | o pagamento não é decidido pelo Agendamento | separação de contextos |

### 2. ProfessionalSchedule

- **Aggregate root:** ProfessionalSchedule;
- **Entities internas:** ScheduleWindow;
- **Identidade:** ProfessionalScheduleId;
- **Finalidade:** controlar as janelas de trabalho e a recorrência que produz horários disponíveis.

#### Invariantes

| ID | Invariante | Ponto de proteção |
|---|---|---|
| I-10 | janelas não podem se sobrepor dentro da mesma agenda | construtor e transação |
| I-11 | a data final deve ser posterior à inicial | construtor |
| I-12 | a recorrência deve respeitar a duração do serviço selecionado | caso de uso de disponibilidade |
| I-13 | alterações passadas não podem afetar reservas existentes | regra de vigência |

## Entities

| Entity | Aggregate | Identidade | Observação |
|---|---|---|---|
| Appointment | Appointment | AppointmentId | reserva de serviço |
| ScheduleWindow | ProfessionalSchedule | ScheduleWindowId | janela individual de trabalho |
| RecurrenceRule | ProfessionalSchedule | dentro da raiz | regra de recorrência |

## Value Objects

| Value Object | Campos | Regras |
|---|---|---|
| AppointmentId | UUID | não nulo |
| ClientId | UUID | não nulo |
| ProfessionalId | UUID | não nulo |
| ServiceId | UUID | não nulo |
| TimeRange | startsAt, endsAt | início anterior ao fim; timezone interno UTC |
| Money | amountInCents, currency | valor inteiro; moeda BRL no escopo inicial |
| AppointmentStatus | enum | transições controladas |
| CancellationReason | código, descrição opcional | motivo obrigatório no cancelamento |
| PriceSnapshot | amountInCents, currency, capturedAt | imutável após criação |

## Domain services

| Serviço | Responsabilidade |
|---|---|
| AvailabilityPolicy | combina agenda, duração, reservas e bloqueios para projetar slots |
| AppointmentPolicy | valida elegibilidade, sobreposição e transições |
| CancellationPolicy | decide elegibilidade e sinaliza se há reembolso |

## Comandos

| Comando | Resultado esperado |
|---|---|
| CreateAppointment | cria reserva e publica agendamento.criado |
| CancelAppointment | cancela reserva e publica agendamento.cancelado |
| ConfirmAppointmentPayment | registra confirmação recebida de Pagamentos |
| MarkAppointmentPaymentFailed | registra falha técnica ou recusa |
| UpdateProfessionalSchedule | altera janelas futuras |

## Eventos de domínio

| Evento | Quando ocorre | Consumidores |
|---|---|---|
| agendamento.criado | reserva persistida | Pagamentos, Notificações |
| agendamento.cancelado | cancelamento persistido | Pagamentos, Notificações |

Pagamentos publica pagamento.confirmado, pagamento.falhou e pagamento.reembolsado, consumidos pelo Agendamento.

## Máquina de estados

~~~mermaid
stateDiagram-v2
    [*] --> AGUARDANDO_PAGAMENTO: CreateAppointment
    AGUARDANDO_PAGAMENTO --> CONFIRMADO: pagamento.confirmado
    AGUARDANDO_PAGAMENTO --> FALHO: pagamento.falhou
    AGUARDANDO_PAGAMENTO --> CANCELADO: CancelAppointment
    CONFIRMADO --> CANCELADO: CancelAppointment com reembolso elegível
    CONFIRMADO --> EXPIRADO: expiração da reserva
    FALHO --> CANCELADO: CancelAppointment
    EXPIRADO --> [*]
    CANCELADO --> [*]
~~~

## Exemplo de payload — agendamento.criado

~~~json
{
  "eventId": "uuid",
  "schemaVersion": 1,
  "eventType": "agendamento.criado",
  "occurredAt": "2026-01-15T14:30:00Z",
  "correlationId": "uuid",
  "appointmentId": "uuid",
  "clientId": "uuid",
  "professionalId": "uuid",
  "serviceId": "uuid",
  "amountInCents": 12000,
  "currency": "BRL",
  "startsAt": "2026-01-20T13:00:00Z"
}
~~~

O exemplo demonstra o contrato; não representa evento real coletado.

## Concorrência e consistência

1. a criação de Appointment ocorre em transação PostgreSQL;
2. a consulta de sobreposição usa range de tempo e constraint de exclusão;
3. a constraint de exclusão é a defesa final contra concorrência;
4. a publicação do evento ocorre por outbox na mesma transação;
5. um relay entrega a outbox ao Redis Pub/Sub;
6. consumidores usam eventId para idempotência;
7. a API pode repetir o comando com a mesma Idempotency-Key sem duplicar a reserva.

## Fronteira transacional

O módulo de Agendamento é dono da transação que cria ou cancela a reserva. A confirmação do pagamento é uma transação separada, sustentada por evento; portanto, há consistência eventual entre reserva e estado financeiro.


---

## Arquivo: docs > quality > quality-scenarios.md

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


---

## Arquivo: docs > quality > resiliencia.md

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


---

## Arquivo: docs > quality > observabilidade.md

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


---

## Arquivo: docs > slo > slos.md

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


---

## Arquivo: docs > ci-cd > pipeline.md

# Pipeline de CI/CD

> **Status:** esqueleto executável após configuração de segredos e ambiente  
> **Arquivo:** .github/workflows/ci-cd.yml  
> **Metas:** cobertura, janelas e tempos de execução são **valores-alvo** propostos.

## Objetivos

- impedir a integração de código que falha na verificação;
- publicar imagem imutável identificada pelo SHA;
- promover a mesma imagem entre ambientes;
- automatizar rollback quando a verificação pós-implantação falhar.

## Estágios

| Estágio | Ferramentas | Resultado exigido |
|---|---|---|
| Verificação | Node.js, npm, TypeScript em modo estrito | tipos sem erro |
| Testes | Jest ou Vitest, Testcontainers | testes unitários e de integração aprovados |
| Imagem | Docker Buildx | imagem com etiqueta SHA |
| Publicação | GitHub Container Registry | artefato imutável disponível |
| Testes de ambiente | Docker Compose, testes de fumaça | ambiente provisionado e rotas respondem |
| Produção | ambiente GitHub, SSH ou runner | promoção aprovada, versão registrada e verificação de saúde positiva |

Os comandos npm run typecheck e npm test -- --coverage executam o job verify e exigem o package.json e os scripts correspondentes, previstos no Entregável 3 — Back-end Avançado. A cobertura usa o provedor v8 (@vitest/coverage-v8) e o relatório é publicado como artefato do job. Não há etapa de lint: a verificação de tipos e testes substitui a checagem de estilo, com a checagem de tipos em modo estrito do TypeScript como etapa bloqueante.

## Regras de qualidade

- cobertura mínima inicial: 70% em domínio e aplicação, como meta de projeto;
- verificação de tipos em modo estrito é bloqueante, no lugar da análise de estilo;
- testes de contrato de evento são bloqueantes;
- teste de arquitetura de módulos é bloqueante;
- imagem não usa etiqueta flutuante (latest);
- a implantação usa o digest da imagem, nunca uma etiqueta mutável;
- dependências são instaladas com npm ci;
- cache do npm é usado apenas para acelerar a execução;
- nenhum segredo é impresso nos logs.

## Matriz de ambientes

| Ambiente | Finalidade | Promoção |
|---|---|---|
| solicitação de integração | validação de código | automática após todos os jobs |
| testes | integração e testes de fumaça | automática do ramo principal |
| produção | versão aprovada | manual após sucesso em testes |

## Segredos necessários

| Segredo | Uso |
|---|---|
| DEPLOY_HOST | host de implantação |
| DEPLOY_USER | usuário de implantação |
| DEPLOY_SSH_KEY | acesso SSH |
| SSH_KNOWN_HOSTS | chave pública fixa do host de implantação |
| TEST_ENV_URL | URL do ambiente de testes |
| PRODUCTION_ENV_URL | URL de produção |

Os valores não são incluídos no repositório.

A publicação da imagem não exige segredo externo: o job `image` autentica no GitHub Container Registry com o `GITHUB_TOKEN` do próprio workflow, usando a permissão `packages: write` declarada no arquivo. Os segredos da tabela acima são necessários apenas para os jobs `deploy-test` e `deploy-production`.

## Ativação por ambiente

O pipeline é executável em qualquer repositório, mesmo sem infraestrutura de implantação configurada:

| Job | Condição de execução | Resultado sem configuração |
|---|---|---|
| `verify` | sempre | verifica tipos e testes |
| `image` | push no ramo principal | publica a imagem por SHA no GitHub Container Registry |
| `deploy-test` | exige `DEPLOY_HOST`, `DEPLOY_USER` e `DEPLOY_SSH_KEY` | etapa ignorada com aviso explícito no log |
| `deploy-production` | exige os mesmos segredos e o sucesso de `deploy-test` | etapa ignorada com aviso explícito no log |

A guarda é aplicada dentro do script de cada etapa, porque o contexto `secrets` não pode ser usado em condições `if` no GitHub Actions; assim, a ausência de configuração gera uma execução aprovada, com aviso explícito no log, sem tentativa de acesso a hosts inexistentes e sem resultado inventado. A promoção por digest e o rollback automático passam a valer no momento em que os segredos são cadastrados.

## Promoção

1. a imagem é construída uma vez;
2. a etiqueta SHA é propagada sem nova compilação;
3. o ambiente de testes recebe a etiqueta SHA;
4. testes de fumaça precisam passar;
5. produção exige aprovação;
6. os jobs de implantação executam actions/checkout para copiar os scripts versionados;
7. a imagem é baixada e implantada por digest;
8. a versão implantada fica pendente em pending-image até o teste de fumaça;
9. após o teste de fumaça, scripts/promote.sh registra a versão válida em current-image;
10. o rollback automático lê current-image e a reimplanta quando a verificação de saúde ou o teste de fumaça falha.

## Concorrência e cancelamento

O workflow usa um grupo de concorrência por referência do Git, com cancelamento automático apenas em execuções de pull_request. Implantações em main não são canceladas, para que a etapa de rollback automático permaneça válida. Quando o pipeline é cancelado depois da recriação do contêiner, o passo de rollback também é executado, pois a condição considera o cancelamento além da falha.

## Backup e restauração

O backup do PostgreSQL é executado por scripts/backup.sh, agendado no host por cron ou pelo agendador da infraestrutura, e verificado mensalmente. O procedimento completo, com metas de RPO e RTO, está em docs/ci-cd/backup.md.

## Ramos e solicitações de integração

- main: código pronto para promoção;
- feature/*: incremento de sprint;
- hotfix/*: correção urgente;
- ramos curtos, com solicitação de integração e revisão.

## Definição de Pronto do pipeline

- compilação e testes aprovados;
- imagem publicada com SHA;
- manifesto de implantação registra versão e resultado;
- testes de fumaça do ambiente de testes aprovados;
- promoção ou rollback observado em log de pipeline;
- Jira atualizado com a evidência.


---

## Arquivo: docs > ci-cd > deploy-strategy.md

# Estratégia de Implantação e Rollback

> **Status:** proposta  
> **Estratégia:** implantação contínua simples com substituição da réplica do Compose.

## Premissas do alvo

- host único com Docker Compose, Nginx, PostgreSQL e Redis;
- uma réplica da API;
- Nginx é a entrada pública;
- a versão em uso é identificada por digest;
- scripts de implantação versionados em scripts/deploy.sh, scripts/promote.sh e scripts/rollback.sh.

## Sequência de implantação

1. o CI constrói a imagem e a publica com a etiqueta SHA;
2. o job de implantação executa actions/checkout para obter os scripts versionados;
3. o script baixa a imagem por digest;
4. antes de qualquer passo que possa falhar, inclusive o download da imagem, o script registra a implantação em andamento em deploying-image;
5. o Docker Compose recria apenas o serviço api;
6. a verificação de saúde interna /health/ready é consultada por até 150 s;
7. com saúde positiva, a nova imagem é gravada como pendente em pending-image e o marcador deploying-image é removido, sem alterar a versão válida;
8. o teste de fumaça externo confirma a resposta pública;
9. somente após o teste de fumaça, scripts/promote.sh promove a versão: current-image passa a ser a nova imagem e a antiga é preservada em previous-image.

## Limite declarado

A recriação da réplica pode causar indisponibilidade breve enquanto o contêiner novo inicia. Tráfego progressivo (rolling) e blue/green exigem orquestrador com múltiplas réplicas, fora do Compose de referência; por isso não são afirmados como capacidade entregue.

## Critérios de sucesso

- verificação de saúde positiva;
- 5xx abaixo de 1%;
- p95 dentro do SLO;
- circuit breaker no estado FECHADO;
- ausência de duplicidade de reserva;
- backlog de eventos sem crescimento contínuo.

## Rollback automático

Condições:

- falha da verificação de saúde;
- falha do teste de fumaça;
- cancelamento do pipeline depois da recriação do contêiner.

As implantações em main não são canceladas pelo mecanismo de concorrência do GitHub Actions; apenas execuções de pull_request são canceláveis. O passo de rollback do pipeline trata falha e cancelamento, mas só é executado se a etapa de implantação tiver começado.

Ações:

1. interromper a promoção da versão com falha;
2. executar scripts/rollback.sh;
3. o script escolhe o destino conforme o estágio da implantação, sem depender de suposição sobre a ordem dos eventos:
   - se existe deploying-image, a implantação falhou antes de ficar pronta e o destino é current-image, última versão promovida;
   - se existe pending-image, a nova versão passou na verificação de saúde mas ainda não foi promovida, e o destino é current-image;
   - se não existe nenhum dos dois marcadores, a versão problemática já foi promovida e o destino é previous-image, versão anterior a ela;
4. a versão escolhida é baixada e o serviço api é recriado;
5. a verificação de saúde é repetida;
6. a versão pendente é descartada, para que não seja promovida;
7. current-image e previous-image passam a apontar para a versão restaurada, de modo que nenhum rollback automático selecione a versão com defeito;
8. o resultado é registrado no pipeline.

## Rollback manual

Usado quando a degradação não cruza o gatilho automático, mas o Product Owner e a equipe decidem reverter. O procedimento é o mesmo, com a opção de informar ROLLBACK_IMAGE para escolher outro digest.

## Estado da implantação

| Arquivo | Conteúdo |
|---|---|
| current-image | digest da última versão promovida e considerada válida |
| previous-image | digest da versão anterior à promovida |
| pending-image | digest da versão implantada que ainda não passou no teste de fumaça |
| deploying-image | digest da versão cuja implantação está em andamento, antes da promoção |

Local padrão: diretório de estado do usuário de implantação, configurável pela variável STATE_DIR. O rollback depende da integridade desse arquivo; por isso current-image só é sobrescrito na promoção, depois da verificação de saúde interna e do teste de fumaça externo.

## Migrações de banco

Estratégia expandir-contract:

1. versão nova adiciona coluna ou tabela compatível;
2. aplicação nova funciona com esquema anterior e novo;
3. após estabilização, leitura ou escrita usa a estrutura nova;
4. versão seguinte remove estrutura antiga.

Nenhuma migração destrutiva ocorre na mesma implantação da aplicação que depende dela.

## Compose local versus produção

O Docker Compose do projeto é o ambiente local de referência. A implantação contínua de produção pressupõe o mesmo host com credenciais e registro de imagens configurados. Diferenças de infraestrutura são registradas no incidente quando ocorrem.


---

## Arquivo: docs > ci-cd > backup.md

# Backup e Restauração do PostgreSQL

> **Status:** proposta  
> **Metas:** RPO ≤ 15 min e RTO ≤ 60 min, ambos **valores-alvo** de projeto.

## Objetivo

Garantir a recuperação do banco de dados, que é a fonte de verdade do AgendaPay. O cache Redis não é copiado porque é reconstruível; a outbox e as inboxes dos consumidores são protegidas pelo backup do PostgreSQL.

## Escopo dos dados

| Dado | Store | Protegida por backup |
|---|---|---|
| agendamentos, pagamentos, serviços, usuários | PostgreSQL | sim |
| outbox de eventos e inboxes de confirmação | PostgreSQL | sim |
| cache de leituras | Redis | não, é reconstruível |
| eventos em trânsito no Pub/Sub | Redis | não, são reconciliados pela outbox |

## Estratégia proposta

1. **Base física ou cópia pgBackRest**: executada diariamente pelo agente de backup;
2. **Arquivamento contínuo do WAL**: permite recuperação até um ponto no tempo;
3. **Dump lógico com pg_dump**: executado como camada independente, em formato customizado;
4. **Verificação mensal de restauração**: obrigatória para considerar o backup válido.

As retenções sugeridas — 14 diários, 8 semanais e 6 mensais — são **valores-alvo** de projeto.

## Procedimento automatizado

O script scripts/backup.sh executa o dump lógico a partir do contêiner do PostgreSQL, calcula a soma de verificação e aplica a política de retenção.

~~~text
backup/
  agendapay-AAAAMMDD-HHMM.dump
  agendapay-AAAAMMDD-HHMM.dump.sha256
  estado.json
~~~

## Regras de segurança

- o destino do backup fica fora do volume de dados da aplicação;
- acesso ao destino por credencial de menor privilégio;
- criptografia em repouso no destino;
- o backup nunca é exposto pela API;
- comandos de restauração exigem confirmação explícita do responsável.

## Procedimento de restauração

1. declarar o incidente e interromper a escrita na aplicação;
2. provisionar uma instância PostgreSQL vazia com a mesma versão;
3. restaurar a base de backup ou o dump lógico escolhido;
4. reproduzir o WAL até o ponto no tempo imediatamente anterior à falha;
5. validar versão do esquema, migrações aplicadas e contagens por tabela;
6. verificar a integridade referencial e a ausência de reservas sobrepostas;
7. iniciar a API em modo somente leitura;
8. executar a reconciliação da outbox com as inboxes dos consumidores;
9. liberar o tráfego de escrita;
10. confirmar o estado do agendamento e do pagamento de amostras.

## Verificação e evidências

| Item | Valor-alvo |
|---|---:|
| teste de restauração | 1 por mês |
| retenção mínima de dumps | 14 dias |
| tempo máximo de restauração (RTO) | 60 min |
| perda máxima de dados (RPO) | 15 min |

Cada teste gera um registro com data, duração, tamanho do backup, comandos executados e resultado das validações. Resultados de execução reais devem ser anexados quando existirem; enquanto isso, o documento declara apenas metas.

## Alertas

- falha do job de backup;
- ausência de dump nas últimas 24 horas;
- soma de verificação divergente;
- crescimento do volume de backup acima do previsto;
- teste de restauração vencido.


---

## Arquivo: docs > runbook > runbook.md

# Runbook de Incidentes

> **Status:** proposta  
> **Uso:** orientar resposta inicial, mitigação e recuperação. Valores observados devem ser anotados no incidente.

## Convenções

- severidade P1: indisponibilidade total ou risco de inconsistência;
- P2: função essencial degradada;
- P3: falha localizada sem indisponibilidade total;
- toda ação deve registrar horário, responsável e resultado;
- não executar ação destrutiva sem confirmar backup e autorização;
- o procedimento de backup e restauração está descrito em docs/ci-cd/backup.md.

## Incidente 1 — API indisponível ou erro 5xx elevado

### Detecção

- a verificação de saúde externa falha;
- a taxa de 5xx ultrapassa o alerta;
- a latência p95 excede o SLO por 15 minutos.

### Impacto possível

- clientes não conseguem criar, cancelar ou consultar recursos;
- pode haver fila de eventos e outbox.

### Mitigação imediata

1. confirmar o estado de Nginx, API, PostgreSQL e Redis;
2. identificar a versão em execução e a implantação mais recente;
3. consultar logs por requestId e correlationId;
4. se a causa for a última versão, executar rollback;
5. se o banco ou o gateway estiverem com falha, aplicar o runbook específico;
6. manter tráfego degradado somente se não houver risco de inconsistência.

### Recuperação

- verificação de saúde positiva por cinco minutos;
- 5xx abaixo do limite;
- p95 estabilizado;
- backlog de eventos diminuindo;
- testes de fumaça aprovados.

### Escalonamento

- Product Owner e equipe de operações;
- registrar análise pós-incidente se P1.

## Incidente 2 — Redis indisponível

### Detecção

- erro de conexão Redis;
- aumento de bypass de cache;
- o relay não consegue publicar.

### Impacto possível

- consultas ficam mais lentas;
- eventos ficam retidos na outbox;
- o cache não pode ser invalidado.

### Mitigação

1. confirmar se a indisponibilidade é total ou apenas de uma instância;
2. manter a API ativa, usando PostgreSQL para leituras cacheáveis;
3. impedir tentativas repetidas que saturem a aplicação com esperas de timeout;
4. preservar a outbox;
5. restaurar o Redis;
6. verificar o backlog e republicar os eventos pendentes;
7. invalidar o cache se a consistência estiver incerta.

### Recuperação

- conexão estável;
- backlog zerado;
- consumidores ativos;
- o acerto de cache voltou ao nível normal.

### Escalonamento

- equipe de operações;
- Product Owner, se a indisponibilidade se prolongar além do prazo do RTO;
- registrar análise pós-incidente se houver risco de perda de eventos.

## Incidente 3 — PostgreSQL indisponível

### Detecção

- falha de conexão ou consulta;
- pool esgotado;
- a verificação de saúde da API falha.

### Impacto possível

- escritas e leituras consistentes ficam indisponíveis;
- risco de falsificação de estado se a aplicação aceitar escrita sem banco;
- outbox e inbox podem ficar inacessíveis.

### Mitigação

1. colocar a API em modo de falha segura para escrita;
2. retornar 503 sem simular sucesso;
3. verificar disco, memória, conexões e estado do contêiner;
4. restaurar o banco;
5. se a restauração for necessária, seguir o procedimento de docs/ci-cd/backup.md e o RPO;
6. validar integridade, contagens e versão do esquema;
7. retomar o tráfego gradualmente.

### Recuperação

- pool estável;
- consultas dentro do limite;
- migrações e versão do esquema conferidas;
- testes de fumaça e amostra de reservas aprovadas;
- reconciliação da outbox com as inboxes executada.

### Escalonamento

- equipe de operações e responsável pelo banco;
- Product Owner, se o impacto superar o RTO de 60 min;
- registrar análise pós-incidente se P1.

## Incidente 4 — Gateway de pagamento indisponível

### Detecção

- circuit breaker aberto;
- aumento da métrica payment_gateway_requests_total com resultado de erro;
- latência de pagamento fora do SLO.

### Impacto possível

- agendamentos permanecem aguardando confirmação de pagamento;
- clientes recebem erro temporário ao tentar pagar;
- tentativas se acumulam na fila de reprocessamento.

### Mitigação

1. confirmar o estado do circuito;
2. impedir novas chamadas enquanto o circuito estiver aberto;
3. responder PAYMENT_PROVIDER_UNAVAILABLE com o campo `retryable: true`;
4. manter os agendamentos pendentes conforme a regra;
5. usar a mesma Idempotency-Key ao repetir;
6. observar a fila e o número de tentativas.

### Recuperação

- o gateway responde normalmente;
- circuito fechado;
- pagamentos pendentes reprocessados;
- nenhuma cobrança duplicada detectada;
- taxa de sucesso de pagamento dentro do SLO.

### Escalonamento

- equipe de operações;
- Product Owner, se o incidente se prolongar além da janela de tolerância definida para o SLO-05;
- registrar análise pós-incidente se houver cobranças duplicadas ou perdidas.

## Incidente 5 — Backlog ou perda aparente de eventos

### Detecção

- outbox_pending_events em crescimento;
- event_processing_lag acima do limite;
- evento não localizado pelo eventId;
- inbox_processed_events_total sem incremento para o evento esperado.

### Impacto possível

- pagamento pode não ser iniciado após agendamento.criado;
- notificação pode não ser registrada;
- o estado do agendamento pode ficar aguardando confirmação.

### Mitigação

1. verificar o relay e os consumidores;
2. confirmar canais e nomes de eventos;
3. validar a deduplicação por eventId;
4. executar a reconciliação da outbox com as inboxes dos consumidores;
5. republicar os eventos sem confirmação, com limite de 3 tentativas por evento;
6. impedir duplicidade funcional;
7. observar a confirmação de pagamento e o estado do agendamento.

### Recuperação

- backlog processado;
- atraso abaixo do limite;
- nenhum evento sem confirmação após a reconciliação;
- nenhum efeito duplicado;
- erros de consumo normalizados.

### Escalonamento

- equipe de operações;
- Product Owner, se o atraso superar o SLO-07 por mais de uma hora;
- registrar análise pós-incidente se o SLO-11 de perda for violado.

## Incidente 6 — Dupla reserva detectada

### Detecção

- métrica de integridade da agenda maior que zero;
- alerta ou violação de restrição de exclusão no banco;
- reclamação de dois clientes sobre o mesmo horário.

### Impacto possível

- dois clientes podem receber cobrança pela mesma agenda;
- notificação incorreta aos participantes;
- necessidade de estorno ou remarcação.

### Mitigação

1. bloquear novas reservas para o profissional afetado;
2. preservar logs, eventos e linhas do banco;
3. determinar a origem da concorrência;
4. corrigir a transação ou a restrição em ambiente seguro;
5. resolver os registros conflitantes com autorização;
6. executar teste de concorrência antes de liberar.

### Recuperação

- restrição validada;
- o teste impede a repetição;
- dados conflitantes resolvidos;
- monitoramento de duplicidade ativo;
- comunicação aos clientes afetados concluída.

### Escalonamento

- Product Owner e equipe de desenvolvimento, imediatamente;
- responsável de dados, se houver alteração em registros já persistidos;
- análise pós-incidente obrigatória, por ser P1.

## Incidente 7 — Implantação com regressão

### Detecção

- falha da verificação de saúde;
- aumento de 5xx;
- SLO violado após nova versão;
- teste de fumaça externo reprovado.

### Impacto possível

- tráfego alcança a versão defeituosa;
- aumento de latência e erros;
- perda de eventos enquanto a versão falha.

### Mitigação

1. interromper o tráfego da nova versão;
2. executar o rollback; o script usa current-image enquanto houver deploying-image ou pending-image e previous-image quando a versão defeituosa já tiver sido promovida;
3. confirmar a versão anterior na réplica em execução;
4. manter migrações compatíveis;
5. validar eventos e estado;
6. descartar a versão pendente para que não seja promovida.

### Recuperação

- versão anterior estável;
- implantação bloqueada até a correção;
- versão pendente descartada e registro de promoção refeito apenas após novo teste de fumaça;
- current-image e previous-image apontando para a versão restaurada;
- análise pós-incidente e teste de regressão criados.

### Escalonamento

- equipe de operações e desenvolvimento;
- Product Owner, se a indisponibilidade atinge o público;
- análise pós-incidente obrigatória quando o rollback for acionado.

## Modelo de registro do incidente

~~~yaml
incidente:
  id: INC-YYYY-NNN
  severidade: P1|P2|P3
  inicio: timestamp
  detecção: verificação de saúde|métrica|usuário
  impacto:
  causa_provisoria:
  acoes:
    - hora:
      responsavel:
      acao:
      resultado:
  recuperacao:
  causa_raiz:
  acoes_preventivas:
  evidencias:
~~~


---

# Parte III — Entregável 3: Back-end Avançado


---

## Arquivo: docs > 02_backend_avancado.md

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


---

# Parte IV — Entregável 4: Tech Forge


---

## Arquivo: docs > 03_tech_forge.md

# Entregável 4 — Tech Forge do AgendaPay

> **Status:** proposta de planejamento e gestão para o projeto acadêmico.  
> **Natureza dos números:** Story Points, somas, prazos, durações, percentuais, volumes, velocidades e demais números que sugiram desempenho são **valores-alvo propostos**. Este documento não registra execução, testes realizados, métricas observadas, clientes reais ou pessoas nominais.

## Contexto e visão do Tech Forge

O Tech Forge reúne o planejamento necessário para conduzir o AgendaPay como uma API REST para agendamento de serviços com pagamentos online. A proposta combina rastreabilidade de domínio no Jira, decisão orientada pelo Cynefin, gestão ágil Scrum e entrega incremental segura.

A base canônica permanece inalterada:

- monólito modular em Node.js + TypeScript + Express;
- PostgreSQL como fonte de verdade;
- Redis para cache-aside e Pub/Sub;
- Nginx, Docker Compose e GitHub Actions;
- cinco Bounded Contexts de domínio: Usuários e Profissionais, Catálogo de Serviços, Agendamento, Pagamentos e Notificações;
- infraestrutura como núcleo técnico compartilhado, e não como Bounded Context;
- API REST em /api/v1, JSON, JWT com access token e refresh token, papéis CLIENT, PROFESSIONAL e ADMIN;
- Idempotency-Key nas operações relevantes e X-Request-Id para correlação;
- eventos canônicos: agendamento.criado, agendamento.cancelado, pagamento.confirmado, pagamento.falhou e pagamento.reembolsado.

## 4.1 Estrutura do Jira

### 4.1.1 Objetivo e dados do projeto

O Jira é a fonte de planejamento de valor, risco, dependências e rastreabilidade. A configuração proposta usa o nome AgendaPay, a chave AGP e o tipo Scrum. A visão é permitir que clientes e profissionais consultem serviços, reservem horários e paguem, mantendo rastreabilidade entre regra de domínio, issue, código, validação e entrega.

| Campo | Definição proposta |
|---|---|
| Nome | AgendaPay |
| Chave | AGP |
| Tipo | Scrum |
| Visão | API REST para agendamento de serviços com pagamentos online, entregue por incrementos verificáveis e reversíveis. |
| Responsáveis | Product Owner, Scrum Master e equipe de desenvolvimento, com atribuição por papel. |
| Chave lógica da issue | AGP-<EPICO>-<N> |
| Chave nativa da automação | AGP-123 |
| Branch | AGP-123-descricao-curta |

### 4.1.2 Épicos por contexto

| Épico | Escopo | Relação com a arquitetura |
|---|---|---|
| Usuários e Profissionais | Identidade, autenticação, papéis, refresh token e perfil profissional. | Primeiro Bounded Context de domínio. |
| Catálogo de Serviços | Serviço, preço, duração, estado e projeções públicas. | Segundo Bounded Context de domínio. |
| Agendamento | Disponibilidade, criação idempotente, consulta, listagem e cancelamento. | Contexto nuclear do produto. |
| Pagamentos | Tentativa, idempotência, gateway simulado, confirmação, falha e reembolso. | Quarto Bounded Context de domínio. |
| Notificações | Preferências, modelos, histórico e adaptadores simulados. | Quinto Bounded Context de domínio. |
| Infraestrutura técnica | PostgreSQL, Redis, Docker Compose, Nginx, observabilidade, backup, pipeline, promoção e rollback. | Núcleo técnico compartilhado; não é Bounded Context. |

Cada épico registra descrição e fora de escopo. O detalhamento está em [Estrutura do Jira](jira/jira-estrutura.md).

### 4.1.3 Tipos de issue e fluxo de trabalho

| Tipo | Definição |
|---|---|
| Épico | Agrupador de valor e domínio que contém histórias, tarefas e bugs. |
| História de usuário | Incremento pequeno e verificável, redigido no formato Como ... quero ... para ... . |
| Tarefa | Trabalho técnico necessário para viabilizar, integrar, observar, automatizar ou documentar uma história. |
| Bug | Defeito ou comportamento divergente de uma regra ou critério de aceite. |

O fluxo principal é To Do → In Progress → In Review → Done. Blocked registra impedimento com motivo, responsável pela remoção e próxima ação. Cancelled encerra o item mediante decisão do Product Owner e não apaga o histórico. QA e Product Owner podem validar a transição para Done; a equipe de desenvolvimento inicia e entrega para revisão; o Scrum Master apoia a remoção de impedimentos.

As regras de entrada e saída do board, as transições, os responsáveis e os estados alternativos estão detalhados em [Estrutura do Jira](jira/jira-estrutura.md).

### 4.1.4 Campos, rótulos e prioridade

| Campo customizado | Função |
|---|---|
| Contexto | Identifica um dos cinco contextos de domínio ou Infraestrutura técnica. |
| Componente | Direciona a responsabilidade técnica sem misturar fronteiras. |
| Sprint | Registra a sprint proposta de entrega. |
| Story Points | Estima relativa de complexidade, incerteza e tamanho; é valor-alvo, não velocidade observada. |
| Risco | Apoia a ordem e o nível de atenção: Baixo, Médio, Alto ou Crítico. |

Labels distinguem backend, frontend de validação, qa, devops, seguranca, dados, cache, eventos, pagamentos, observabilidade, documentacao, backlog, bloqueado e incidente. As prioridades são Mais alta, Alta, Média, Baixa e Mais baixa; a ordem final também considera dependências, valor e risco.

### 4.1.5 Estimativas, painéis e integração com GitHub

- Story Points usam a escala proposta 1, 2, 3, 5, 8 e 13, sempre como estimativas-alvo.
- Burndown e burnup comparam o escopo planejado com o trabalho validado; antes do ciclo, exibem somente estimativas.
- Filtros reutilizáveis selecionam sprint, contexto, risco, estado e situação no pipeline.
- O board de sprint acompanha a entrega; o board de fluxo apresenta todos os estados e dependências.
- Toda issue de código referencia a branch AGP-123, a solicitação de integração e a execução do pipeline.
- O pipeline exige verificação, testes, imagem imutável, fumaça antes da promoção e registro do resultado.

A configuração completa está em [Estrutura do Jira](jira/jira-estrutura.md).

### 4.1.6 Backlog inicial de issues

A lista inicial proposta contém 40 issues, quantidade que é **valor-alvo de planejamento**. Ela inclui:

- seis épicos: cinco de domínio e um de infraestrutura;
- histórias de usuário de identidade, catálogo, agenda, pagamento e notificação;
- tarefas técnicas de cache, Pub/Sub, outbox, inbox, Docker Compose, Nginx, observabilidade, backup, CI/CD e LGPD;
- três bugs conhecidos exigidos pela rubrica: cache inconsistente após cancelamento, evento duplicado no Pub/Sub e fumaça de implantação sem promoção;
- um bug adicional de resposta ambígua do gateway.

Cada item registra chave, tipo, épico, resumo, história ou regra, prioridade, responsável por papel, status inicial, pontos valor-alvo, critério de aceite e vínculo com a rubrica. Um bloco CSV permite a importação em lote proposta.

A lista está em [Issues do Jira](jira/jira-issues.md).

## 4.2 Cynefin

### 4.2.1 Finalidade

O Cynefin é usado para selecionar a forma de resposta conforme a natureza do problema. Ele não substitui o Product Owner, a equipe ou os ADRs: classifica a decisão e sugere a conduta de planejamento.

| Classe | Estratégia de manejo | Aplicação ao AgendaPay |
|---|---|---|
| Desordenado | Tratamento do Desordenado com sense-making. | Incidente com sinais mistos deve ser decomposto antes da correção. |
| Complexo | probe-sense-respond. | Conflito de agenda, LGPD, compatibilidade de eventos e entrega contínua. |
| Complicado | sense-review-response. | Cache de catálogo, queda do Redis e análise causal. |
| Simples | sense-response. | Autenticação com JWT e papéis. |
| Caótico | sense-pattern, como rótulo local para estabilizar e formar um padrão. | Ruptura no gateway ou falha repetitiva de implantação. |

### 4.2.2 Decisões classificadas

| Decisão | Classe | Conduta proposta | Base |
|---|---|---|---|
| Conflito de agenda | Complexo | Probe segura e reversível sobre reserva concorrente, com PostgreSQL protegendo a consistência. | ADR-002 |
| Cache de catálogo | Complicado | Revisar TTL, invalidação e queda do Redis antes de ajustar a estratégia. | ADR-003 |
| Queda do Redis | Complicado | Analisar o acesso direto ao PostgreSQL, latência e reconciliação. | ADR-003 |
| Autenticação | Simples | Aplicar a regra conhecida de JWT, access token, refresh token rotativo e papéis. | Decisão de segurança do projeto. |
| LGPD e retenção | Complexo | Experimentar matriz por classe de dado antes de consolidar prazo e eliminação. | ADR-002 e ADR-003 |
| Falha do gateway | Caótico | Conter, preservar idempotência e observar até formar um padrão. | ADR-006 |

### 4.2.3 Experimentos e acompanhamento

Decisões que ainda exigem experimento incluem:

- repetição de Idempotency-Key;
- invalidação do cache após alteração;
- reserva concorrente no mesmo intervalo;
- acesso direto durante indisponibilidade do Redis;
- republicação de eventId já confirmado;
- tempo-limite e repetição do gateway simulado;
- fumaça com falha antes da promoção;
- matriz de retenção por contexto.

Cada experimento é uma **proposta** com hipótese, método, prazo-alvo, critério de decisão, responsável por papel e situação “não iniciado”. O quadro completo e a relação detalhada com ADR-002, ADR-003 e ADR-006 estão em [Cynefin](cynefin/cynefin.md).

## 4.3 Gestão ágil Scrum

### 4.3.1 Papéis

| Papel | Responsabilidade central |
|---|---|
| Product Owner | Visão, prioridade, backlog do produto, critérios de aceite e decisão de valor. |
| Scrum Master | Facilitação, impedimentos, transparência e evolução do processo. |
| Equipe de desenvolvimento | Análise, estimativa, implementação, validação, documentação e entrega. |
| Backend | Casos de uso, regras, integrações, persistência e eventos. |
| Frontend | Descoberta e validação de jornadas; não implementa interface, pois está fora do escopo. |
| QA | Aceite, regressão, contrato, arquitetura e verificação da Definição de Pronto. |
| DevOps | Docker Compose, Nginx, observabilidade, backup, pipeline, promoção e rollback. |

Nenhum papel é associado a nome de pessoa real.

### 4.3.2 Priorização do backlog

O backlog do produto é ordenado por MoSCoW e, dentro da prioridade, por valor, risco e dependência:

- Must have: fluxo principal, segurança e consistência;
- Should have: valor importante que pode ser adiado;
- Could have: melhoria sem urgência;
- Won't have now: fora da versão planejada.

A lista completa, com valor, risco, dependência e Story Points valor-alvo, está em [Backlog do produto](agile/backlog.md).

### 4.3.3 Sprints e histórias

A proposta contém quatro sprints de duas semanas. A duração, a composição e os pontos são estimativas-alvo.

| Sprint | Objetivo | Histórias principais | Pontos valor-alvo propostos |
|---|---|---|---:|
| Sprint 1 | Identidade, catálogo e ambiente local mínimo. | AGP-UP-101, AGP-UP-102 e AGP-CAT-201 | 13 |
| Sprint 2 | Disponibilidade, criação segura e consulta de agendamentos. | AGP-AGD-301, AGP-AGD-302 e AGP-AGD-303 | 18 |
| Sprint 3 | Pagamento simulado, resiliência e reembolso. | AGP-PAG-401, AGP-PAG-402 e AGP-PAG-403 | 21 |
| Sprint 4 | Notificações, promoção segura e endurecimento. | AGP-NOT-501, AGP-NOT-502 e AGP-INF-610 | 18 |

Todas as histórias seguem Como ... quero ... para ... e possuem critérios Given/When/Then. O detalhamento está em [Backlog do produto](agile/backlog.md).

### 4.3.4 Cerimônias, Definição de Pronto e métricas

| Cerimônia | Resultado esperado |
|---|---|
| Planejamento da sprint | Objetivo, histórias, critérios e pontos valor-alvo. |
| Daily | Plano do dia, atualização do board e impedimentos. |
| Revisão da sprint | Aceite do incremento e realocação do que não foi aceito. |
| Retrospectiva | Ações de melhoria com responsável e prazo-alvo. |

A Definição de Pronto de entrada exige valor, regra, dependências, riscos, escopo e critérios de aceite compreendidos. A Definição de Pronto de saída exige aceite, validação, testes, observabilidade, documentação, vínculo com a automação, capacidade de implantação e evidência registrada.

| Métrica | Valor-alvo proposto |
|---|---|
| Velocidade | Média proposta de 17 Story Points por sprint após estabilização do planejamento. |
| Burndown | Pelo menos 80% dos pontos valor-alvo concluídos no ponto médio da sprint. |
| Lead time | Até 5 dias úteis. |
| Cycle time | Até 2 dias úteis. |
| Taxa de retrabalho | Até 10% dos Story Points valor-alvo. |

Todos os indicadores são propostas. O PM Canvas consolida visão, objetivos, partes interessadas, riscos, escopo, progresso, pessoas, governança e decisões em [PM Canvas](agile/pm-canvas.md).

## 4.4 Entrega incremental

### 4.4.1 Incremento por sprint

| Sprint | Capacidade demonstrável proposta | Ativação | Rollback |
|---|---|---|---|
| Sprint 1 | Cadastro, login, renovação de acesso e catálogo. | Feature flag de acesso ao catálogo. | Desativar a flag e restaurar a versão anterior. |
| Sprint 2 | Disponibilidade, reserva idempotente e consulta. | Feature flag de criação de agendamento. | Desativar a criação e restaurar a versão anterior. |
| Sprint 3 | Pagamento, falha e reembolso simulado. | Feature flag do fluxo financeiro. | Suspender a tentativa e restaurar a versão anterior. |
| Sprint 4 | Notificações e promoção segura. | Feature flag de notificações. | Desativar o fluxo e restaurar o digest anterior. |

### 4.4.2 Ambientes e promoção

- O ambiente de testes recebe a imagem construída pela integração contínua e executa testes de fumaça.
- A produção recebe o mesmo digest, sem recompilação, após aceite e aprovação.
- Feature flags permitem ativar ou desativar capacidades sem criar nova imagem.
- O rollback usa o digest anterior e permanece disponível até a aceitação operacional.
- O X-Request-Id e o correlationId propagam a correlação entre requisição, evento e registro de log.
- A versão promovida, a decisão e a evidência de fumaça são registradas na issue.

### 4.4.3 Critérios de encerramento do incremento

Uma sprint só pode ser encerrada quando:

- as histórias previstas possuem aceite e evidência;
- a Definição de Pronto de saída foi verificada;
- o pipeline registra o resultado da validação;
- a versão candidata foi testada no ambiente de testes;
- a promoção foi aprovada ou a decisão de não promover foi registrada;
- feature flags, rollback e runbook estão atualizados quando aplicável;
- Jira, documentação e métricas de processo foram atualizados;
- qualquer número futuro é separado entre valor-alvo e dado observado.

O detalhamento operacional está em [Backlog do produto](agile/backlog.md), e a decisão de promoção e rollback está alinhada à [Estrutura do Jira](jira/jira-estrutura.md).

## Mapa de rastreabilidade da rubrica

O mapa relaciona cada item solicitado ao arquivo e à localização que o evidenciam. A presença do item é uma proposta documental; não afirma execução ou aprovação.

| Código | Item da rubrica | Arquivo correspondente | Localização |
|---|---|---|---|
| RF-01 | Criação dos seis documentos do Tech Forge. | docs/03_tech_forge.md; docs/jira/jira-estrutura.md; docs/jira/jira-issues.md; docs/cynefin/cynefin.md; docs/agile/backlog.md; docs/agile/pm-canvas.md | Documentos completos. |
| RF-02 | Seções 4.1 a 4.4 do documento principal. | docs/03_tech_forge.md | Seções 4.1, 4.2, 4.3 e 4.4. |
| RF-03 | Dados do projeto Jira: nome, chave, tipo, visão e responsáveis por papel. | docs/jira/jira-estrutura.md | Seção 1. |
| RF-04 | Épicos para os cinco Bounded Contexts e um de infraestrutura, com descrição e fora de escopo. | docs/jira/jira-estrutura.md | Seção 2. |
| RF-05 | Tipos de issue Épico, História de usuário, Tarefa e Bug, com definição. | docs/jira/jira-estrutura.md | Seção 3. |
| RF-06 | Fluxo de trabalho (workflow): To Do → In Progress → In Review → Done, Blocked e Cancelled. | docs/jira/jira-estrutura.md | Seções 4.1 e 4.3. |
| RF-07 | Responsável por transição e regras de entrada e saída do board. | docs/jira/jira-estrutura.md | Seções 4.1 e 4.2. |
| RF-08 | Convenção de chave AGP-<EPICO>-<N>. | docs/jira/jira-estrutura.md | Seções 2.1 e 5. |
| RF-09 | Campos customizados Contexto, Componente, Sprint, Story Points e Risco. | docs/jira/jira-estrutura.md | Seção 6. |
| RF-10 | Labels do projeto. | docs/jira/jira-estrutura.md | Seção 7. |
| RF-11 | Prioridades das issues. | docs/jira/jira-estrutura.md | Seção 8. |
| RF-12 | Story Points como estimativa-alvo. | docs/jira/jira-estrutura.md | Seção 9.1. |
| RF-13 | Burndown e burnup. | docs/jira/jira-estrutura.md | Seções 9.2 e 9.3. |
| RF-14 | Filtros, painéis, board de sprint e board de fluxo. | docs/jira/jira-estrutura.md | Seção 10. |
| RF-15 | Ligação com branch AGP-123 e pipeline de CI/CD. | docs/jira/jira-estrutura.md | Seções 5 e 11. |
| RF-16 | Lista inicial com pelo menos 30 issues e colunas obrigatórias. | docs/jira/jira-issues.md | Seção 2. |
| RF-17 | Inclusão de épicos, histórias, tarefas e bugs. | docs/jira/jira-issues.md | Seção 2 e códigos RF-JI-01 a RF-JI-13. |
| RF-18 | Tarefas técnicas de cache e Pub/Sub. | docs/jira/jira-issues.md | AGP-INF-601 a AGP-INF-606. |
| RF-19 | Tarefas técnicas de Docker Compose e Nginx. | docs/jira/jira-issues.md | AGP-INF-607 e AGP-INF-608. |
| RF-20 | Tarefas técnicas de observabilidade e backup. | docs/jira/jira-issues.md | AGP-INF-609 e AGP-INF-610. |
| RF-21 | Bug de cache inconsistente após cancelamento. | docs/jira/jira-issues.md | AGP-AGD-701. |
| RF-22 | Bug de evento duplicado no Pub/Sub. | docs/jira/jira-issues.md | AGP-INF-702. |
| RF-23 | Bug de fumaça de implantação sem promoção. | docs/jira/jira-issues.md | AGP-INF-703. |
| RF-24 | Bloco de importação em lote via CSV. | docs/jira/jira-issues.md | Seção 3. |
| RF-25 | Classificação Cynefin dos domínios e decisões exigidas. | docs/cynefin/cynefin.md | Seção 2. |
| RF-26 | Estratégias de manejo de cada classe, inclusive Desordenado. | docs/cynefin/cynefin.md | Seções 1 e 3. |
| RF-27 | Relação com ADR-002, ADR-003 e ADR-006. | docs/cynefin/cynefin.md | Seção 4. |
| RF-28 | Decisões que ainda exigem experimento. | docs/cynefin/cynefin.md | Seção 5. |
| RF-29 | Quadro de acompanhamento com hipótese, experimento, prazo e critério, sempre como proposta. | docs/cynefin/cynefin.md | Seção 6. |
| RF-30 | Papéis e responsabilidades do Scrum. | docs/agile/backlog.md | Seção 2. |
| RF-31 | Backlog priorizado por MoSCoW, valor e risco. | docs/agile/backlog.md | Seções 3 e 4. |
| RF-32 | Quatro sprints de duas semanas com objetivo, histórias, pontos e aceite. | docs/agile/backlog.md | Seção 5. |
| RF-33 | Histórias Como ... quero ... para ... com Given/When/Then. | docs/agile/backlog.md | Seções 5.2 a 5.5. |
| RF-34 | Cerimônias de planejamento, daily, revisão e retrospectiva. | docs/agile/backlog.md | Seção 6. |
| RF-35 | Definição de Pronto de entrada e de saída. | docs/agile/backlog.md | Seção 7. |
| RF-36 | Métricas de velocity, burndown, lead time, cycle time e retrabalho como valor-alvo. | docs/agile/backlog.md | Seção 8. |
| RF-37 | Entrega incremental por sprint. | docs/agile/backlog.md | Seção 9.1. |
| RF-38 | Ambientes de teste e produção. | docs/agile/backlog.md | Seção 9.2. |
| RF-39 | Feature flags e rollback. | docs/agile/backlog.md | Seção 9.3. |
| RF-40 | Riscos do backlog com mitigação. | docs/agile/backlog.md | Seção 10. |
| RF-41 | PM Canvas com estratégia, objetivos, partes interessadas, riscos, escopo, progresso, pessoas, governança e decisões. | docs/agile/pm-canvas.md | Blocos 1 a 9. |
| RF-42 | Português do Brasil, papéis sem nomes reais e eventos canônicos exatos. | docs/03_tech_forge.md; docs/jira/jira-estrutura.md; docs/jira/jira-issues.md; docs/cynefin/cynefin.md; docs/agile/backlog.md; docs/agile/pm-canvas.md | Contexto e todo o conjunto. |
| RF-43 | Números quantitativos apresentados como valor-alvo e proposta, sem execução real. | docs/03_tech_forge.md; docs/jira/jira-estrutura.md; docs/jira/jira-issues.md; docs/cynefin/cynefin.md; docs/agile/backlog.md; docs/agile/pm-canvas.md | Notas iniciais e tabelas de estimativas e métricas. |

## Conclusão

O Tech Forge propõe uma operação de gestão coerente com a arquitetura do AgendaPay: o Jira organiza valor e rastreabilidade, o Cynefin orienta a resposta aos diferentes tipos de problema, o Scrum conduz os ciclos e a entrega incremental permite promover e reverter mudanças com controle. Todos os artefatos permanecem no estado de proposta e distinguem claramente planejamento de execução.


---

## Arquivo: docs > jira > jira-estrutura.md

# Estrutura do Projeto Jira — AgendaPay

> **Status:** proposta de configuração do projeto para o planejamento acadêmico.  
> **Natureza dos números:** quantidades, prazos, Story Points, escalas, percentuais, tempos e indicadores apresentados são **valores-alvo propostos** para o projeto; não representam execução, capacidade observada nem velocidade real.

## 1. Dados do projeto

| Campo | Configuração proposta |
|---|---|
| Nome | AgendaPay |
| Chave do projeto | AGP |
| Tipo | Scrum |
| Visão | Disponibilizar uma API REST que permita a clientes e profissionais consultar serviços, reservar horários e concluir pagamentos online, com rastreabilidade entre regras de domínio, código, testes, automação e documentação. |
| Produto | API REST para agendamento de serviços com pagamentos online |
| Arquitetura de referência | Monólito modular em Node.js + TypeScript + Express, com PostgreSQL, Redis, Nginx, Docker Compose e GitHub Actions |
| Modelo de entrega | Incrementos por sprint, promoção da mesma imagem entre ambientes e rollback versionado |
| Idioma de trabalho | Português do Brasil |
| Responsáveis | Atribuição por papel, sem nomes de pessoas |

### 1.1 Responsáveis por papel

| Papel | Responsabilidade no Jira |
|---|---|
| Product Owner | Define visão, prioridades, backlog do produto e critérios de aceitação; aprova histórias concluídas, cancelamentos e mudanças de escopo. |
| Scrum Master | Cuida do processo Scrum, remove impedimentos, apoia o uso do board e facilita revisões e retrospectivas. |
| Equipe de desenvolvimento | Refina issues, estima, implementa, testa, revisa, atualiza evidências e prepara a entrega incremental. |
| Backend | Implementa casos de uso, integrações, persistência, eventos e regras de autorização. |
| Frontend | Mantém a visão de produto e apoia a validação das jornadas; não implementa interface, pois o frontend está fora do escopo do projeto. |
| QA | Executa revisão, validação de aceite, regressão e verificação da Definição de Pronto. |
| DevOps | Mantém Docker Compose, Nginx, observabilidade, backup, pipeline, promoção e rollback. |

## 2. Épicos

A estrutura contém um épico para cada um dos cinco Bounded Contexts de domínio e um épico de infraestrutura. O épico de infraestrutura representa o núcleo técnico compartilhado e **não é um Bounded Context de domínio**.

| Épico | Contexto | Descrição | Fora de escopo |
|---|---|---|---|
| AGP-UP-1 | Usuários e Profissionais | Identidade, cadastro, autenticação, papéis CLIENT, PROFESSIONAL e ADMIN, refresh token rotativo, perfil profissional e projeções públicas. | Cobrança real, verificação externa de identidade e processamento de documentos pessoais. |
| AGP-CAT-2 | Catálogo de Serviços | Cadastro, consulta, ativação, desativação, preço, duração e categorias de serviços; projeções públicas consumidas pelo Agendamento. | Mercado de serviços, execução paralela de serviços, liquidação e repartição de valores. |
| AGP-AGD-3 | Agendamento | Disponibilidade, criação idempotente, consulta, listagem e cancelamento de reservas;registro imutável de preço e duração; controle de conflitos. | Algoritmos de otimização global de agenda e capacidade de múltiplos proprietários na mesma reserva. |
| AGP-PAG-4 | Pagamentos | Tentativa de pagamento, idempotência, gateway simulado, confirmação, falha, reembolso, estados intermediários e resiliência. | Processamento real de cartão, liquidação financeira, conciliação contábil e repasse a profissionais. |
| AGP-NOT-5 | Notificações | Preferências, templates, histórico, adaptadores simulados e consumo dos eventos de domínio relevantes. | Envio real de e-mail, SMS, notificação móvel ou qualquer comunicação externa. |
| AGP-INF-6 | Infraestrutura técnica | PostgreSQL, Redis, cache-aside, Pub/Sub, outbox, inbox, autenticação técnica, logs, métricas, Docker Compose, Nginx, GitHub Actions, backup e promoção. | Orquestração de alta disponibilidade, migração para microsserviços e novo provedor de mensageria. |

### 2.1 Regra de rastreabilidade dos épicos

- Todo item deve ter um dos cinco contextos de domínio no campo **Contexto**.
- Itens transversais usam o valor **Infraestrutura técnica**.
- O valor Infraestrutura técnica nunca deve ser apresentado como sexto Bounded Context.
- A chave lógica segue o padrão AGP-<EPICO>-<N>, em que EPICO é o código curto do épico e N é a sequência local.
- O Jira manterá também sua chave nativa, como AGP-123, usada pela automação e pelo nome do ramo GitHub.

## 3. Tipos de issue e definição

| Tipo | Definição | Uso no AgendaPay | Exemplo de chave lógica |
|---|---|---|---|
| Épico | Agrupador de valor e de domínio que contém histórias, tarefas e bugs. | Representa um Bounded Context ou a infraestrutura técnica. | AGP-AGD-3 |
| História de usuário | Incremento pequeno e verificável que entrega valor a um papel de usuário ou a uma capacidade operacional necessária. | Sempre é redigida como Como ... quero ... para ... e possui critérios de aceite. | AGP-AGD-301 |
| Tarefa | Trabalho técnico necessário para viabilizar, integrar, observar, automatizar ou documentar uma história. | Não precisa representar valor de usuário isoladamente; possui regra e critério de conclusão verificáveis. | AGP-INF-601 |
| Bug | Defeito ou comportamento divergente de uma regra, contrato, critério de aceite ou requisito de qualidade. | Deve reproduzir a condição esperada e a condição observada sem afirmar execução real antes da análise. | AGP-AGD-701 |

## 4. Fluxo de trabalho (workflow)

### 4.1 Transições

| Origem | Destino | Quem pode transicionar | Regra |
|---|---|---|---|
| To Do | In Progress | Membro da equipe de desenvolvimento | A issue foi iniciada, o escopo está claro e existe ramo de trabalho ou item de trabalho correspondente. |
| In Progress | In Review | Membro da equipe de desenvolvimento | A implementação está completa, os testes locais aplicáveis passaram e a issue foi vinculada à solicitação de integração. |
| In Review | Done | QA ou Product Owner | Os critérios de aceite e a Definição de Pronto foram verificados; a evidência foi anexada ou vinculada. |
| In Review | In Progress | QA, backend ou equipe de desenvolvimento | Uma revisão identificou correção ou evidência insuficiente; o motivo deve ser registrado. |
| In Progress | To Do | Membro da equipe de desenvolvimento | O trabalho foi devolvido ao backlog por repriorização, dependência ou recorte de escopo. |
| To Do ou In Progress | Blocked | Membro da equipe de desenvolvimento ou Scrum Master | Existe impedimento externo, dependência ou informação necessária; o motivo, o responsável pela remoção e a próxima ação são obrigatórios. |
| Blocked | To Do | Scrum Master | O impedimento foi removido antes de o trabalho começar. |
| Blocked | In Progress | Responsável pela execução da issue | O impedimento foi removido e a retomada está autorizada. |
| To Do, In Progress ou In Review | Cancelled | Product Owner | O item deixou de atender visão, prioridade ou escopo; o motivo e a decisão são registrados. |

### 4.2 Regras de entrada e saída do board

**Entrada no board:**

- a issue possui tipo, contexto, componente, resumo, responsável por papel, prioridade e critério de aceite;
- quando houver código, a issue referencia a branch AGP-123, a solicitação de integração e o pipeline correspondente;
- histórias de sprint atendem à Definição de Pronto de entrada;
- bugs possuem comportamento esperado, comportamento divergente e evidência de reprodução quando disponível;
- itens cancelados ou concluídos permanecem no histórico do board e não são apagados.

**Saída do board:**

- uma issue deixa o quadro ativo somente ao atingir Done após a validação dos critérios de aceite;
- Cancelled também encerra a issue, mas permanece identificável e auditável;
- Blocked não representa saída; a issue continua visível e recebe atualização do motivo;
- Done exige registro da evidência de validação e, para código, ligação com a versão ou solicitação de integração usada.

### 4.3 Estados de uma issue

| Estado | Significado | Saída esperada |
|---|---|---|
| To Do | Issue aceita e priorizada, ainda não iniciada. | In Progress, Blocked ou Cancelled. |
| In Progress | Trabalho em execução. | In Review, Blocked, To Do ou Cancelled. |
| In Review | Trabalho entregue para validação. | Done, In Progress ou Cancelled. |
| Blocked | Trabalho impedido por dependência, informação ou condição externa. | To Do ou In Progress após remoção do impedimento. |
| Done | Incremento validado e aceito. | Nenhuma; reabertura deve ser feita com nova issue de bug quando necessário. |
| Cancelled | Item retirado do escopo ou da prioridade com decisão registrada. | Nenhuma. |

## 5. Convenção de chaves e integração com GitHub

| Elemento | Convenção |
|---|---|
| Chave lógica da issue | AGP-<EPICO>-<N>, por exemplo AGP-AGD-301 |
| Chave nativa do Jira | AGP-123, gerada pelo Jira |
| Branch de funcionalidade | AGP-123-descricao-curta, quando a automação usar a chave nativa |
| Branch de correção | AGP-123-correcao-descricao-curta |
| Solicitação de integração | Deve citar AGP-123 e o código lógico AGP-<EPICO>-<N> |
| Vínculo | A issue guarda o identificador do commit, da solicitação de integração e da execução do pipeline |

O vínculo é bidirecional: a issue mostra a execução da automação e a solicitação de integração mostra a issue vinculada. A automação não deve mover uma issue para Done sem a validação prevista na Definição de Pronto.

## 6. Campos customizados

| Campo | Tipo | Valores ou regra | Uso |
|---|---|---|---|
| Contexto | Lista | Usuários e Profissionais; Catálogo de Serviços; Agendamento; Pagamentos; Notificações; Infraestrutura técnica | Preserva a fronteira de domínio e evita que infraestrutura seja tratada como contexto de negócio. |
| Componente | Lista | API; Autenticação; Banco de Dados; Cache; Mensageria; Infraestrutura; Observabilidade; Segurança; Qualidade | Direciona a responsabilidade técnica sem violar o contexto. |
| Sprint | Lista | Sprint 1, Sprint 2, Sprint 3 e Sprint 4, conforme planejamento | Controla a entrega incremental. |
| Story Points | Número | Escala Fibonacci adaptada: 1, 2, 3, 5, 8 e 13 | Estimativa relativa de complexidade, esforço e incerteza; nunca medida de velocidade real. |
| Risco | Lista | Baixo; Médio; Alto; Crítico | Orienta ordem, critérios de aceite, atenção da revisão e resposta a incidentes. |

Todos os valores de Story Points são **valores-alvo de planejamento e propostas**, não Story Points de uso.

## 7. Labels

| Label | Aplicação |
|---|---|
| backend | Trabalho no tempo de execução Node.js, TypeScript e Express |
| frontend | Necesidade de validação de produto sem implementação de interface no escopo |
| qa | Revisão, regressão, contrato ou aceite |
| devops | Docker Compose, Nginx, pipeline, ambientes e rollback |
| seguranca | JWT, autorização, LGPD, segredos e proteção de dados |
| dados | PostgreSQL, migrações, outbox, inbox e backup |
| cache | Cache-aside, TTL, invalidação e queda do Redis |
| eventos | Redis Pub/Sub, contratos, outbox, inbox e idempotência |
| pagamentos | Gateway simulado, idempotência, tempo-limite, repetição e interruptor de circuito |
| observabilidade | Registros de log, métricas, rastreamentos, alertas e SLO |
| documentacao | ADRs, documentação de API, runbook e decisões |
| backlog | Item ainda não refinado ou sem aceite estável |
| bloqueado | Impedimento ativo que exige ação externa ou decisão |
| incidente | Correção originada por falha operacional ou defeito conhecido |

## 8. Prioridades

| Prioridade | Significado | Diretriz de ordenação |
|---|---|---|
| Mais alta | Necessária para o objetivo da sprint ou bloqueia fluxo essencial. | Entra antes de itens de melhoria, respeitando dependências. |
| Alta | Entrega valor próximo ou reduz risco crítico. | Considerada logo após os itens de prioridade mais alta. |
| Média | Necessária para integração ou evolução sem bloquear o objetivo corrente. | Programada conforme valor e risco. |
| Baixa | Melhoria, documentação não crítica ou ajuste sem urgência. | Entra quando houver capacidade compatível. |
| Mais baixa | Ideia ou item de exploração ainda sem valor validado. | Mantido no backlog e revisado periodicamente. |

A ordem final do backlog também considera dependências, risco de segurança e capacidade da sprint; a prioridade sozinha não determina a sequência.

## 9. Story Points, burndown e burnup

### 9.1 Escala de estimativa

| Valor de Story Points | Interpretação proposta |
|---:|---|
| 1 | Alteração pequena, local e de baixa incerteza. |
| 2 | Alteração pequena com uma integração ou verificação adicional. |
| 3 | Mudança moderada em um contexto, com alternativas de implementação. |
| 5 | Mudança que envolve regra, persistência ou integração relevante. |
| 8 | Mudança distribuída entre casos de uso, adaptadores e validações. |
| 13 | Épico técnico ou história com incerteza que exige descoberta previa. |

A escala é uma proposta de planejamento. A soma de pontos de uma sprint é uma **estimativa-alvo**, e a velocidade só será calculada após ciclos concluídos; este documento não registra velocidade observada.

### 9.2 Burndown

O burndown será calculado por sprint e mostrará:

- pontos totais da sprint, como valor-alvo planejado;
- pontos concluídos, conforme histórias e tarefas efetivamente validadas;
- pontos remanescentes;
- variação esperada da linha de referência;
- impedimentos e itens movidos para outra sprint.

### 9.3 Burnup

O burnup será calculado por sprint e mostrará:

- escopo total planejado;
- escopo concluído;
- trabalho acrescentado por repriorização;
- trabalho removido;
- estabilidade do escopo ao longo do ciclo.

Toda linha histórica será rotulada como resultado observado somente depois que a sprint for encerrada e validada. Até lá, os gráficos exibem somente estimativas-alvo.

## 10. Filtros, painéis e boards

### 10.1 Filtros reutilizáveis

| Filtro | Critério |
|---|---|
| Sprint atual | Campo Sprint igual à sprint ativa. |
| Contexto de domínio | Campo Contexto selecionado. |
| Risco elevado | Campo Risco em Alto ou Crítico. |
| Aguardando validação | Estado igual a In Review. |
| Impedimentos | Estado igual a Blocked. |
| Alta prioridade | Prioridade igual a Mais alta ou Alta. |
| Pipeline em andamento | Issue com execução de CI/CD vinculada e não encerrada. |
| Risco de entrega | Itens em Blocked ou com dependência aberta em itens de prioridade mais alta. |

### 10.2 Painéis propostos

| Painel | Visão | Atualização |
|---|---|---|
| Saúde do produto | Distribuição por contexto, estado, prioridade e risco. | A cada ciclo ou mudança relevante. |
| Fluxo de trabalho | Itens em cada transição, bloqueados e em revisão. | Diariamente durante a sprint. |
| Capacidade planejada | Story Points por contexto e comparação com o escopo-alvo da sprint. | No planejamento e na revisão. |
| Qualidade | Bugs por severidade, origem e tempo-alvo de permanência no board. | No fechamento da sprint. |
| Entrega contínua | Issues ligadas a branches, solicitações de integração, falhas e promoções. | A cada execução de pipeline. |
| Riscos e dependências | Dependências que podem afetar o objetivo da sprint. | Na daily e na revisão. |

### 10.3 Boards

| Board | Finalidade | Colunas ou agrupamentos |
|---|---|---|
| Board de sprint | Planejar e acompanhar o incremento da sprint. | To Do, In Progress, In Review, Done; Blocked e Cancelled tratados como filtros de exceção. |
| Board de fluxo | Visualizar trabalho em todos os estados e dependências. | faixas horizontais por Contexto; colunas por fluxo de trabalho; filtro por responsável por papel. |

O board de sprint é usado na daily e na Revisão da sprint. O board de fluxo é usado pelo Product Owner e pelo Scrum Master para visualizar o backlog, impedimentos e riscos sem alterar o escopo da sprint.

## 11. Ligação com o pipeline de CI/CD

A issue será vinculada aos seguintes marcos:

| Marco | Evidência esperada |
|---|---|
| Verificação | Resultado da análise de estilo e da verificação de tipos. |
| Testes | Resultado dos testes unitários, de integração, arquitetura e contrato de evento. |
| Imagem | Identificador imutável da imagem construído a partir do commit vinculado. |
| Testes de ambiente | Resultado do provisionamento e dos testes de fumaça no ambiente de testes. |
| Produção | Versão promovida e resultado da verificação de saúde. |
| Rollback | Motivo, digest anterior e resultado da restauração, quando aplicável. |

Regras propostas:

- a branch deve seguir AGP-123-descricao-curta;
- o nome da solicitação de integração deve incluir a chave nativa e o código lógico;
- o pipeline registra SHA, ambiente, resultado e vínculo com a issue;
- o teste de fumaça sem promoção não encerra a entrega como Done;
- falha de pipeline mantém a issue em In Progress ou a retorna de In Review;
- a promoção bem-sucedida só é registrada após o teste de fumaça previsto na estratégia de implantação.

## 12. Governança mínima

- O Product Owner é responsável pela ordem do backlog do produto.
- A equipe é responsável pela estimativa e pelo sequenciamento técnico.
- O Scrum Master protege o processo e remove impedimentos, sem tomar decisões de prioridade.
- QA bloqueia a transição para Done quando os critérios de aceite ou a Definição de Pronto não estiverem atendidos.
- Toda alteração de escopo é registrada na issue e refletida no backlog.
- Toda issue encerrada permanece disponível para auditoria.
- Nenhum resultado quantitativo deve ser apresentado como observado antes da coleta da evidência correspondente.


---

## Arquivo: docs > jira > jira-issues.md

# Lista Inicial de Issues do Jira — AgendaPay

> **Status:** backlog inicial proposto para o projeto AgendaPay; nenhuma issue foi executada.  
> **Natureza dos números:** a quantidade de issues, os Story Points, os prazos de sprint e os limiares são **valores-alvo propostos**. A lista não representa trabalho realizado, capacidade real ou execução observada.

## 1. Convenções

- Chave lógica: AGP-<EPICO>-<N>.
- Tipos: Épico, História de usuário, Tarefa e Bug.
- Status inicial de todas as issues: To Do.
- Pontos dos épicos: não se aplicam; pontos de histórias, tarefas e bugs são estimativas-alvo.
- Responsáveis são registrados apenas por papel.
- Os cinco eventos canônicos são usados exatamente como: agendamento.criado, agendamento.cancelado, pagamento.confirmado, pagamento.falhou e pagamento.reembolsado.
- O épico de infraestrutura representa o núcleo técnico compartilhado e não um Bounded Context de domínio.

### 1.1 Códigos de vínculo com a rubrica

| Código | Item da rubrica atendido pela issue ou pelo conjunto |
|---|---|
| RF-JI-01 | Épicos para os cinco Bounded Contexts e um épico de infraestrutura. |
| RF-JI-02 | Histórias de usuário no formato Como ... quero ... para ... . |
| RF-JI-03 | Tarefa técnica de cache-aside e invalidação. |
| RF-JI-04 | Tarefas técnicas de Pub/Sub, outbox, inbox e idempotência. |
| RF-JI-05 | Tarefa técnica de Docker Compose. |
| RF-JI-06 | Tarefa técnica de Nginx. |
| RF-JI-07 | Tarefa técnica de observabilidade. |
| RF-JI-08 | Tarefa técnica de backup e restauração. |
| RF-JI-09 | Bug conhecido de cache inconsistente após cancelamento. |
| RF-JI-10 | Bug conhecido de evento duplicado no Pub/Sub. |
| RF-JI-11 | Bug conhecido de fumaça de implantação sem promoção. |
| RF-JI-12 | Importação em lote por CSV. |
| RF-JI-13 | Rastreabilidade entre issue, regra, aceite e arquivo de planejamento. |

## 2. Lista inicial de issues

A lista inicial proposta contém 40 issues; essa quantidade é um **valor-alvo de planejamento**. Todas começam em To Do.

| Chave | Tipo | Épico | Resumo | História ou regra | Prioridade | Responsável (papel) | Status inicial | Pontos valor-alvo | Critério de aceite resumido | Vínculo com a rubrica |
|---|---|---|---|---|---|---|---|---:|---|---|
| AGP-UP-1 | Épico | Usuários e Profissionais | Identidade, acesso e perfil profissional | Organiza cadastro, autenticação, papéis CLIENT, PROFESSIONAL e ADMIN, refresh token rotativo e perfil profissional. | Mais alta | Product Owner | To Do | — | Os filhos do épico preservam a fronteira do contexto e cobrem identidade e perfil. | RF-JI-01, RF-JI-13 |
| AGP-CAT-2 | Épico | Catálogo de Serviços | Serviços, preços, duração e estado | Organiza cadastro, consulta, ativação, desativação e projeções públicas do catálogo. | Mais alta | Product Owner | To Do | — | O épico entrega o catálogo consumido pelo Agendamento sem importar sua implementação interna. | RF-JI-01, RF-JI-13 |
| AGP-AGD-3 | Épico | Agendamento | Disponibilidade, reservas e cancelamento | Organiza cálculo de disponibilidade, criação idempotente, consulta, listagem e cancelamento. | Mais alta | Product Owner | To Do | — | O épico mantém as invariantes de agenda e o registro imutável de preço e duração. | RF-JI-01, RF-JI-13 |
| AGP-PAG-4 | Épico | Pagamentos | Tentativas, resultado e reembolso | Organiza gateway simulado, idempotência, estados intermediários, confirmação, falha e reembolso. | Mais alta | Product Owner | To Do | — | O épico preserva a unicidade do pagamento ativo e a rastreabilidade dos eventos canônicos. | RF-JI-01, RF-JI-13 |
| AGP-NOT-5 | Épico | Notificações | Preferências e comunicações simuladas | Organiza modelos de mensagem, preferências, histórico e adaptadores simulados para os eventos canônicos. | Alta | Product Owner | To Do | — | O épico não envia mensagens reais e não publica comandos de retorno. | RF-JI-01, RF-JI-13 |
| AGP-INF-6 | Épico | Infraestrutura técnica | Execução, entrega e núcleo técnico compartilhado | Organiza PostgreSQL, Redis, Docker Compose, Nginx, observabilidade, backup, pipeline, promoção e rollback; não é Bounded Context. | Mais alta | Equipe de desenvolvimento | To Do | — | O épico é identificado como infraestrutura técnica em todos os campos Contexto. | RF-JI-01, RF-JI-13 |
| AGP-UP-101 | História de usuário | Usuários e Profissionais | Cadastrar, entrar e aplicar papel | Como cliente quero me cadastrar e entrar para acessar a API com o papel CLIENT. | Mais alta | Backend | To Do | 5 | Credencial é protegida; e-mail duplicado é rejeitado; papel e X-Request-Id são rastreáveis. | RF-JI-02 |
| AGP-UP-102 | História de usuário | Usuários e Profissionais | Renovar acesso com refresh token rotativo | Como cliente quero renovar meu acesso para continuar usando a API sem novo login. | Mais alta | Backend | To Do | 3 | A renovação invalida o refresh token anterior e rejeita reutilização indevida. | RF-JI-02 |
| AGP-UP-103 | História de usuário | Usuários e Profissionais | Consultar e manter perfil profissional | Como profissional quero manter meu perfil público para ser encontrado por clientes. | Alta | Backend | To Do | 5 | O perfil só expõe campos públicos e sua alteração fica vinculada ao usuário autenticado. | RF-JI-02 |
| AGP-CAT-201 | História de usuário | Catálogo de Serviços | Consultar catálogo de serviços | Como cliente quero consultar serviços ativos para escolher o que deseja agendar. | Mais alta | Backend | To Do | 5 | A rota /api/v1/services retorna JSON público e respeita paginação e filtros documentados. | RF-JI-02 |
| AGP-CAT-202 | História de usuário | Catálogo de Serviços | Manter serviço, preço e duração | Como ADMIN quero manter preço, duração e estado do serviço para que o catálogo seja consistente. | Alta | Backend | To Do | 5 | Somente ADMIN altera o catálogo; preço fica em centavos; duração e estado são validados. | RF-JI-02 |
| AGP-AGD-301 | História de usuário | Agendamento | Consultar disponibilidade | Como cliente quero consultar horários disponíveis para selecionar um intervalo livre. | Mais alta | Backend | To Do | 5 | A consulta considera serviço, profissional e reservas existentes; horários são exibidos em UTC. | RF-JI-02 |
| AGP-AGD-302 | História de usuário | Agendamento | Criar agendamento idempotente | Como cliente quero criar um agendamento para reservar o horário escolhido. | Mais alta | Backend | To Do | 8 | Idempotency-Key impede duplicidade; conflito é rejeitado; reserva e outbox são gravadas na mesma transação. | RF-JI-02 |
| AGP-AGD-303 | História de usuário | Agendamento | Listar e consultar agendamentos | Como cliente quero listar meus agendamentos para acompanhar minhas reservas. | Alta | Backend | To Do | 5 | CLIENT acessa apenas reservas próprias; PROFESSIONAL acessa apenas a própria agenda. | RF-JI-02 |
| AGP-AGD-304 | História de usuário | Agendamento | Cancelar agendamento | Como cliente quero cancelar um agendamento para liberar o horário quando necessário. | Alta | Backend | To Do | 5 | O cancelamento respeita elegibilidade, libera a disponibilidade e publica agendamento.cancelado. | RF-JI-02 |
| AGP-PAG-401 | História de usuário | Pagamentos | Iniciar tentativa de pagamento | Como cliente quero iniciar o pagamento da reserva para concluir meu agendamento. | Mais alta | Backend | To Do | 8 | agendamento.criado inicia uma única tentativa; POST de pagamento retoma, não duplica. | RF-JI-02 |
| AGP-PAG-402 | História de usuário | Pagamentos | Confirmar pagamento | Como cliente quero receber a confirmação do pagamento para saber que a reserva foi paga. | Mais alta | Backend | To Do | 8 | pagamento.confirmado atualiza o agendamento uma única vez e registra o valor e a referência do provedor. | RF-JI-02 |
| AGP-PAG-403 | História de usuário | Pagamentos | Tratar falha transitória e recusa | Como cliente quero uma orientação estável após falha de pagamento para decidir se devo tentar novamente. | Alta | Backend | To Do | 8 | Falha transitória respeita o tempo-limite e repetições valor-alvo; recusa não é repetida; pagamento.falhou é publicado. | RF-JI-02 |
| AGP-PAG-404 | História de usuário | Pagamentos | Reembolsar cancelamento elegível | Como cliente quero receber o reembolso de um cancelamento elegível para recuperar o valor. | Alta | Backend | To Do | 5 | agendamento.cancelado gera uma solicitação; pagamento.reembolsado encerra o ajuste uma única vez. | RF-JI-02 |
| AGP-NOT-501 | História de usuário | Notificações | Gerar notificação simulada por evento | Como participante quero receber uma confirmação simulada para acompanhar reserva e pagamento. | Alta | Backend | To Do | 5 | Os cinco eventos canônicos são consumidos; o adaptador registra sem dado sensível e com deduplicação. | RF-JI-02 |
| AGP-NOT-502 | História de usuário | Notificações | Preferir e consultar notificações | Como participante quero consultar preferências e histórico para saber quais avisos posso receber. | Média | Backend | To Do | 5 | Preferência e histórico são limitados ao usuário e registram apenas o mínimo necessário. | RF-JI-02 |
| AGP-INF-601 | Tarefa | Infraestrutura técnica | Implementar cache-aside do catálogo | Regra: leituras de catálogo consultam Redis antes do PostgreSQL e usam a leitura alternativa quando o cache falhar. | Alta | Backend | To Do | 5 | Chaves têm contexto e versão; toda entrada tem TTL valor-alvo; cache nunca decide autorização ou pagamento. | RF-JI-03 |
| AGP-INF-602 | Tarefa | Infraestrutura técnica | Invalidar cache em alterações | Regra: alterar serviço, agenda ou agendamento invalida as chaves com namespace afetadas. | Alta | Backend | To Do | 3 | Invalidação é explícita, idempotente e registrada; leitura posterior não expõe dado antigo. | RF-JI-03 |
| AGP-INF-603 | Tarefa | Infraestrutura técnica | Gravar outbox transacional | Regra: o fato de domínio e o registro de outbox são gravados na mesma transação PostgreSQL. | Mais alta | Backend | To Do | 5 | Falha da transação não deixa evento pendente; evento contém eventId, correlationId e conteúdo mínimo. | RF-JI-04 |
| AGP-INF-604 | Tarefa | Infraestrutura técnica | Registrar inbox e deduplicar consumo | Regra: cada consumidor grava o eventId processado e ignora repetição sem repetir efeito de negócio. | Mais alta | Backend | To Do | 5 | Inbox pertence ao consumidor; reprocessamento é seguro; duplicidade é observável. | RF-JI-04 |
| AGP-INF-605 | Tarefa | Infraestrutura técnica | Publicar e consumir eventos no Pub/Sub | Regra: Redis Pub/Sub transporta somente os cinco eventos canônicos com versionamento de esquema. | Mais alta | Backend | To Do | 8 | Canais correspondem aos eventos; schemaVersion é preservado; publicação não é tratada como confirmação de consumo. | RF-JI-04 |
| AGP-INF-606 | Tarefa | Infraestrutura técnica | Reconciliar eventos sem confirmação | Regra: a reconciliação compara outbox e as caixas de entrada inbox e republica evento pendente dentro dos limites valor-alvo. | Alta | Backend | To Do | 5 | Republicação é limitada, registrada e segura para consumidores idempotentes. | RF-JI-04 |
| AGP-INF-607 | Tarefa | Infraestrutura técnica | Montar Docker Compose local | Regra: Docker Compose sobe API, PostgreSQL, Redis e Nginx com verificações de saúde e sem etiqueta flutuante. | Mais alta | DevOps | To Do | 5 | Um comando proposto sobe o conjunto; dependências iniciam na ordem; volume do PostgreSQL é preservado. | RF-JI-05 |
| AGP-INF-608 | Tarefa | Infraestrutura técnica | Configurar Nginx como proxy reverso | Regra: Nginx encaminha /api/v1 à API, oferece verificação externa e protege detalhes de infraestrutura. | Alta | DevOps | To Do | 3 | Proxy encaminha JSON e cabeçalhos; X-Request-Id é propagado; erro interno não é exposto. | RF-JI-06 |
| AGP-INF-609 | Tarefa | Infraestrutura técnica | Implementar observabilidade e correlação | Regra: cada operação relevante gera registro estruturado, métrica de baixa cardinalidade e rastreamento correlacionado. | Mais alta | DevOps | To Do | 5 | Registros de log contêm requestId, correlationId e eventId quando aplicável; nenhum segredo ou dado sensível aparece. | RF-JI-07 |
| AGP-INF-610 | Tarefa | Infraestrutura técnica | Planejar backup e restauração | Regra: o backup do PostgreSQL é periódico, protegido e tem restauração testável conforme runbook. | Alta | DevOps | To Do | 5 | Artefato do backup é identificado; restauração cobre RPO e RTO como valores-alvo; procedimento é documentado. | RF-JI-08 |
| AGP-INF-611 | Tarefa | Infraestrutura técnica | Configurar pipeline de CI/CD | Regra: o GitHub Actions verifica tipos e testes, constrói imagem por SHA e promove o mesmo digest. | Mais alta | DevOps | To Do | 8 | Falha bloqueia promoção; imagem não usa etiqueta mutável; segredo não aparece no registro. | RF-JI-05, RF-JI-11 |
| AGP-INF-612 | Tarefa | Infraestrutura técnica | Executar fumaça antes da promoção | Regra: o teste de fumaça do ambiente de testes é pré-condição para promover a imagem candidata. | Mais alta | DevOps | To Do | 5 | Fumaça aprovada move a versão pendente para válida; fumaça com falha impede promoção e mantém rollback. | RF-JI-11 |
| AGP-INF-613 | Tarefa | Infraestrutura técnica | Definir feature flags e rollback | Regra: capacidade nova pode ser ativada ou desativada sem recompilar e a versão anterior fica disponível. | Alta | DevOps | To Do | 3 | Flag tem responsável e estado; rollback usa digest anterior; desativação não remove evidência de auditoria. | RF-JI-11 |
| AGP-INF-614 | Tarefa | Infraestrutura técnica | Revisar LGPD e retenção | Regra: cada classe de dado possui finalidade, base legal, prazo-alvo de retenção e eliminação. | Alta | Product Owner | To Do | 5 | Registros de log, eventos e persistência são revisados; dados não necessários são eliminados ou anonimizados. | RF-JI-07, RF-JI-13 |
| AGP-INF-615 | Tarefa | Infraestrutura técnica | Atualizar documentação e contratos | Regra: alteração de API ou evento atualiza OpenAPI, ADR, runbook e Jira antes do aceite. | Média | Equipe de desenvolvimento | To Do | 5 | Documentos usam português do Brasil; eventos mantêm nomes canônicos; links de rastreabilidade funcionam. | RF-JI-13 |
| AGP-AGD-701 | Bug | Agendamento | Cache inconsistente após cancelamento | Regra esperada: cancelar um agendamento invalida a disponibilidade e a leitura seguinte não oferece o intervalo antigo. | Mais alta | Backend | To Do | 3 | Reprodução controlada, causa identificada, invalidação corrigida e teste de regressão vinculado. | RF-JI-09 |
| AGP-INF-702 | Bug | Infraestrutura técnica | Evento duplicado no Pub/Sub | Regra esperada: a republicação do mesmo eventId não repete cobrança, reserva ou notificação. | Mais alta | Backend | To Do | 5 | Deduplicação por inbox funciona; duplicidade é registrada; teste impede efeito duplicado. | RF-JI-10 |
| AGP-INF-703 | Bug | Infraestrutura técnica | Fumaça de implantação sem promoção | Regra esperada: uma fumaça aprovada promove a versão candidata e uma fumaça com falha mantém a versão anterior. | Mais alta | DevOps | To Do | 5 | Ordem entre fumaça e promoção é corrigida; estado da imagem é coerente; rollback permanece disponível. | RF-JI-11 |
| AGP-PAG-704 | Bug | Pagamentos | Resposta ambígua do gateway gera repetição | Regra esperada: resposta ambígua não cria segunda cobrança e retoma a tentativa pela mesma chave idempotente. | Alta | Backend | To Do | 5 | Estado intermediário impede duplicidade; repetição valor-alvo respeita o orçamento; bug tem teste de regressão. | RF-JI-02, RF-JI-13 |

## 3. Bloco de importação em lote por CSV

O bloco abaixo é uma proposta de CSV para importação no Jira. Os valores de Pontos são estimativas-alvo; a importação não representa execução nem configuração já concluída.

~~~csv
"Chave","Tipo","Épico","Resumo","História ou regra","Prioridade","Responsável","Status","Pontos","Contexto","Componente","Sprint","Risco","Labels","Critério de aceite","Vínculo com a rubrica"
"AGP-UP-1","Épico","Usuários e Profissionais","Identidade, acesso e perfil profissional","Organiza cadastro, autenticação, papéis CLIENT, PROFESSIONAL e ADMIN, refresh token rotativo e perfil profissional.","Mais alta","Product Owner","To Do","","Usuários e Profissionais","API","","Alto","backend;seguranca","Os filhos do épico preservam a fronteira do contexto e cobrem identidade e perfil.","RF-JI-01;RF-JI-13"
"AGP-CAT-2","Épico","Catálogo de Serviços","Serviços, preços, duração e estado","Organiza cadastro, consulta, ativação, desativação e projeções públicas do catálogo.","Mais alta","Product Owner","To Do","","Catálogo de Serviços","API","","Alto","backend;dados","O épico entrega o catálogo consumido pelo Agendamento sem importar sua implementação interna.","RF-JI-01;RF-JI-13"
"AGP-AGD-3","Épico","Agendamento","Disponibilidade, reservas e cancelamento","Organiza cálculo de disponibilidade, criação idempotente, consulta, listagem e cancelamento.","Mais alta","Product Owner","To Do","","Agendamento","API","","Crítico","backend;dados","O épico mantém as invariantes de agenda e o registro imutável de preço e duração.","RF-JI-01;RF-JI-13"
"AGP-PAG-4","Épico","Pagamentos","Tentativas, resultado e reembolso","Organiza gateway simulado, idempotência, estados intermediários, confirmação, falha e reembolso.","Mais alta","Product Owner","To Do","","Pagamentos","API","","Crítico","backend;pagamentos","O épico preserva a unicidade do pagamento ativo e a rastreabilidade dos eventos canônicos.","RF-JI-01;RF-JI-13"
"AGP-NOT-5","Épico","Notificações","Preferências e comunicações simuladas","Organiza modelos de mensagem, preferências, histórico e adaptadores simulados para os eventos canônicos.","Alta","Product Owner","To Do","","Notificações","API","","Médio","backend;notificacoes","O épico não envia mensagens reais e não publica comandos de retorno.","RF-JI-01;RF-JI-13"
"AGP-INF-6","Épico","Infraestrutura técnica","Execução, entrega e núcleo técnico compartilhado","Organiza PostgreSQL, Redis, Docker Compose, Nginx, observabilidade, backup, pipeline, promoção e rollback; não é Bounded Context.","Mais alta","Equipe de desenvolvimento","To Do","","Infraestrutura técnica","Infraestrutura","","Alto","devops;infraestrutura","O épico é identificado como infraestrutura técnica em todos os campos Contexto.","RF-JI-01;RF-JI-13"
"AGP-UP-101","História de usuário","Usuários e Profissionais","Cadastrar, entrar e aplicar papel","Como cliente quero me cadastrar e entrar para acessar a API com o papel CLIENT.","Mais alta","Backend","To Do","5","Usuários e Profissionais","Autenticação","Sprint 1","Alto","backend;seguranca","Credencial é protegida; e-mail duplicado é rejeitado; papel e X-Request-Id são rastreáveis.","RF-JI-02"
"AGP-UP-102","História de usuário","Usuários e Profissionais","Renovar acesso com refresh token rotativo","Como cliente quero renovar meu acesso para continuar usando a API sem novo login.","Mais alta","Backend","To Do","3","Usuários e Profissionais","Autenticação","Sprint 1","Alto","backend;seguranca","A renovação invalida o refresh token anterior e rejeita reutilização indevida.","RF-JI-02"
"AGP-UP-103","História de usuário","Usuários e Profissionais","Consultar e manter perfil profissional","Como profissional quero manter meu perfil público para ser encontrado por clientes.","Alta","Backend","To Do","5","Usuários e Profissionais","API","Sprint 1","Médio","backend","O perfil só expõe campos públicos e sua alteração fica vinculada ao usuário autenticado.","RF-JI-02"
"AGP-CAT-201","História de usuário","Catálogo de Serviços","Consultar catálogo de serviços","Como cliente quero consultar serviços ativos para escolher o que deseja agendar.","Mais alta","Backend","To Do","5","Catálogo de Serviços","API","Sprint 1","Médio","backend;cache","A rota /api/v1/services retorna JSON público e respeita paginação e filtros documentados.","RF-JI-02"
"AGP-CAT-202","História de usuário","Catálogo de Serviços","Manter serviço, preço e duração","Como ADMIN quero manter preço, duração e estado do serviço para que o catálogo seja consistente.","Alta","Backend","To Do","5","Catálogo de Serviços","API","Sprint 1","Médio","backend;dados","Somente ADMIN altera o catálogo; preço fica em centavos; duração e estado são validados.","RF-JI-02"
"AGP-AGD-301","História de usuário","Agendamento","Consultar disponibilidade","Como cliente quero consultar horários disponíveis para selecionar um intervalo livre.","Mais alta","Backend","To Do","5","Agendamento","API","Sprint 2","Alto","backend;dados;cache","A consulta considera serviço, profissional e reservas existentes; horários são exibidos em UTC.","RF-JI-02"
"AGP-AGD-302","História de usuário","Agendamento","Criar agendamento idempotente","Como cliente quero criar um agendamento para reservar o horário escolhido.","Mais alta","Backend","To Do","8","Agendamento","API","Sprint 2","Crítico","backend;dados;eventos","Idempotency-Key impede duplicidade; conflito é rejeitado; reserva e outbox são gravadas na mesma transação.","RF-JI-02"
"AGP-AGD-303","História de usuário","Agendamento","Listar e consultar agendamentos","Como cliente quero listar meus agendamentos para acompanhar minhas reservas.","Alta","Backend","To Do","5","Agendamento","API","Sprint 2","Médio","backend","CLIENT acessa apenas reservas próprias; PROFESSIONAL acessa apenas a própria agenda.","RF-JI-02"
"AGP-AGD-304","História de usuário","Agendamento","Cancelar agendamento","Como cliente quero cancelar um agendamento para liberar o horário quando necessário.","Alta","Backend","To Do","5","Agendamento","API","Sprint 3","Alto","backend;dados;eventos","O cancelamento respeita elegibilidade, libera a disponibilidade e publica agendamento.cancelado.","RF-JI-02"
"AGP-PAG-401","História de usuário","Pagamentos","Iniciar tentativa de pagamento","Como cliente quero iniciar o pagamento da reserva para concluir meu agendamento.","Mais alta","Backend","To Do","8","Pagamentos","API","Sprint 3","Crítico","backend;pagamentos;eventos","agendamento.criado inicia uma única tentativa; POST de pagamento retoma, não duplica.","RF-JI-02"
"AGP-PAG-402","História de usuário","Pagamentos","Confirmar pagamento","Como cliente quero receber a confirmação do pagamento para saber que a reserva foi paga.","Mais alta","Backend","To Do","8","Pagamentos","API","Sprint 3","Crítico","backend;pagamentos;eventos","pagamento.confirmado atualiza o agendamento uma única vez e registra o valor e a referência do provedor.","RF-JI-02"
"AGP-PAG-403","História de usuário","Pagamentos","Tratar falha transitória e recusa","Como cliente quero uma orientação estável após falha de pagamento para decidir se devo tentar novamente.","Alta","Backend","To Do","8","Pagamentos","API","Sprint 3","Alto","backend;pagamentos;eventos","Falha transitória respeita o tempo-limite e repetições valor-alvo; recusa não é repetida; pagamento.falhou é publicado.","RF-JI-02"
"AGP-PAG-404","História de usuário","Pagamentos","Reembolsar cancelamento elegível","Como cliente quero receber o reembolso de um cancelamento elegível para recuperar o valor.","Alta","Backend","To Do","5","Pagamentos","API","Sprint 3","Crítico","backend;pagamentos;eventos","agendamento.cancelado gera uma solicitação; pagamento.reembolsado encerra o ajuste uma única vez.","RF-JI-02"
"AGP-NOT-501","História de usuário","Notificações","Gerar notificação simulada por evento","Como participante quero receber uma confirmação simulada para acompanhar reserva e pagamento.","Alta","Backend","To Do","5","Notificações","Mensageria","Sprint 4","Médio","backend;eventos;notificacoes","Os cinco eventos canônicos são consumidos; o adaptador registra sem dado sensível e com deduplicação.","RF-JI-02"
"AGP-NOT-502","História de usuário","Notificações","Preferir e consultar notificações","Como participante quero consultar preferências e histórico para saber quais avisos posso receber.","Média","Backend","To Do","5","Notificações","API","Sprint 4","Médio","backend","Preferência e histórico são limitados ao usuário e registram apenas o mínimo necessário.","RF-JI-02"
"AGP-INF-601","Tarefa","Infraestrutura técnica","Implementar cache-aside do catálogo","Regra: leituras de catálogo consultam Redis antes do PostgreSQL e usam a leitura alternativa quando o cache falhar.","Alta","Backend","To Do","5","Infraestrutura técnica","Cache","Sprint 1","Alto","backend;cache","Chaves têm contexto e versão; toda entrada tem TTL valor-alvo; cache nunca decide autorização ou pagamento.","RF-JI-03"
"AGP-INF-602","Tarefa","Infraestrutura técnica","Invalidar cache em alterações","Regra: alterar serviço, agenda ou agendamento invalida as chaves com namespace afetadas.","Alta","Backend","To Do","3","Infraestrutura técnica","Cache","Sprint 2","Alto","backend;cache","Invalidação é explícita, idempotente e registrada; leitura posterior não expõe dado antigo.","RF-JI-03"
"AGP-INF-603","Tarefa","Infraestrutura técnica","Gravar outbox transacional","Regra: o fato de domínio e o registro de outbox são gravados na mesma transação PostgreSQL.","Mais alta","Backend","To Do","5","Infraestrutura técnica","Mensageria","Sprint 2","Crítico","backend;dados;eventos","Falha da transação não deixa evento pendente; evento contém eventId, correlationId e conteúdo mínimo.","RF-JI-04"
"AGP-INF-604","Tarefa","Infraestrutura técnica","Registrar inbox e deduplicar consumo","Regra: cada consumidor grava o eventId processado e ignora repetição sem repetir efeito de negócio.","Mais alta","Backend","To Do","5","Infraestrutura técnica","Mensageria","Sprint 2","Crítico","backend;dados;eventos","Inbox pertence ao consumidor; reprocessamento é seguro; duplicidade é observável.","RF-JI-04"
"AGP-INF-605","Tarefa","Infraestrutura técnica","Publicar e consumir eventos no Pub/Sub","Regra: Redis Pub/Sub transporta somente os cinco eventos canônicos com versionamento de esquema.","Mais alta","Backend","To Do","8","Infraestrutura técnica","Mensageria","Sprint 2","Crítico","backend;eventos","Canais correspondem aos eventos; schemaVersion é preservado; publicação não é tratada como confirmação de consumo.","RF-JI-04"
"AGP-INF-606","Tarefa","Infraestrutura técnica","Reconciliar eventos sem confirmação","Regra: a reconciliação compara outbox e as caixas de entrada inbox e republica evento pendente dentro dos limites valor-alvo.","Alta","Backend","To Do","5","Infraestrutura técnica","Mensageria","Sprint 3","Alto","backend;eventos;observabilidade","Republicação é limitada, registrada e segura para consumidores idempotentes.","RF-JI-04"
"AGP-INF-607","Tarefa","Infraestrutura técnica","Montar Docker Compose local","Regra: Docker Compose sobe API, PostgreSQL, Redis e Nginx com verificações de saúde e sem etiqueta flutuante.","Mais alta","DevOps","To Do","5","Infraestrutura técnica","Infraestrutura","Sprint 1","Alto","devops;infraestrutura","Um comando proposto sobe o conjunto; dependências iniciam na ordem; volume do PostgreSQL é preservado.","RF-JI-05"
"AGP-INF-608","Tarefa","Infraestrutura técnica","Configurar Nginx como proxy reverso","Regra: Nginx encaminha /api/v1 à API, oferece verificação externa e protege detalhes de infraestrutura.","Alta","DevOps","To Do","3","Infraestrutura técnica","Infraestrutura","Sprint 1","Médio","devops;infraestrutura","Proxy encaminha JSON e cabeçalhos; X-Request-Id é propagado; erro interno não é exposto.","RF-JI-06"
"AGP-INF-609","Tarefa","Infraestrutura técnica","Implementar observabilidade e correlação","Regra: cada operação relevante gera registro estruturado, métrica de baixa cardinalidade e rastreamento correlacionado.","Mais alta","DevOps","To Do","5","Infraestrutura técnica","Observabilidade","Sprint 4","Alto","devops;observabilidade","Registros de log contêm requestId, correlationId e eventId quando aplicável; nenhum segredo ou dado sensível aparece.","RF-JI-07"
"AGP-INF-610","Tarefa","Infraestrutura técnica","Planejar backup e restauração","Regra: o backup do PostgreSQL é periódico, protegido e tem restauração testável conforme runbook.","Alta","DevOps","To Do","5","Infraestrutura técnica","Banco de Dados","Sprint 4","Alto","devops;dados","Artefato do backup é identificado; restauração cobre RPO e RTO como valores-alvo; procedimento é documentado.","RF-JI-08"
"AGP-INF-611","Tarefa","Infraestrutura técnica","Configurar pipeline de CI/CD","Regra: o GitHub Actions verifica tipos e testes, constrói imagem por SHA e promove o mesmo digest.","Mais alta","DevOps","To Do","8","Infraestrutura técnica","Infraestrutura","Sprint 4","Alto","devops;pipeline","Falha bloqueia promoção; imagem não usa etiqueta mutável; segredo não aparece no registro.","RF-JI-05;RF-JI-11"
"AGP-INF-612","Tarefa","Infraestrutura técnica","Executar fumaça antes da promoção","Regra: o teste de fumaça do ambiente de testes é pré-condição para promover a imagem candidata.","Mais alta","DevOps","To Do","5","Infraestrutura técnica","Infraestrutura","Sprint 4","Crítico","devops;pipeline","Fumaça aprovada move a versão pendente para válida; fumaça com falha impede promoção e mantém rollback.","RF-JI-11"
"AGP-INF-613","Tarefa","Infraestrutura técnica","Definir feature flags e rollback","Regra: capacidade nova pode ser ativada ou desativada sem recompilar e a versão anterior fica disponível.","Alta","DevOps","To Do","3","Infraestrutura técnica","Infraestrutura","Sprint 4","Alto","devops;pipeline","Flag tem responsável e estado; rollback usa digest anterior; desativação não remove evidência de auditoria.","RF-JI-11"
"AGP-INF-614","Tarefa","Infraestrutura técnica","Revisar LGPD e retenção","Regra: cada classe de dado possui finalidade, base legal, prazo-alvo de retenção e eliminação.","Alta","Product Owner","To Do","5","Infraestrutura técnica","Segurança","Sprint 4","Alto","seguranca;dados","Registros de log, eventos e persistência são revisados; dados não necessários são eliminados ou anonimizados.","RF-JI-07;RF-JI-13"
"AGP-INF-615","Tarefa","Infraestrutura técnica","Atualizar documentação e contratos","Regra: alteração de API ou evento atualiza OpenAPI, ADR, runbook e Jira antes do aceite.","Média","Equipe de desenvolvimento","To Do","5","Infraestrutura técnica","Documentação","Sprint 4","Médio","documentacao","Documentos usam português do Brasil; eventos mantêm nomes canônicos; links de rastreabilidade funcionam.","RF-JI-13"
"AGP-AGD-701","Bug","Agendamento","Cache inconsistente após cancelamento","Regra esperada: cancelar um agendamento invalida a disponibilidade e a leitura seguinte não oferece o intervalo antigo.","Mais alta","Backend","To Do","3","Agendamento","Cache","Sprint 2","Alto","bug;cache","Reprodução controlada, causa identificada, invalidação corrigida e teste de regressão vinculado.","RF-JI-09"
"AGP-INF-702","Bug","Infraestrutura técnica","Evento duplicado no Pub/Sub","Regra esperada: a republicação do mesmo eventId não repete cobrança, reserva ou notificação.","Mais alta","Backend","To Do","5","Infraestrutura técnica","Mensageria","Sprint 3","Crítico","bug;eventos","Deduplicação por inbox funciona; duplicidade é registrada; teste impede efeito duplicado.","RF-JI-10"
"AGP-INF-703","Bug","Infraestrutura técnica","Fumaça de implantação sem promoção","Regra esperada: uma fumaça aprovada promove a versão candidata e uma fumaça com falha mantém a versão anterior.","Mais alta","DevOps","To Do","5","Infraestrutura técnica","Infraestrutura","Sprint 4","Crítico","bug;devops;pipeline","Ordem entre fumaça e promoção é corrigida; estado da imagem é coerente; rollback permanece disponível.","RF-JI-11"
"AGP-PAG-704","Bug","Pagamentos","Resposta ambígua do gateway gera repetição","Regra esperada: resposta ambígua não cria segunda cobrança e retoma a tentativa pela mesma chave idempotente.","Alta","Backend","To Do","5","Pagamentos","API","Sprint 3","Crítico","bug;pagamentos","Estado intermediário impede duplicidade; repetição valor-alvo respeita o orçamento; bug tem teste de regressão.","RF-JI-02;RF-JI-13"
~~~

## 4. Regras para refinamento e importação

- O tipo deve ser preservado na importação: Épico, História de usuário, Tarefa ou Bug.
- O campo Contexto deve usar um dos cinco contextos de domínio ou Infraestrutura técnica.
- O campo Componente deve ser selecionado entre os valores da estrutura do Jira.
- O campo Sprint só pode receber Sprint 1, Sprint 2, Sprint 3 ou Sprint 4 conforme o planejamento.
- Pontos de épicos ficam vazios; demais pontos são estimativas-alvo.
- Issues que dependem de evento devem citar o nome canônico exato.
- Issues de código devem criar branch com a chave nativa AGP-123 e vínculo com a solicitação de integração.
- O CSV é uma proposta de carga inicial; a validade do arquivo deve ser verificada no ambiente do Jira antes de qualquer importação real.


---

## Arquivo: docs > cynefin > cynefin.md

# Domínios e Decisões no Cynefin — AgendaPay

> **Status:** proposta de aplicação para o planejamento do AgendaPay.  
> **Natureza dos números:** prazos, percentuais, volumes e limiares são **valores-alvo propostos**. Nenhum experimento, medição ou resultado observado é registrado neste documento.

## 1. Finalidade

O Cynefin ajuda a escolher respostas diferentes conforme a natureza do problema. A classificação não altera a visão canônica do AgendaPay: o sistema continua sendo um monólito modular com cinco Bounded Contexts de domínio, PostgreSQL como fonte de verdade, Redis para cache e Pub/Sub, Nginx, Docker Compose e GitHub Actions.

| Classe | Leitura do domínio | Estratégia de manejo adotada | Aplicação ao AgendaPay |
|---|---|---|---|
| Desordenado | Há causas concorrentes, ambíguas ou ainda não separadas. | **Tratamento do Desordenado**, com sense-making para separar fatos, hipóteses e restrições antes de agir. | Um incidente que mistura cache inconsistente, evento duplicado e promoção incompleta precisa ser decomposto antes de escolher uma correção. |
| Complexo | Não existe causa única conhecida. | **probe-sense-respond**: realizar uma probe segura e reversível, sentir o resultado e responder. | Conflitos de agenda dependem de contexto, simultaneidade e regra aplicável; a resposta evolui com ensaios controlados. |
| Complicado | Há relação causal que pode ser analisada. | **sense-review-response**: analisar causa, revisar alternativas e responder com a opção mais adequada. | Cache de catálogo, queda do Redis e retenção de dados possuem relações causais que podem ser estudadas antes da decisão. |
| Simples | A regra é conhecida, testável e a resposta é previsível. | **sense-response**: reconhecer o padrão e aplicar a resposta conhecida. | Autenticação por JWT e papéis segue regras estáveis de acesso, renovação e autorização no backend. |
| Caótico | Há ruptura que exige ação imediata para evitar dano crescente. | **sense-pattern**, usada neste projeto como rótulo local: agir de forma reversível para estabilizar, observar e formar um padrão antes de consolidar a resposta. | Indisponibilidade do gateway simulado ou falha repetitiva de implantação exige contenção, preservação do estado e análise do padrão. |

> Nota de padronização: neste documento, sense-pattern é um rótulo operacional adotado para a classe caótica e não substitui o sentido de resposta do método. O tratamento do Desordenado sempre começa por sense-making e decomposição.

## 2. Classificação dos domínios e decisões

| Domínio ou decisão | Classe Cynefin | Decisão atual proposta | Estratégia | Relação com decisões existentes | Decisão que ainda exige experimento |
|---|---|---|---|---|---|
| Conflito de agenda | Complexo | PostgreSQL é a fonte de verdade; uma transação cria a reserva e a restrição de exclusão impede sobreposição do mesmo profissional; a mesma Idempotency-Key evita repetição do pedido. | probe-sense-respond | ADR-002 — PostgreSQL como Banco de Dados; a restrição de exclusão e a transação são a base segura para probes. | Sim: validar a ergonomia da regra de conflito com reservas simultâneas e candidatos concorrentes, antes de ampliar a política. |
| Cache de catálogo | Complicado | Redis usa cache-aside, chaves com namespace por contexto e versão, TTL e invalidação explícita; em falha, o PostgreSQL responde. | sense-review-response | ADR-003 — Redis para Cache e Pub/Sub; TTLs e invalidação são valores-alvo propostos. | Sim: comparar TTL e estratégias de invalidação por observação controlada de acerto do cache. |
| Queda do Redis | Complicado | Acesso direto ao PostgreSQL, sem cache e leitura no PostgreSQL; ausência do Redis não pode permitir pagamento duplicado nem agendamento inconsistente. | sense-review-response | ADR-003 — Redis para Cache e Pub/Sub; o cache não é fonte de verdade. | Sim: medir o efeito da indisponibilidade sobre latência e filas de reconciliação em ambiente de testes. |
| Autenticação | Simples | JWT com access token e refresh token rotativo; autorização no backend por CLIENT, PROFESSIONAL e ADMIN; hash de senha resistente. | sense-response | Decisão transversal de segurança; deve permanecer coerente com o ADR-001 sobre o monólito modular e não cria dependência entre contextos. | Não para a regra central; somente ajustes de duração ou revogação exigem revisão de risco específica. |
| LGPD e retenção de dados | Complexo | Minimizar dados em logs e eventos, registrar finalidade e consentimento, definir eliminação e retenção por contexto e preservar evidências operacionais sem reter dados pessoais além do necessário. | probe-sense-respond | ADR-002 sustenta a segregação por esquemas; ADR-003 exige que conteúdos de eventos não incluam dados sensíveis. | Sim: validar, com proposta de matriz por tipo de dado, finalidade, base legal, prazo-alvo de retenção e eliminação. |
| Falha do gateway de pagamento | Caótico | Tempo-limite, repetição controlada e interruptor de circuito; a resposta ambígua não pode gerar segunda cobrança; o agendamento permanece pendente ou repetível. | sense-pattern | ADR-006 — Resiliência da integração com Pagamento; tempos e limites são valores-alvo propostos. | Sim: verificar a taxa de sucesso, o tempo-alvo de conclusão e o efeito das repetições em falhas transitórias simuladas. |
| Evolução de eventos entre contextos | Complexo | Outbox transacional, inbox por consumidor, consumidores idempotentes e reconciliação; a publicação no Redis não representa confirmação de consumo. | probe-sense-respond | ADR-003 define outbox, inbox e reconciliação. | Sim: validar a compatibilidade de schemaVersion e a recuperação de eventos sem confirmação. |
| Operação de entrega contínua | Complexo | Construir uma imagem, promover o mesmo artefato entre ambientes, executar fumaça antes da promoção e manter rollback pelo digest anterior. | probe-sense-respond | ADR-005 e a estratégia de implantação descrevem promoção e rollback; não há resultado de execução registrado aqui. | Sim: validar o limiar de decisão para promoção e rollback em ambiente de testes. |

## 3. Aplicação das estratégias

### 3.1 Desordenado — tratamento com sense-making

Usado quando sinais aparentemente contraditórios impede uma resposta direta.

1. Congelar mudanças que possam ampliar o dano.
2. Separar o que é fato observado, o que é hipótese e o que ainda não foi instrumentado.
3. Identificar o menor incremento capaz de distinguir as hipóteses concorrentes.
4. Definir evidência, resultado esperado e condição de reversão antes do experimento.
5. Consolidar o padrão somente depois de uma resposta segura e repetível.

Aplicação proposta ao AgendaPay: uma falha que apresente simultaneamente cache antigo, evento duplicado e promoção incompleta deve ser tratada como Desordenado até que a cadeia causal seja isolada.

### 3.2 Complexo — probe-sense-respond

Usado para conflitos de agenda, LGPD, compatibilidade de eventos e entrega contínua.

1. Formular uma hipótese pequena.
2. Preparar uma probe segura, limitada e reversível.
3. Executar a probe no ambiente apropriado.
4. Sentir sinais de domínio, logs, métricas e estado persistido.
5. Responder com ajuste, nova hipótese ou decisão registrada.

A decisão não deve ser generalizada a partir de uma única probe; a repetição controlada é parte da proposta.

### 3.3 Complicado — sense-review-response

Usado para cache de catálogo, queda do Redis e retenção operacional.

1. Analisar causa, dependências e alternativas.
2. Revisar as alternativas com a equipe e as restrições do produto.
3. Escolher a resposta que mantém PostgreSQL como fonte de verdade.
4. Definir métricas de acompanhamento, limiar e condição de revisão.
5. Registrar a decisão e o ADR ou issue correspondente.

O cache de catálogo, por exemplo, combina TTL e invalidação porque nenhuma das duas medidas, isoladamente, resolve toda obsolescência.

### 3.4 Simples — sense-response

Usado na autenticação quando a regra já está definida.

1. Reconhecer que o pedido corresponde a uma regra conhecida.
2. Aplicar a política de JWT, papéis e refresh token rotativo.
3. Responder com o resultado e o envelope de erro estável quando aplicável.
4. Registrar a decisão no log de auditoria sem dados sensíveis.

A simplicidade não elimina a necessidade de testar casos negativos e proteger endpoints administrativos.

### 3.5 Caótico — sense-pattern

Usado quando uma falha exige contenção antes da análise detalhada.

1. Isolar a integração ou a promoção afetada.
2. Preservar estado, pedidos idempotentes e evidências.
3. Aplicar a resposta mínima conhecida para interromper o dano.
4. Medir sinais por um período-alvo de observação.
5. Formar um padrão de causa e converter o incidente em teste de regressão ou mudança de runbook.

A resposta de contenção é sempre reversível quando a infraestrutura permite.

## 4. Relação com os ADRs

| ADR | Decisão consolidada | Classes Cynefin apoiadas | Aplicação no plano de decisão |
|---|---|---|---|
| ADR-002 — PostgreSQL como Banco de Dados | PostgreSQL é a fonte de verdade; esquemas separados por contexto; restrições transacionais protegem a agenda. | Complexo no conflito de agenda; simples para consistência transacional; complicado na recuperação. | O conflito agenda deve ser tratado por probes; a exclusão no banco é a restrição que torna as probes seguras. |
| ADR-003 — Redis para Cache e Pub/Sub | Cache-aside com TTL e invalidação; Pub/Sub com outbox, inbox, idempotência e reconciliação. | Complicado para cache e queda do Redis; complexo para compatibilidade e recuperação de eventos. | A estratégia de cache depende de revisão de alternativas; a de eventos exige experimentação repetida. |
| ADR-006 — Resiliência da integração com Pagamento | Tempo-limite, repetição, interruptor de circuito e idempotência para o gateway simulado. | Caótico durante ruptura; complicado na análise de falhas transitórias. | A contenção vem antes da análise; a regra permanente é revisada após os sinais coletados. | 

## 5. Decisões que exigem experimento

Nenhum item desta seção está em execução. Os prazos são propostas de agenda e os critérios são valores-alvo de decisão.

| Hipótese | Experimento proposto | Prazo-alvo | Critério de decisão proposto | Resultado esperado no documento |
|---|---|---|---|---|
| Uma chave de idempotência com TTL curto reduz duplicidade semffectpermitir reuso operacional. | Executar pedidos repetidos com a mesma chave e conteúdo igual, depois com conteúdo diferente. | Sprint 2 | Repetição idêntica devolve o mesmo resultado; conteúdo divergente é rejeitado; nenhum segundo agendamento é criado. | Em aberto; proposta sem execução. |
| TTL de catálogo de 300 s com invalidação explícita mantém leitura consistente. | Alterar um serviço e comparar a resposta do cache com o PostgreSQL em leitura subsequente. | Sprint 2 | O valor-alvo de acerto do cache é de 100% após invalidação; qualquer divergência gera correção antes da ampliação. | Em aberto; proposta sem execução. |
| Acesso direto ao PostgreSQL mantém o agendamento consistente durante a queda do Redis. | Induzir indisponibilidade do Redis em ambiente de testes e criar uma reserva. | Sprint 3 | A reserva é criada uma única vez; pagamento duplicado não ocorre; o erro de cache é observável. | Em aberto; proposta sem execução. |
| Restrição de exclusão resolve conflitos de agenda sem criar espera indevida. | Criar reservas concorrentes para o mesmo profissional e intervalo. | Sprint 2 | Apenas uma reserva é aceita; as demais recebem erro estável; o tempo-alvo de resposta permanece dentro do SLO aplicável. | Em aberto; proposta sem execução. |
| Inbox por consumidor evita efeito duplicado de republicação. | Republicar um eventId já confirmado e observar a transição do agendamento e do pagamento. | Sprint 3 | O estado de negócio não muda duas vezes; a duplicidade é registrada sem rastreamento interno de erro. | Em aberto; proposta sem execução. |
| Política de tempo-limite e repetição do gateway preserva a idempotência. | Simular tempo-limite, resposta 5xx transitória e recusa legítima. | Sprint 3 | Falha transitória respeita o orçamento-alvo; recusa não é repetida; a mesma chave não cria segunda cobrança. | Em aberto; proposta sem execução. |
| Fumaça antes da promoção reduz implantações defeituosas. | Implantar uma versão candidata em testes e inverter o resultado do teste de fumaça. | Sprint 4 | A promoção é impedida quando a fumaça falha; o digest anterior continua disponível para rollback. | Em aberto; proposta sem execução. |
| Matriz de retenção por contexto é suficiente para a LGPD. | Revisar dados de cada esquema, registros de log, rastreamentos e eventos contra finalidade e base legal. | Sprint 4 | Toda categoria de dado tem regra de retenção e eliminação; eventos e registros de log não contêm dado pessoal desnecessário. | Em aberto; proposta sem execução. |

## 6. Quadro de acompanhamento

| Item | Hipótese | Experimento | Prazo-alvo | Critério de decisão | Responsável por papel | Situação proposta |
|---|---|---|---|---|---|---|
| EX-01 | A idempotência em duas camadas evita cobrança e reserva duplicadas. | Repetição de pedido e republicação de evento. | Sprint 2 e Sprint 3 | Resultado idempotente em ambos os casos, sem duplicidade de efeito. | Backend e QA | Proposta; não iniciado. |
| EX-02 | O cache invalida corretamente os dados de catálogo. | Alteração de serviço e leitura comparativa. | Sprint 2 | Acerto de 100% como valor-alvo após a invalidação. | Backend e QA | Proposta; não iniciado. |
| EX-03 | A restrição do banco resolve a corrida de agenda. | Reserva concorrente do mesmo intervalo. | Sprint 2 | Uma reserva aceita e conflitos com erro estável. | Backend e QA | Proposta; não iniciado. |
| EX-04 | O acesso direto ao Redis preserva a consistência funcional. | Indução de indisponibilidade do Redis. | Sprint 3 | Reserva única e ausência de duplicidade de pagamento. | DevOps e QA | Proposta; não iniciado. |
| EX-05 | A resiliência do gateway não produz segunda cobrança. | Tempo-limite e repetição com chave estável. | Sprint 3 | Resultado financeiro único e estado intermediário correto. | Backend e QA | Proposta; não iniciado. |
| EX-06 | A promoção controlada evita versão incompleta. | Falha controlada da fumaça antes da promoção. | Sprint 4 | Versão candidata não é promovida e o digest anterior permanece disponível. | DevOps e QA | Proposta; não iniciado. |
| EX-07 | A retenção proposta atende à LGPD sem perder evidências úteis. | Revisão por contexto e por classe de dado. | Sprint 4 | Matriz aprovada pelo Product Owner e registrada no runbook. | Product Owner e equipe de desenvolvimento | Proposta; não iniciado. |

## 7. Governança das decisões

- O Product Owner confirma prioridade e valor; a equipe conduz a análise técnica.
- Decisões já aceitas em ADR-002, ADR-003 e ADR-006 são respeitadas, salvo revisão formal.
- Um experimento precisa de hipótese, ambiente, risco, critério de decisão e condição de reversão.
- Resultados futuros devem ser rotulados como observados e vinculados à issue e à evidência.
- O quadro de acompanhamento não deve ser usado para declarar desempenho antes da coleta de dados.


---

## Arquivo: docs > agile > backlog.md

# Backlog do Produto e Planejamento Ágil — AgendaPay

> **Status:** proposta de planejamento acadêmico; nenhuma sprint foi executada neste documento.  
> **Natureza dos números:** Story Points, somas, prazos, durações, percentuais, lead time, cycle time, velocidade e metas de entrega são **valores-alvo propostos**. Não há métricas observadas, capacidade real ou execução registrada.

## 1. Objetivo do planejamento

O backlog do produto organiza o incremento da API REST de agendamento de serviços com pagamentos online. O planejamento preserva as seguintes restrições canônicas:

- monólito modular em Node.js + TypeScript + Express;
- cinco Bounded Contexts de domínio: Usuários e Profissionais, Catálogo de Serviços, Agendamento, Pagamentos e Notificações;
- infraestrutura como núcleo técnico compartilhado, e não como Bounded Context;
- PostgreSQL como fonte de verdade;
- Redis para cache-aside e Pub/Sub;
- eventos canônicos: agendamento.criado, agendamento.cancelado, pagamento.confirmado, pagamento.falhou e pagamento.reembolsado;
- API REST em /api/v1, JSON, JWT com access token e refresh token, papéis CLIENT, PROFESSIONAL e ADMIN;
- Idempotency-Key nas operações relevantes e X-Request-Id para correlação;
- entrega por sprint, GitHub Actions, promoção controlada e rollback.

## 2. Papéis e responsabilidades

| Papel | Responsabilidades | Limite de atuação | Resultado esperado | Autoridade no Jira | Registro no Jira |
|---|---|---|---|---|---|
| Product Owner | Define visão e ordem do backlog; esclarece valor; aprova critérios de aceite; prioriza riscos; decide cancelamentos e mudanças. | Não implementa código nem altera escopo técnico sem registrar decisão. | Backlog do produto, visão, prioridade e aceite. | Product Owner. | Define prioridade e aceite; registra decisão. |
| Scrum Master | Facilita cerimônias; remove impedimentos; protege o processo; melhora a transparência do board e do fluxo. | Não substitui o Product Owner na priorização. | Facilitação, impedimentos e registros das cerimônias. | Scrum Master. | Mantém o board e os impedimentos visíveis. |
| Equipe de desenvolvimento | Analisa, estima, implementa, testa, revisa, documenta, integra e prepara a entrega. | Não altera prioridade sem alinhamento com o Product Owner. | Incremento integrável, evidências e atualização do Jira. | Equipe de desenvolvimento. | Executa as issues atribuídas por papel. |
| Backend | Implementa regras de domínio, API, persistência, eventos, idempotência e integrações. | Não acopla contextos por repositórios internos. | Código tipado, testes e contratos dos módulos. | Backend. | Executa as issues atribuídas por papel. |
| Frontend | Apoia a descoberta e a validação das jornadas de produto. | Não implementa interface, pois o frontend está fora do escopo. | Validação de fluxo e priorização do valor de uso. | Frontend. | Registra decisões de produto. |
| QA | Planeja verificação, executa aceite e regressão, valida a Definição de Pronto e registra evidência. | Não aprova item sem critério verificável. | Resultado de aceite e rastreabilidade da versão. | QA. | Move de In Review para Done quando aplicável. |
| DevOps | Mantém Docker Compose, Nginx, observabilidade, backup, pipeline, ambientes e rollback. | Não promove versão que falhou na fumaça. | Artefato imutável, promoção e recuperação. | DevOps. | Registra evidências de pipeline. |

### 2.1Separação de responsabilidades

- O Product Owner decide valor e prioridade.
- A equipe decide como construir dentro das restrições arquiteturais.
- QA decide se a evidência atende ao critério de aceite; o Product Owner confirma a aceitação de valor.
- DevOps decide a execução técnica da entrega, mas a promoção de produção requer a aprovação prevista no pipeline.
- Nenhuma responsabilidade é atribuída a uma pessoa nominal; o projeto registra somente papéis.

## 3. Método de priorização

### 3.1 MoSCoW

| Categoria | Regra de entrada | Uso no AgendaPay |
|---|---|---|
| Must have — Deve ter | Essencial para o fluxo principal, segurança ou arquitetura canônica; sem ele o incremento não atende ao objetivo. | Identidade, catálogo, criação de agendamento, pagamento idempotente e promoção segura. |
| Should have — Deve ter futuramente | Importante, mas pode ser adiado sem bloquear o objetivo da sprint. | Consulta de agendamentos, histórico de notificações e painéis complementares. |
| Could have — Poderia ter | Melhora o resultado, mas não é necessária para validar o próximo incremento. | Ajustes de interface do Jira, filtros extras e melhorias não críticas de observabilidade. |
| Won't have now — Não terá agora | Fora do escopo da versão planejada; permanece registrada para reavaliação. | Frontend, gateway real, envio real de mensagens e mercado de serviços. |

### 3.2 Ordenação por valor e risco

A ordenação final usa a sequência proposta:

1. confirmar MoSCoW e dependências;
2. maximizar valor de usuário por ponto de valoração;
3. reduzir risco de segurança, consistência financeira e entrega;
4. resolver bloqueios técnicos de outros itens;
5. preservar um incremento demonstrável ao fim da sprint.

A pontuação de valor e de risco abaixo é qualitativa. Os Story Points apresentados são estimativas-alvo.

## 4. Backlog do produto priorizado

| Ordem proposta | Item | Tipo | Resumo | MoSCoW | Valor | Risco | Dependência principal | Story Points valor-alvo |
|---:|---|---|---|---|---|---|---|---:|
| 1 | AGP-UP-101 | História de usuário | Cadastro, login e papéis básicos | Must have | Alto | Alto | PostgreSQL e ADR-002 | 5 |
| 2 | AGP-UP-102 | História de usuário | Renovação por refresh token rotativo | Must have | Alto | Alto | AGP-UP-101 | 3 |
| 3 | AGP-CAT-201 | História de usuário | Consulta de serviços e profissionais | Must have | Alto | Médio | AGP-UP-101 | 5 |
| 4 | AGP-AGD-301 | História de usuário | Consulta de disponibilidade | Must have | Alto | Alto | AGP-CAT-201 | 5 |
| 5 | AGP-AGD-302 | História de usuário | Criação idempotente de agendamento | Must have | Alto | Crítico | AGP-AGD-301 e PostgreSQL | 8 |
| 6 | AGP-PAG-401 | História de usuário | Início da tentativa de pagamento | Must have | Alto | Crítico | AGP-AGD-302 e evento agendamento.criado | 8 |
| 7 | AGP-PAG-402 | História de usuário | Confirmação e falha do pagamento | Must have | Alto | Crítico | AGP-PAG-401 e ADR-006 | 8 |
| 8 | AGP-AGD-304 | História de usuário | Cancelamento e solicitação de reembolso | Must have | Alto | Alto | AGP-PAG-402 | 5 |
| 9 | AGP-PAG-403 | História de usuário | tratamento do reembolso confirmado | Must have | Alto | Crítico | AGP-AGD-304 e evento pagamento.reembolsado | 5 |
| 10 | AGP-NOT-501 | História de usuário | Notificação simulada por evento canônico | Should have | Médio | Médio | AGP-AGD-302 e AGP-PAG-402 | 5 |
| 11 | AGP-NOT-502 | História de usuário | Preferências e histórico de notificações | Should have | Médio | Médio | AGP-NOT-501 | 5 |
| 12 | AGP-AGD-303 | História de usuário | Listagem e consulta de agendamentos | Should have | Alto | Médio | AGP-AGD-302 | 5 |
| 13 | AGP-INF-601 | Tarefa | Cache-aside do catálogo e invalidação | Must have | Médio | Alto | AGP-CAT-201 e ADR-003 | 5 |
| 14 | AGP-INF-604 | Tarefa | Outbox, inbox, consumidores idempotentes e reconciliação | Must have | Alto | Crítico | AGP-AGD-302 e ADR-003 | 8 |
| 15 | AGP-INF-605 | Tarefa | Docker Compose com API, PostgreSQL, Redis e Nginx | Must have | Alto | Médio | Estrutura de aplicação | 5 |
| 16 | AGP-INF-606 | Tarefa | Proxy reverso Nginx e verificação de saúde externa | Must have | Médio | Médio | AGP-INF-605 | 3 |
| 17 | AGP-INF-607 | Tarefa | Registros de log estruturados, métricas e correlação | Must have | Alto | Alto | Todas as histórias centrais | 5 |
| 18 | AGP-INF-609 | Tarefa | Pipeline de CI/CD e promoção da mesma imagem | Must have | Alto | Alto | AGP-INF-605 | 8 |
| 19 | AGP-INF-610 | Tarefa | Teste de fumaça e decisão de promoção | Must have | Alto | Crítico | AGP-INF-609 | 5 |
| 20 | AGP-INF-608 | Tarefa | Backup e restauração do PostgreSQL | Must have | Alto | Alto | ADR-002 | 5 |
| 21 | AGP-INF-611 | Tarefa | Documentação de contratos, runbook e decisões | Should have | Médio | Médio | Incrementos anteriores | 5 |
| 22 | AGP-INF-612 | Tarefa | Validação da matriz LGPD e retenção | Must have | Alto | Alto | Catálogo de dados | 5 |
| 23 | AGP-AGD-701 | Bug | Cache inconsistente após cancelamento | Must have | Alto | Alto | AGP-INF-601 | 3 |
| 24 | AGP-INF-702 | Bug | Evento duplicado no Pub/Sub | Must have | Alto | Crítico | AGP-INF-604 | 5 |
| 25 | AGP-INF-703 | Bug | Fumaça de implantação sem promoção | Must have | Alto | Crítico | AGP-INF-610 | 5 |

A ordem é uma proposta de planejamento. A tabela não representa backlog real, execução ou capacidade da equipe.

## 5. Plano de quatro sprints

### 5.1 Visão geral

| Sprint | Duração proposta | Objetivo | Histórias previstas | Soma de Story Points valor-alvo | Incremento pretendido |
|---|---|---|---|---:|---|
| Sprint 1 | 2 semanas | Identidade, catálogo e ambiente local mínimo | AGP-UP-101, AGP-UP-102, AGP-CAT-201 | 13 | Acesso autenticado e consulta do catálogo. |
| Sprint 2 | 2 semanas | Disponibilidade e criação segura de agendamento | AGP-AGD-301, AGP-AGD-302, AGP-AGD-303 | 18 | Reserva idempotente e consulta do próprio agendamento. |
| Sprint 3 | 2 semanas | Pagamento simulado e resiliência | AGP-PAG-401, AGP-PAG-402, AGP-PAG-403 | 21 | Fluxo financeiro idempotente com falha e reembolso. |
| Sprint 4 | 2 semanas | Notificações, entrega contínua e endurecimento | AGP-NOT-501, AGP-NOT-502, AGP-INF-610 | 18 | Notificações simuladas e promoção segura. |

As durações, somas e composições são **propostas**. As tarefas técnicas de infraestrutura acompanham as histórias como dependências, mas seus pontos não são somados duas vezes.

### 5.2 Sprint 1 — Identidade e catálogo

**Objetivo:** permitir cadastro, autenticação, consulta do catálogo e execução local das dependências.

| História | História de usuário | Pontos valor-alvo | Critério de aceite resumido |
|---|---|---:|---|
| AGP-UP-101 | Como cliente quero me cadastrar e entrar para acessar os serviços da plataforma. | 5 | Credenciais são protegidas; papéis são atribuídos no backend; X-Request-Id retorna na resposta. |
| AGP-UP-102 | Como cliente quero renovar meu acesso para continuar usando a API sem novo login. | 3 | Refresh token rotativo invalida o token anterior e rejeita uso inadequado. |
| AGP-CAT-201 | Como cliente quero consultar serviços e profissionais para escolher uma reserva. | 5 | A listagem usa /api/v1, JSON e apenas dados públicos; falhas não expõem detalhes internos. |

**História AGP-UP-101 — critérios Given/When/Then**

- **Given** um cadastro válido e uma senha forte, **When** o cliente envia os dados para o cadastro, **Then** a API cria o usuário com o papel CLIENT e retorna o resultado sem armazenar a senha em texto claro.
- **Given** um e-mail já cadastrado, **When** a mesma pessoa tenta criar outra conta, **Then** a API retorna erro de domínio estável, sem criar duplicidade.
- **Given** uma requisição autenticada, **When** a API a processa, **Then** a resposta inclui X-Request-Id e os logs correlacionam a operação.

**História AGP-UP-102 — critérios Given/When/Then**

- **Given** um refresh token válido, **When** o cliente solicita renovação, **Then** a API devolve um novo par de tokens e invalida o refresh token anterior.
- **Given** um refresh token reutilizado, **When** a renovação é solicitada, **Then** a API rejeita a operação e registra o evento sem expor credenciais.

**História AGP-CAT-201 — critérios Given/When/Then**

- **Given** serviços ativos e profissionais cadastrados, **When** o cliente consulta /api/v1/services ou /api/v1/professionals, **Then** a API retorna projeções públicas em JSON.
- **Given** uma falha de infraestrutura, **When** a consulta é atendida, **Then** a API retorna erro estável com correlationId e não expõe consulta interna ou credencial.

### 5.3 Sprint 2 — Agendamento

**Objetivo:** calcular disponibilidade e criar reservas consistentes, idempotentes e rastreáveis.

| História | História de usuário | Pontos valor-alvo | Critério de aceite resumido |
|---|---|---:|---|
| AGP-AGD-301 | Como cliente quero consultar horários disponíveis para selecionar um horário válido. | 5 | A disponibilidade considera serviço, profissional e conflito existente. |
| AGP-AGD-302 | Como cliente quero criar um agendamento para reservar o horário escolhido. | 8 | Idempotency-Key impede duplicidade; o preço e a duração são capturados no momento da reserva. |
| AGP-AGD-303 | Como cliente quero listar e consultar meus agendamentos para acompanhar minhas reservas. | 5 | O acesso é limitado ao cliente ou aos papéis autorizados; filtros não revelam dados de terceiros. |

**História AGP-AGD-301 — critérios Given/When/Then**

- **Given** um profissional, um serviço e uma agenda, **When** o cliente consulta a disponibilidade, **Then** a API retorna somente intervalos livres e rastreáveis; **Then** a resposta identifica serviço, duração e fuso.
- **Given** um intervalo já reservado, **When** a disponibilidade é recalculada, **Then** o intervalo reservado não é oferecido.

**História AGP-AGD-302 — critérios Given/When/Then**

- **Given** um horário livre e uma Idempotency-Key, **When** o cliente cria o agendamento, **Then** PostgreSQL grava reserva e registro de outbox na mesma transação.
- **Given** a mesma Idempotency-Key e o mesmo conteúdo, **When** a criação é repetida, **Then** a API devolve o agendamento original e não cria outra reserva.
- **Given** um intervalo reservado por outra requisição, **When** a criação é recebida, **Then** a API rejeita o conflito sem criar reserva nem pagamento.

**História AGP-AGD-303 — critérios Given/When/Then**

- **Given** um CLIENT autenticado, **When** ele lista seus agendamentos, **Then** a API retorna somente reservas de sua posse.
- **Given** um PROFESSIONAL autenticado, **When** ele consulta a agenda própria, **Then** a API retorna somente reservas vinculadas ao seu perfil.

### 5.4 Sprint 3 — Pagamentos

**Objetivo:** concluir o fluxo financeiro com idempotência, resiliência e eventos canônicos.

| História | História de usuário | Pontos valor-alvo | Critério de aceite resumido |
|---|---|---:|---|
| AGP-PAG-401 | Como cliente quero iniciar o pagamento da minha reserva para concluir a reserva. | 8 | agendamento.criado inicia uma única tentativa; POST de pagamento retoma, não duplica. |
| AGP-PAG-402 | Como cliente quero receber o resultado do pagamento para saber se devo aguardar ou corrigir a tentativa. | 8 | pagamento.confirmado e pagamento.falhou atualizam estado e não geram efeito duplicado. |
| AGP-PAG-403 | Como cliente quero ser reembolsado quando uma reserva elegível for cancelada para recuperar o valor. | 5 | agendamento.cancelado solicita o reembolso quando elegível; pagamento.reembolsado encerra o ajuste. |

**História AGP-PAG-401 — critérios Given/When/Then**

- **Given** um evento agendamento.criado válido, **When** Pagamentos o consome, **Then** uma tentativa de pagamento é criada e o gateway simulado recebe uma chave idempotente.
- **Given** uma tentativa pendente para o agendamento, **When** o cliente chama POST /api/v1/payments, **Then** a API retoma ou reapresenta a tentativa existente, sem criar segunda cobrança.

**História AGP-PAG-402 — critérios Given/When/Then**

- **Given** uma resposta positiva do gateway simulado, **When** o resultado é processado, **Then** pagamento.confirmado é publicado e o agendamento assume o estado correspondente.
- **Given** uma falha transitória, **When** o orçamento de tempo e o número de tentativas são respeitados, **Then** pagamento.falhou só é publicado quando a política decide o encerramento da tentativa.
- **Given** o mesmo eventId, **When** o evento é processado novamente, **Then** a inbox impede efeito duplicado.

**História AGP-PAG-403 — critérios Given/When/Then**

- **Given** um agendamento elegível e o evento agendamento.cancelado, **When** Pagamentos consome o evento, **Then** é criada uma única solicitação de reembolso.
- **Given** pagamento.reembolsado, **When** Agendamento e Notificações consomem o evento, **Then** o ajuste é concluído uma única vez e a notificação registra o resultado.

### 5.5 Sprint 4 — Notificações e entrega contínua

**Objetivo:** comunicar o resultado por adaptadores simulados e promover somente versões aprovadas.

| História | História de usuário | Pontos valor-alvo | Critério de aceite resumido |
|---|---|---:|---|
| AGP-NOT-501 | Como participante quero receber uma confirmação simulada para saber o estado da reserva ou do pagamento. | 5 | Os eventos canônicos geram comunicação simulada sem dados sensíveis. |
| AGP-NOT-502 | Como participante quero consultar minhas notificações para acompanhar avisos anteriores. | 5 | Preferências e histórico respeitam o papel do usuário. |
| AGP-INF-610 | Como equipe de operações quero promover somente uma versão aprovada para não levar defeito à produção. | 8 | A fumaça precede a promoção; falha impede promoção e mantém rollback disponível. |

**História AGP-NOT-501 — critérios Given/When/Then**

- **Given** os eventos agendamento.criado, agendamento.cancelado, pagamento.confirmado, pagamento.falhou ou pagamento.reembolsado, **When** Notificações consome o evento, **Then** o adaptador simulado registra a mensagem adequada.
- **Given** um evento repetido, **When** Notificações o consome, **Then** a inbox impede nova entrega e o duplicado permanece registrado.

**História AGP-NOT-502 — critérios Given/When/Then**

- **Given** notificações vinculadas ao usuário, **When** ele consulta o histórico, **Then** a API retorna somente itens de sua posse.
- **Given** uma preferência incompatível com o canal simulado, **When** a notificação é preparada, **Then** a regra de preferência é aplicada antes do registro.

**História AGP-INF-610 — critérios Given/When/Then**

- **Given** uma imagem candidata e o teste de fumaça aprovado, **When** a promoção é executada, **Then** current-image passa a apontar para o digest da imagem e a versão anterior fica preservada.
- **Given** uma fumaça com falha, **When** a promoção seria executada, **Then** a promoção é impedida e o digest anterior permanece disponível para rollback.

## 6. Cerimônias do Scrum

| Ceremony | Participantes | Entrada | Saída | Proposta de duração |
|---|---|---|---|---|
| Planejamento da sprint | Product Owner, Scrum Master e equipe de desenvolvimento | Backlog priorizado, Definição de Pronto, capacidade proposta e dependências | Objetivo, histórias, critérios e Story Points valor-alvo. | Até 4 horas na primeira semana da sprint. |
| Daily | Equipe de desenvolvimento e Scrum Master | Trabalho do dia anterior, plano do dia e impedimentos | Plano do dia, atualização do board e impedimentos com responsável. | Até 15 minutos por dia útil. |
| Revisão da sprint | Product Owner, Scrum Master e equipe de desenvolvimento | Incremento e evidências de aceite | Aceite, rejeição com motivo e ajustes de prioridade. | Até 2 horas no fim da sprint. |
| Retrospectiva | Scrum Master e equipe de desenvolvimento | Fatos do ciclo, métricas propostas e observações | Ações de melhoria com responsável e prazo-alvo. | Até 1 hora e 30 minutos no fim da sprint. |

As durações são **valores-alvo propostos** e devem ser ajustadas conforme a disponibilidade dos papéis.

### 6.1 Planejamento da sprint

- O Product Owner explica o valor e a ordem do backlog.
- A equipe refina histórias, identifica dependências e estima Story Points.
- A sprint recebe somente itens que atendem à Definição de Pronto.
- O objetivo da sprint é uma frase verificável.
- Riscos e impedimentos conhecidos são registrados antes do início.

### 6.2 Daily

- A equipe relata progresso em direção ao objetivo, sem se transformar em relatório por pessoa.
- O Scrum Master facilita a atualização do board.
- Impedimentos viram itens com responsável e próxima ação.
- A daily não altera a prioridade do backlog do produto.

### 6.3 Revisão da sprint

- A equipe demonstra o incremento aceito.
- O Product Owner verifica o valor e os critérios de aceite.
- QA e Product Owner mantêm a rastreabilidade da versão ou do ambiente.
- Itens não aceitos retornam ao backlog ou geram bug, sem alteração silenciosa do escopo.

### 6.4 Retrospectiva

- A equipe observa o processo, não busca culpados.
- Fatos são separados de interpretações.
- Cada ação possui responsável, indicador esperado e prazo-alvo.
- Ações que afetam qualidade ou segurança têm precedência sobre melhorias internas.

## 7. Definição de Pronto

### 7.1 Definição de Pronto de entrada

Uma história pode entrar na sprint somente quando:

- valor e prioridade estão definidos pelo Product Owner;
- história, regra e critérios de aceite estão compreendidos;
- dependências e riscos estão identificados;
- a definição de pronto e o contexto de arquitetura estão claros;
- a história é pequena o bastante para revisão e entrega;
- critérios Given/When/Then estão escritos quando aplicáveis;
- não há bloqueio de segurança, LGPD ou consistência financeira sem plano explícito.

### 7.2 Definição de Pronto de saída

Uma história pode ser considerada concluída somente quando:

- critérios de aceite e critérios Given/When/Then foram verificados;
- código, testes, análise estática e verificação de tipos foram concluídos;
- testes de contrato e de arquitetura aplicáveis foram aprovados;
- logs e métricas não contêm credenciais nem dados pessoais desnecessários;
- documentação e contratos foram atualizados quando aplicáveis;
- a solicitação de integração e o pipeline estão vinculados;
- a evidência de validação está registrada na issue;
- o item pode ser implantado por feature flag ou possui caminho de rollback;
- QA e Product Owner confirmam o aceite conforme o tipo de item.

A Definição de Pronto não afirma que uma execução ocorreu; ela define as condições que deverão ser verificadas.

## 8. Métricas com valores-alvo

| Métrica | Objetivo | Valor-alvo proposto | Forma de cálculo | Decisão associada |
|---|---|---:|---|---|
| Velocidade | Estimar a capacidade futura sem comparar pessoas. | Média proposta de 17 Story Points por sprint após estabilização do planejamento. | Soma de Story Points concluídos e aceitos por sprint, excluindo itens cancelados. | Ajustar o escopo-alvo somente após ciclos concluídos e válidos. |
| Burndown | Visualizar escopo restante e desvios do plano. | Pelo menos 80% dos pontos valor-alvo concluídos até o ponto médio da sprint. | Pontos valor-alvo planejados menos pontos concluídos aceitos, por dia. | Acionar replanejamento quando a tendência ameaçar o objetivo. |
| Lead time | Medir o intervalo entre entrada da solicitação e disponibilidade do incremento. | Até 5 dias úteis como valor-alvo. | Data de conclusão aceita menos data de entrada no backlog priorizado. | Reduzir espera de revisão, ambiente ou aprovação. |
| Cycle time | Medir o intervalo entre início do trabalho e aceite. | Até 2 dias úteis como valor-alvo. | Data de aceite menos data de transição para In Progress. | Reduzir bloqueios de implementação e revisão. |
| Taxa de retrabalho | Identificar retorno de item para In Progress após revisão. | Até 10% dos Story Points valor-alvo da sprint. | Pontos valor-alvo de itens retrabalhados dividido pelos pontos valor-alvo concluídos. | Refinar definição de pronto, revisão e cobertura de aceite. |
| Estabilidade do escopo | Reduzir surpresas de escopo. | Variação de até 15% em relação aos pontos valor-alvo planejados. | Diferença entre escopo final e escopo inicial dividida pelo escopo inicial. | Fortalecer refinamento e prioridade do Product Owner. |
| Evasão de defeitos | Medir defeitos encontrados após aceite. | Até 5% das histórias aceitas como valor-alvo. | Histórias com bug pós-aceite divididas pelo total de histórias aceitas. | Melhorar aceite, observabilidade e testes de regressão. |

Nenhum valor é resultado observado. O painel deve rotular dados planejados como **valor-alvo** e dados coletados como **observado**, sempre com período e origem.

## 9. Entrega incremental

### 9.1 Incremento por sprint

| Sprint | Capacidade demonstrável proposta | Ativação | Ambiente de testes | Produção | Rollback |
|---|---|---|---|---|---|
| Sprint 1 | Cadastro, login e catálogo | Feature flag de acesso ao catálogo | Provisionamento com Docker Compose e teste de fumaça das rotas de autenticação | Promoção somente após aceite e aprovação | Desativar a feature flag e restaurar a versão anterior |
| Sprint 2 | Disponibilidade e reserva | Feature flag de criação de agendamento | Cenário de conflito e idempotência | Liberação progressiva da capacidade de reserva | Desativar a criação e restaurar a versão anterior |
| Sprint 3 | Pagamento simulado | Feature flag do fluxo financeiro | Falha transitória, tempo-limite e repetição | Ativação dependente da aprovação da resiliência | Suspender a tentativa e restaurar a versão anterior |
| Sprint 4 | Notificações e promoção | Feature flag de notificações | Eventos canônicos e duplicidade | Ativação após fumaça e revisão | Desativar o fluxo e restaurar o digest anterior |

### 9.2 Ambientes

- **Testes:** recebe a imagem construída pela integração contínua e depende de PostgreSQL e Redis controlados.
- **Produção:** recebe o mesmo digest promovido após aprovação; não recompila a aplicação.
- **Segredos:** são fornecidos pelo ambiente e nunca ficam no repositório.
- **Rastreabilidade:** cada ambiente registra versão, data e resultado de verificação.
- **Feature flags:** possuem responsável, estado e condição de remoção após estabilização da capacidade.

### 9.3 Feature flags e rollback

- Cada feature flag representa uma capacidade de negócio ou uma mitigação técnica.
- A ativação e a desativação são registradas no Jira.
- A desativação da flag é a primeira resposta possível quando a falha é de negócio isolada.
- O rollback de versão usa o digest anterior e não uma etiqueta mutável.
- A fumaça é executada antes da promoção.
- A versão anterior permanece disponível até a aceitação operacional da nova.
- O procedimento completo deve seguir o runbook e a estratégia de implantação existentes.

## 10. Riscos do backlog e mitigação

| Risco | Causa provável | Impacto | Mitigação proposta | Issue relacionada |
|---|---|---|---|---|
| Escopo excessivo na sprint | Refinamento tardio ou dependência desconhecida. | Baixa previsibilidade e aumento de retrabalho. | Definição de Pronto de entrada; fatiar histórias acima do limite de pontos valor-alvo; replanejar sem adicionar escopo. | AGP-AGD-302 |
| Dependência entre contextos | Comunicação direta de implementação. | Inconsistência e atraso de integração. | Contratos públicos e eventos canônicos; teste de arquitetura; remover dependências de implementação interna. | AGP-INF-604 |
| Idempotência incompleta | Repetição na integração ou API sem chave estável. | Cobrança ou reserva duplicada. | Persistir chave e resultado; testar repetição; manter outbox e inbox. | AGP-PAG-401, AGP-PAG-402 |
| Cache obsoleto | Invalidação ausente ou tardia. | Serviço ou preço desatualizado na consulta. | Invalidação explícita, TTL valor-alvo, acesso direto ao PostgreSQL no Redis e teste do bug conhecido. | AGP-INF-601, AGP-AGD-701 |
| Evento duplicado | Republicação ou consumidor sem dedupe. | Cobrança, reserva ou notificação repetida. | Inbox por consumidor, eventId único e teste de republicação. | AGP-INF-702 |
| Promoção sem fumaça | Ordem incorreta no pipeline. | Versão incompleta em produção. | Teste de fumaça como pré-condição de promoção e rollback pelo digest anterior. | AGP-INF-703 |
| Indisponibilidade do Redis | Falha de dependência técnica. | Latência maior e filas de reconciliação. | Acesso direto ao PostgreSQL, métricas de dependência e runbook. | AGP-AGD-301 |
| Exposição de dados pessoais | Log, evento ou retenção inadequados. | Risco de LGPD e segurança. | Minimização, pseudonimização, matriz de retenção e revisão de logs. | AGP-INF-607, AGP-INF-612 |
| Gargalo de revisão | Critérios vagos ou evidência ausente. | Aumento do cycle time valor-alvo. | Refinamento, lista de verificação de aceite e revisão em pequenos lotes. | Todas as histórias |
| Dependência de pessoa específica | Conhecimento concentrado por papel. | Interrupção do fluxo. | Pareamento, documentação e rotação de revisores por papel. | AGP-INF-611 |
| Mudança de escopo tardia | Nova prioridade sem análise de impacto. | Aumento do escopo da sprint. | Registrar decisão, impacto em valor e risco e reposicionar item. | Governança do Product Owner |

## 11. Governança do backlog

- O backlog do produto pertence ao Product Owner; a equipe influencia sua ordem técnica.
- Toda inclusão ou remoção registra motivo, valor, risco e impacto.
- O backlog é revisado ao fim de cada sprint e quando uma decisão arquitetural muda.
- Itens cancelados permanecem no histórico do Jira.
- Nenhuma história entra na sprint sem valor ou regra de negócio clara.
- Pontos, prazos e metas só são comparados a valores observados depois do ciclo correspondente.


---

## Arquivo: docs > agile > pm-canvas.md

# PM Canvas do Projeto AgendaPay

> **Status:** proposta de alinhamento para o projeto acadêmico.  
> **Natureza dos números:** prazos, percentuais, volumes, Story Points, indicadores e metas de desempenho são **valores-alvo propostos**. Este documento não apresenta execução, clientes reais, métricas observadas ou pessoas nominais.

## Bloco 1 — Estratégia: visão e objetivos

| Elemento | Descrição |
|---|---|
| Visão | Oferecer uma API REST que permita a clientes e profissionais consultar serviços, reservar horários e concluir pagamentos online com consistência, rastreabilidade e entrega segura. |
| Proposta de valor | Reduzir conflitos de agenda e cobranças duplicadas, organizar a experiência por Bounded Contexts e tornar cada entrega verificável e reversível. |
| Estratégia de produto | Construir um fluxo mínimo completo — identidade, catálogo, agendamento, pagamento e notificação — antes de ampliar interfaces e integrações externas. |
| Estratégia técnica | Monólito modular em Node.js + TypeScript + Express, PostgreSQL como fonte de verdade, Redis com cache-aside e Pub/Sub, Nginx, Docker Compose e GitHub Actions. |
| Estratégia de entrega | Quatro sprints de 2 semanas como proposta de planejamento, com incremento demonstrável, promoção da mesma imagem e rollback. |
| Restrição de domínio | Cinco Bounded Contexts de domínio: Usuários e Profissionais, Catálogo de Serviços, Agendamento, Pagamentos e Notificações. A infraestrutura é núcleo técnico compartilhado, não Bounded Context. |
| Eventos canônicos | agendamento.criado; agendamento.cancelado; pagamento.confirmado; pagamento.falhou; pagamento.reembolsado. |
| Restrição de API | Base /api/v1, JSON, JWT com access token e refresh token, papéis CLIENT, PROFESSIONAL e ADMIN, Idempotency-Key e X-Request-Id. |

## Bloco 2 — Objetivos

| Objetivo | Resultado esperado | Indicador | Valor-alvo proposto | Prazo-alvo | Responsável por papel |
|---|---|---|---:|---|---|
| Habilitar acesso seguro | Cadastro, login, renovação de token e autorização por papel disponíveis na API | Critérios de aceite das histórias de identidade aprovados | 100% dos critérios valor-alvo de identidade atendidos na Sprint 1 | Sprint 1 | Backend e QA |
| Publicar catálogo consultável | Clientes e profissionais consultam serviços e profissionais por /api/v1 | Critérios de aceite do catálogo aprovados | 100% dos critérios valor-alvo do catálogo atendidos na Sprint 1 | Sprint 1 | Backend e QA |
| Reservar horários sem duplicidade | Disponibilidade, criação idempotente e consulta do agendamento | Cenários de conflito e repetição aprovados | 100% dos cenários valor-alvo de agenda sem duplicidade na Sprint 2 | Sprint 2 | Backend e QA |
| Processar pagamento simulado | Tentativa, confirmação, falha e reembolso seguem a política de resiliência | Idempotência e eventos canônicos verificados | 100% dos cenários valor-alvo sem segunda cobrança na Sprint 3 | Sprint 3 | Backend e QA |
| Comunicar resultados | Notificações simuladas são registradas conforme os eventos canônicos | Critérios de notificação e preferências aprovadas | 100% dos critérios valor-alvo de notificação atendidos na Sprint 4 | Sprint 4 | Backend e QA |
| Entregar de forma reversível | Imagem promovida somente após fumaça e rollback disponível | Registro de promoção e versão anterior | 100% das promoções valor-alvo com evidência de fumaça e rollback na Sprint 4 | Sprint 4 | DevOps e QA |
| Proteger dados pessoais | Matriz LGPD e retenção revisada por tipo de dado | Classes de dado com regra de retenção | 100% das classes valor-alvo com regra proposta na Sprint 4 | Sprint 4 | Product Owner e equipe de desenvolvimento |

Todos os percentuais e prazos são propostas de projeto, não resultados observados.

## Bloco 3 — Partes interessadas-chave

| Parte interessada | Necessidade | Valor esperado | Influência no Jira | Forma de participação |
|---|---|---|---|---|
| Cliente | Encontrar serviço, reservar horário e pagar | Reserva clara e sem cobrança duplicada | Prioriza jornadas e aceita o incremento. | Product Owner representa o valor; QA valida o aceite. |
| Profissional | Manter perfil e consultar a própria agenda | Visibilidade dos próprios agendamentos | Prioriza filtros e permissões da agenda. | Product Owner e Backend tratam as regras de acesso. |
| ADMIN | Manter catálogo, usuários e parâmetros da agenda | Administração auditável | Prioriza capacidades administrativas. | Product Owner define valor; Backend aplica autorização. |
| Product Owner | Prioridade, visão e aceite coerentes | Backlog ordenado e decisões rastreáveis | Responsável pela ordem do backlog do produto. | Define prioridades e aprova o aceite. |
| Scrum Master | Processo Scrum transparente e eficiente. | Impedimentos visíveis e cerimônias eficazes | Facilita o processo sem mudar prioridade. | Remove impedimentos e conduz as cerimônias. |
| Equipe de desenvolvimento | Trabalho técnico coerente e seguro | Incrementos testáveis e documentação atualizada | Refina, estima, implementa e revisa. | Executa as issues por competência de papel. |
| Backend | Regras de domínio e integrações consistentes | Código isolado por contexto e testável. | Mantém arquitetura, APIs e eventos. | Implementa casos de uso e adaptadores. |
| Frontend | Necessidade de produto compreendida, sem interface no escopo | Fluxos validáveis a partir da API. | Auxilia descoberta e priorização. | Participa da validação de jornadas; não implementa interface. |
| QA | Qualidade verificável e rastreável | Critérios claros e evidências reproduzíveis. | Revisa e bloqueia aceite inadequado. | Executa aceite, regressão e verificação da Definição de Pronto. |
| DevOps | Execução previsível e recuperação segura | Imagem imutável, promoção controlada e backup. | Opera infraestrutura e automação. | Mantém Docker Compose, Nginx, observabilidade, backup e pipeline. |
| Professor ou avaliador | Evidência de aderência ao projeto acadêmico | Documentação coerente e rastreável | Revisa aderência sem alterar prioridade. | Avalia artefatos e evidências declaradas. |
| Operação do sistema | Falhas compreensíveis e restauração possível | Runbook e observabilidade acionáveis. | Prioriza sinais e procedimentos de recuperação. | Acompanha incidentes e valida o runbook. |

## Bloco 4 — Riscos

| Risco | Probabilidade proposta | Impacto proposto | Sinal de alerta | Mitigação | Risco residual proposto | Responsável por papel |
|---|---|---|---|---|---|---|
| Cobrança duplicada | Média | Crítico | Duas cobranças para o mesmo agendamento | Idempotency-Key, estado intermediário, repetição controlada e inbox | Baixo | Backend |
| Reserva duplicada | Média | Crítico | Mesmo horário e cliente em registros repetidos | Restrição de exclusão, chave idempotente e transação | Baixo | Backend e QA |
| Cache inconsistente após cancelamento | Média | Alto | Disponibilidade antiga após cancelamento | Invalidação explícita, teste de regressão e acesso direto ao PostgreSQL | Médio | Backend |
| Evento duplicado no Pub/Sub | Média | Crítico | Mesmo eventId processado com novo efeito | Inbox por consumidor e deduplicação | Baixo | Backend e QA |
| Perda de evento | Média | Alto | Outbox sem confirmação após reconciliação | Outbox, inbox, republicação limitada e observabilidade | Médio | Backend e DevOps |
| Queda do Redis | Média | Alto | Erro de cache e aumento de latência | Acesso direto ao PostgreSQL, que permanece como fonte de verdade e runbook | Médio | DevOps |
| Conflito entre módulos | Média | Alto | Dependência de implementação interna | Contratos públicos, eventos canônicos e teste de arquitetura | Baixo | Equipe de desenvolvimento |
| Vazamento de dado pessoal | Baixa | Crítico | Token, senha ou identificador sensível em log | Minimização, mascaramento, acesso restrito e revisão | Baixo | Backend e DevOps |
| Fumaça de implantação sem promoção | Média | Crítico | Versão candidata não promovida após sucesso da fumaça | Pré-condição de promoção, registro de digest e teste de regressão | Baixo | DevOps |
| Falha de backup | Baixa | Crítico | Artefato ausente ou restaurável não comprovado | Backup valor-alvo, verificação periódica e teste de restauração | Médio | DevOps |
| Escopo excessivo | Média | Médio | Crescimento da sprint e queda do burndown | Definição de Pronto, refinamento e corte explícito | Médio | Product Owner e Scrum Master |
| Dependência de conhecimento | Média | Médio | Revisão aguardando um único papel | Pareamento, documentação e rotação de revisores | Baixo | Equipe de desenvolvimento |
| Baixa observabilidade | Média | Alto | Falha sem correlação ou alerta | Registros de log estruturados, métricas, rastreamentos e X-Request-Id | Médio | DevOps |
|LGPD e retenção incompletos|Média|Alto|Dado sem finalidade ou prazo-alvo definido|Matriz por classe de dado, consentimento e eliminação|Médio|Product Owner|

Probabilidade, impacto e risco residual são classificações **propostas**, sem histórico ou medição real.

## Bloco 5 — Escopo

| Dentro do escopo | Fora do escopo |
|---|---|
| API REST versionada em /api/v1 com JSON | Frontend web ou mobile |
| Cadastro, autenticação, access token e refresh token rotativo | Processamento real de cartão |
| Papéis CLIENT, PROFESSIONAL e ADMIN | Liquidação, conciliação contábil e repasse a profissionais |
| Consulta e manutenção do catálogo de serviços | Envio real de e-mail, SMS ou push |
| Cadastro e consulta de profissionais | Marketplace com múltiplos proprietários |
| Disponibilidade, criação, listagem, consulta e cancelamento de agendamentos | Otimização global da agenda por pesquisa operacional |
| Tentativas de pagamento, confirmação, falha e reembolso com gateway simulado | Operação de nuvem gerenciada de alta disponibilidade |
| Notificações simuladas e histórico | Migração para microsserviços |
| PostgreSQL como fonte de verdade | Dependência de dados reais de cartão |
| Redis com cache-aside e Pub/Sub | Processamento assíncrono com garantia externa de fila durável |
| Nginx, Docker Compose e GitHub Actions | Administração comercial e atendimento a clientes reais |
| Registros de log estruturados, métricas, rastreamentos e correlação | Demonstração de disponibilidade ou desempenho já observada em produção |
| Backup, restauração, promoção e rollback | Múltiplas réplicas ou implantação sem indisponibilidade breve |
| Planejamento no Jira, backlog priorizado e documentação do Tech Forge | Execução real do backlog como parte deste documento |

## Bloco 6 — Progressos: métricas

| Métrica | Finalidade | Valor-alvo proposto | Forma de acompanhamento | Cadência | Decisão relacionada |
|---|---|---:|---|---|---|
| Velocity | Ajustar o escopo-alvo da sprint | Média proposta de 17 Story Points por sprint após estabilização | Soma de Story Points concluídos e aceitos | A cada sprint | Planejar a sprint seguinte |
| Burndown | Identificar desvio do escopo valor-alvo | Pelo menos 80% dos pontos valor-alvo concluídos no ponto médio | Pontos planejados menos pontos concluídos aceitos | Diária | Replanejar a sprint |
| Burnup | Observar estabilidade do escopo | Variação de até 15% em relação aos pontos valor-alvo iniciais | Escopo inicial, final, adicionado e removido | Diária | Refinar o backlog |
| Lead time | Reduzir espera entre solicitação e entrega | Até 5 dias úteis | Conclusão aceita menos entrada no backlog priorizado | A cada item | Melhorar o fluxo de revisão e aprovação |
| Cycle time | Reduzir tempo de trabalho até o aceite | Até 2 dias úteis | Aceite menos início em In Progress | A cada item | Remover bloqueios de implementação e revisão |
| Taxa de retrabalho | Controlar retorno após revisão | Até 10% dos Story Points valor-alvo | Pontos de itens retomados sobre pontos concluídos | A cada sprint | Melhorar aceite e revisão |
| Evasão de defeitos | Medir defeito posterior ao aceite | Até 5% das histórias aceitas | Histórias com bug sobre histórias aceitas | A cada sprint | Ampliar regressão e observabilidade |
| Acerto do cache | Verificar consistência após invalidação | 100% como valor-alvo | Comparação entre resposta do cache e PostgreSQL | A cada alteração relevante | Corrigir invalidação |
| Eventos duplicados | Confirmar idempotência dos consumidores | 0 efeito duplicado como valor-alvo | Mesmo eventId processado mais de uma vez | A cada experimento | Corrigir inbox ou deduplicação |
| Tempo até promoção | Medir espera entre aprovação e promoção | Até 1 dia útil como valor-alvo | Data da promoção menos data da aprovação | A cada promoção | Remover bloqueio de ambiente ou aprovação |
| Conclusão de histórias | Medir valor entregue | 100% das histórias valor-alvo do sprint com aceite | Histórias aceitas sobre histórias planejadas | A cada sprint | Identificar impedimentos |
| Documentação rastreável | Manter evidência de arquitetura e operação | 100% das decisões valor-alvo com artefato vinculado | Decisões com ADR, issue ou documentação | A cada revisão | Corrigir lacuna documental |

Todos os números são **propostas**. Um painel futuro deve separar valor-alvo planejado de valor observado e registrar a origem do dado.

## Bloco 7 — Pessoas e habilidades

| Papel ou competência | Habilidades necessárias | Contribuição | Lacuna proposta | Tratamento proposto |
|---|---|---|---|---|
| Product Owner | Visão de produto, priorização, escrita de histórias, aceite e LGPD | Define valor, ordem e critérios | Validação de regras de negócio e prioridade | Refinamento com Backend e QA |
| Scrum Master | Scrum, facilitação, comunicação, detecção de impedimentos | Melhora o processo e a transparência | Mediação de conflitos de prioridade | Registrar decisão no Jira |
| Backend | TypeScript, Node.js, Express, PostgreSQL, Redis, JWT, idempotência e eventos | Implementa domínio e integrações | Decisão sobre invalidação de cache | Pareamento e revisão por pares |
| Frontend | Descoberta de produto e modelagem de jornadas | Valida valor sem implementar interface | Ausência de frontend no escopo | Usar contratos da API e critérios de aceite |
| QA | Testes unitários, integração, contrato, arquitetura e aceitação | Garante qualidade e rastreabilidade | Automação de cenários concorrentes | Priorizar idempotência, cache e eventos |
| DevOps | Docker Compose, Nginx, GitHub Actions, observabilidade, backup e segurança de ambientes | Entrega e recupera o sistema | Implantação em host único | Usar imagem imutável, fumaça e runbook |
| Operações | Leitura de registros de log, métricas, rastreamentos e runbook | Diagnostica e restaura | Operação de referência limitada | Simulação de incidentes e revisão do runbook |
| Segurança e LGPD | Autorização, proteção de tokens, minimização, retenção e consentimento | Reduz risco de dados e acesso | Provas externas de conformidade | Lista de verificação jurídica e experimento de retenção |
| Arquitetura | Monólito modular, contextos, contratos e ADRs | Protege fronteiras e consistência | Evolução sem orquestrador | Teste de arquitetura e revisão de contratos |

## Bloco 8 — Regras de governança

| Regra | Responsável por papel | Evidência proposta | Exceção |
|---|---|---|---|
| O Product Owner ordena o backlog do produto | Product Owner | Registro de prioridade e justificativa | Mudança emergencial deve registrar impacto |
| Nenhuma história entra na sprint sem valor ou regra clara | Product Owner e equipe | História, regra e critério de aceite | Item técnico crítico precisa de objetivo verificável |
| O Scrum Master não altera prioridade | Scrum Master | Histórico de decisões | Conflito é levado ao Product Owner |
| Toda transição do board segue as regras do fluxo de trabalho | Equipe de desenvolvimento, QA e Product Owner | Histórico da issue | Blocked exige motivo e ação de remoção |
| Código e issue devem ser rastreáveis nos dois sentidos | Equipe de desenvolvimento e DevOps | Branch AGP-123, solicitação de integração e pipeline | Correção emergencial registra o vínculo depois |
| Nenhuma versão é promovida sem fumaça aprovada | DevOps | Registro da versão e do teste | Não há exceção; falha impede promoção |
| O rollback usa o digest anterior | DevOps | Estado da implantação e log | Nova versão exige aprovação antes de substituir |
| Feature flags têm responsável e condição de remoção | Equipe de desenvolvimento | Registro da flag e da issue | Flag crítica permanece até mitigação concluída |
| Segredos não entram em código, issue, log ou documentação | Toda a equipe | Revisão de configuração e pipeline | Credencial exposta exige rotação imediata |
| Dados pessoais são minimizados em registros de log e eventos | Backend e DevOps | Revisão de campos e contratos | Evidência operacional usa identificadores não sensíveis |
| Eventos usam os nomes canônicos | Backend e QA | Teste de contrato | Evento novo exige ADR e revisão |
| ADRs aceitos não são alterados silenciosamente | Equipe de desenvolvimento | Novo ADR ou revisão registrada | Correção editorial não muda a decisão |
| Issues concluídas mantêm evidência | QA e Product Owner | Evidência anexada ou vinculada | Cancelamento registra o motivo |
| Métricas observadas só aparecem após coleta e validação | DevOps e QA | Fonte, período e método | Valores planejados permanecem como valor-alvo |
| Nenhuma pessoa real é atribuída nominalmente neste artefato | Toda a equipe | Uso de papéis | Restrições individuais dependem de alocação posterior |

## Bloco 9 — Resumo de decisões

| Decisão | Situação | Justificativa | Artefato relacionado | Consequência para o plano | Responsável por papel |
|---|---|---|---|---|---|
| Adotar monólito modular | Decidido na proposta arquitetural |Simplicidade operacional e separação por Bounded Contexts | ADR-001 e documentação de arquitetura | Cinco contextos permanecem separados no código | Equipe de desenvolvimento |
| Usar PostgreSQL como fonte de verdade | Decidido na proposta arquitetural | Consistência transacional e integridade de agenda | ADR-002 | Cache e eventos não substituem o banco | Backend |
| Usar Redis para cache e Pub/Sub | Decidido na proposta arquitetural | Reduzir leituras repetidas e integrar módulos sem dependência de implementação | ADR-003 | Outbox, inbox, idempotência e reconciliação são obrigatórios | Backend e DevOps |
| Usar Nginx e Docker Compose | Decidido na proposta arquitetural | Entrada pública e ambiente local reproduzível | ADR-004 | Verificação de saúde e imagem imutável sustentam a entrega | DevOps |
| Manter entrega contínua simples | Decidido na proposta arquitetural | Escopo acadêmico sem orquestrador de múltiplas réplicas | ADR-005 e estratégia de implantação | Promoção manual após fumaça e rollback pelo digest anterior | DevOps |
| Adotar tempo-limite, repetição e interruptor de circuito | Decidido na proposta arquitetural | Proteger o gateway simulado sem duplicar cobrança | ADR-006 | Pagamento permanece em estado intermediário quando necessário | Backend |
| Manter infraestrutura fora do Context Map de negócio | Decidido na proposta arquitetural | Infraestrutura é núcleo técnico compartilhado | Context Map e DDD | Épico de infraestrutura não é sexto Bounded Context | Equipe de desenvolvimento |
| Adotar Jira Scrum com épicos por contexto | Proposta de planejamento | Rastreabilidade entre domínio, valor e implementação | Estrutura do Jira | Cada issue informa Contexto e Componente | Product Owner e Scrum Master |
| Planejar quatro sprints de 2 semanas | Proposta de planejamento | Organizar entrega incremental sem observar execução | Backlog | Sprints e Story Points são estimativas-alvo | Product Owner e equipe |
| Usar feature flags como mitigação | Proposta de entrega | Permitir ativação e desativação sem nova imagem | Backlog e pipeline | Cada capacidade ativada registra estado e responsável | DevOps |
| Tratar cache inconsistente como bug conhecido | Bug conhecido proposto | Invalidação incompleta pode exibir disponibilidade antiga | Jira de issues | Correção precede a ampliação do cache | Backend |
| Tratar evento duplicado como bug conhecido | Bug conhecido proposto | Republicação pode repetir efeito se a deduplicação falhar | Jira de issues | Inbox por consumidor é requisito de aceite | Backend |
| Tratar fumaça sem promoção como bug conhecido | Bug conhecido proposto | Ordem incorreta pode promover versão incompleta | Jira de issues | Fumaça é pré-condição de promoção | DevOps |
| Tratar LGPD e retenção como decisão requerendo experimento | Proposta | Finalidade, base legal e eliminação variam por classe de dado | Cynefin | A matriz de retenção deve ser revisada por papel | Product Owner e equipe |
| Não registrar execução ou métricas reais neste PM Canvas | Regra documental | O projeto está em fase de proposta acadêmica | Todos os documentos do Tech Forge | Todo número quantitativo é valor-alvo ou classificação proposta | Toda a equipe |

O resumo registra decisões e propostas, não execução. Qualquer mudança relevante deve ser rastreada por issue, ADR ou atualização do próprio PM Canvas.


---

# Parte V — Entregável 5: Checklist final


---

## Arquivo: docs > 04_checklist_rubrica.md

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


---

# Anexo A — Contrato, infraestrutura e código-fonte


## openapi > openapi.yaml

~~~yaml
openapi: 3.0.3
info:
  title: AgendaPay API
  version: 1.0.0
  description: |
    Contrato proposto da API REST de agendamento de serviços com pagamentos.
    Valores monetários são inteiros em centavos e as datas usam UTC.
    O gateway de pagamento e os provedores de notificação são simulados.
servers:
  - url: https://api.agendapay.local
    description: Ambiente local de referência
  - url: https://api.agendapay.example
    description: Ambiente de exemplo
tags:
  - name: Auth
  - name: Services
  - name: Professionals
  - name: Appointments
  - name: Payments
security:
  - bearerAuth: []
paths:
  /api/v1/auth/register:
    post:
      tags: [Auth]
      summary: Cadastra um usuário
      operationId: registerUser
      security: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/RegisterRequest'
      responses:
        '201':
          description: Usuário cadastrado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/AuthResponse'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /api/v1/auth/login:
    post:
      tags: [Auth]
      summary: Autentica um usuário
      operationId: login
      security: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/LoginRequest'
      responses:
        '200':
          description: Credenciais emitidas
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/AuthResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '422':
          $ref: '#/components/responses/ValidationError'
  /api/v1/auth/refresh:
    post:
      tags: [Auth]
      summary: Renova o token de acesso
      operationId: refreshToken
      security: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/RefreshRequest'
      responses:
        '200':
          description: Tokens renovados
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/AuthResponse'
        '401':
          $ref: '#/components/responses/Unauthorized'
  /api/v1/services:
    get:
      tags: [Services]
      summary: Lista serviços ativos
      operationId: listServices
      parameters:
        - $ref: '#/components/parameters/Page'
        - $ref: '#/components/parameters/PageSize'
        - name: category
          in: query
          schema:
            type: string
      responses:
        '200':
          description: Página de serviços
          headers:
            X-Request-Id:
              $ref: '#/components/headers/RequestId'
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ServicePage'
        '401':
          $ref: '#/components/responses/Unauthorized'
    post:
      tags: [Services]
      summary: Cria um serviço
      operationId: createService
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ServiceInput'
      responses:
        '201':
          description: Serviço criado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Service'
        '403':
          $ref: '#/components/responses/Forbidden'
        '422':
          $ref: '#/components/responses/ValidationError'
  /api/v1/services/{serviceId}:
    parameters:
      - $ref: '#/components/parameters/ServiceId'
    get:
      tags: [Services]
      summary: Obtém um serviço
      operationId: getService
      responses:
        '200':
          description: Serviço encontrado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Service'
        '404':
          $ref: '#/components/responses/NotFound'
    patch:
      tags: [Services]
      summary: Atualiza um serviço
      operationId: updateService
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ServiceInput'
      responses:
        '200':
          description: Serviço atualizado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Service'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /api/v1/professionals:
    get:
      tags: [Professionals]
      summary: Lista profissionais
      operationId: listProfessionals
      parameters:
        - $ref: '#/components/parameters/Page'
        - $ref: '#/components/parameters/PageSize'
        - name: serviceId
          in: query
          schema:
            type: string
            format: uuid
        - name: availableOn
          in: query
          schema:
            type: string
            format: date
      responses:
        '200':
          description: Página de profissionais
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ProfessionalPage'
  /api/v1/professionals/{professionalId}:
    parameters:
      - $ref: '#/components/parameters/ProfessionalId'
    get:
      tags: [Professionals]
      summary: Obtém um profissional
      operationId: getProfessional
      responses:
        '200':
          description: Profissional encontrado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Professional'
        '404':
          $ref: '#/components/responses/NotFound'
  /api/v1/professionals/{professionalId}/availability:
    get:
      tags: [Professionals]
      summary: Lista horários disponíveis
      operationId: listAvailability
      parameters:
        - $ref: '#/components/parameters/ProfessionalId'
        - name: serviceId
          in: query
          required: true
          schema:
            type: string
            format: uuid
        - name: date
          in: query
          required: true
          schema:
            type: string
            format: date
      responses:
        '200':
          description: Horários disponíveis
          content:
            application/json:
              schema:
                type: object
                required: [date, slots]
                properties:
                  date:
                    type: string
                    format: date
                  slots:
                    type: array
                    items:
                      $ref: '#/components/schemas/AvailabilitySlot'
        '404':
          $ref: '#/components/responses/NotFound'
  /api/v1/appointments:
    get:
      tags: [Appointments]
      summary: Lista agendamentos visíveis ao usuário
      operationId: listAppointments
      parameters:
        - $ref: '#/components/parameters/Page'
        - $ref: '#/components/parameters/PageSize'
        - name: status
          in: query
          schema:
            $ref: '#/components/schemas/AppointmentStatus'
        - name: from
          in: query
          schema:
            type: string
            format: date-time
        - name: to
          in: query
          schema:
            type: string
            format: date-time
      responses:
        '200':
          description: Página de agendamentos
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/AppointmentPage'
    post:
      tags: [Appointments]
      summary: Cria um agendamento
      operationId: createAppointment
      x-idempotency-key-required: true
      x-events:
        - agendamento.criado
      parameters:
        - $ref: '#/components/parameters/IdempotencyKey'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateAppointmentRequest'
      responses:
        '201':
          description: Agendamento criado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Appointment'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /api/v1/appointments/{appointmentId}:
    parameters:
      - $ref: '#/components/parameters/AppointmentId'
    get:
      tags: [Appointments]
      summary: Obtém um agendamento
      operationId: getAppointment
      responses:
        '200':
          description: Agendamento encontrado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Appointment'
        '404':
          $ref: '#/components/responses/NotFound'
  /api/v1/appointments/{appointmentId}/cancel:
    parameters:
      - $ref: '#/components/parameters/AppointmentId'
      - $ref: '#/components/parameters/IdempotencyKey'
    post:
      tags: [Appointments]
      summary: Cancela um agendamento
      operationId: cancelAppointment
      x-idempotency-key-required: true
      x-events:
        - agendamento.cancelado
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CancelAppointmentRequest'
      responses:
        '200':
          description: Agendamento cancelado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Appointment'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /api/v1/payments:
    get:
      tags: [Payments]
      summary: Lista pagamentos visíveis ao usuário
      operationId: listPayments
      parameters:
        - $ref: '#/components/parameters/Page'
        - $ref: '#/components/parameters/PageSize'
        - name: appointmentId
          in: query
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: Página de pagamentos
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PaymentPage'
    post:
      tags: [Payments]
      summary: Cria ou retoma a tentativa de pagamento de um agendamento
      operationId: createPayment
      description: |
        A tentativa automática de pagamento é iniciada quando o módulo de Pagamentos
        consome o evento agendamento.criado. Esta rota é idempotente e retoma a
        tentativa existente para o mesmo agendamento, sem gerar uma segunda cobrança.
        Existe no máximo um pagamento ativo por agendamento.
      x-idempotency-key-required: true
      x-events:
        - pagamento.confirmado
        - pagamento.falhou
      parameters:
        - $ref: '#/components/parameters/IdempotencyKey'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreatePaymentRequest'
      responses:
        '201':
          description: Tentativa criada ou retomada; a confirmação pode ser assíncrona
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Payment'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
        '503':
          $ref: '#/components/responses/ServiceUnavailable'
  /api/v1/payments/{paymentId}:
    parameters:
      - $ref: '#/components/parameters/PaymentId'
    get:
      tags: [Payments]
      summary: Obtém um pagamento
      operationId: getPayment
      responses:
        '200':
          description: Pagamento encontrado
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Payment'
        '404':
          $ref: '#/components/responses/NotFound'
  /api/v1/payments/{paymentId}/refund:
    parameters:
      - $ref: '#/components/parameters/PaymentId'
      - $ref: '#/components/parameters/IdempotencyKey'
    post:
      tags: [Payments]
      summary: Solicita reembolso
      operationId: refundPayment
      x-idempotency-key-required: true
      x-events:
        - pagamento.reembolsado
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/RefundRequest'
      responses:
        '202':
          description: Reembolso aceito para processamento
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Payment'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  parameters:
    ServiceId:
      name: serviceId
      in: path
      required: true
      schema:
        type: string
        format: uuid
    ProfessionalId:
      name: professionalId
      in: path
      required: true
      schema:
        type: string
        format: uuid
    AppointmentId:
      name: appointmentId
      in: path
      required: true
      schema:
        type: string
        format: uuid
    PaymentId:
      name: paymentId
      in: path
      required: true
      schema:
        type: string
        format: uuid
    Page:
      name: page
      in: query
      schema:
        type: integer
        minimum: 1
        default: 1
    PageSize:
      name: pageSize
      in: query
      schema:
        type: integer
        minimum: 1
        maximum: 100
        default: 20
    IdempotencyKey:
      name: Idempotency-Key
      in: header
      required: true
      schema:
        type: string
        format: uuid
  headers:
    RequestId:
      description: Identificador de correlação da requisição
      schema:
        type: string
        format: uuid
  responses:
    Unauthorized:
      description: Credencial ausente ou inválida
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
    Forbidden:
      description: Usuário não autorizado para a operação
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
    NotFound:
      description: Recurso não encontrado
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
    Conflict:
      description: Conflito de estado ou de idempotência
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
    ValidationError:
      description: Conteúdo inválido
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
    ServiceUnavailable:
      description: Dependência essencial indisponível
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
  schemas:
    RegisterRequest:
      type: object
      required: [email, password, role]
      properties:
        email:
          type: string
          format: email
        password:
          type: string
          format: password
          minLength: 12
        role:
          type: string
          enum: [CLIENT, PROFESSIONAL, ADMIN]
        name:
          type: string
          maxLength: 120
    LoginRequest:
      type: object
      required: [email, password]
      properties:
        email:
          type: string
          format: email
        password:
          type: string
          format: password
    RefreshRequest:
      type: object
      required: [refreshToken]
      properties:
        refreshToken:
          type: string
    AuthResponse:
      type: object
      required: [accessToken, refreshToken, tokenType, expiresIn]
      properties:
        accessToken:
          type: string
        refreshToken:
          type: string
        tokenType:
          type: string
          enum: [Bearer]
        expiresIn:
          type: integer
          example: 900
    ServiceInput:
      type: object
      required: [name, durationMinutes, amountInCents]
      properties:
        name:
          type: string
          maxLength: 120
        description:
          type: string
          maxLength: 1000
        category:
          type: string
        durationMinutes:
          type: integer
          minimum: 15
        amountInCents:
          type: integer
          minimum: 1
        active:
          type: boolean
          default: true
    Service:
      allOf:
        - $ref: '#/components/schemas/ServiceInput'
        - type: object
          required: [id, createdAt, updatedAt]
          properties:
            id:
              type: string
              format: uuid
            createdAt:
              type: string
              format: date-time
            updatedAt:
              type: string
              format: date-time
    Professional:
      type: object
      required: [id, name, specialties]
      properties:
        id:
          type: string
          format: uuid
        name:
          type: string
        specialties:
          type: array
          items:
            type: string
        active:
          type: boolean
    AvailabilitySlot:
      type: object
      required: [startsAt, endsAt, available]
      properties:
        startsAt:
          type: string
          format: date-time
        endsAt:
          type: string
          format: date-time
        available:
          type: boolean
    CreateAppointmentRequest:
      type: object
      required: [professionalId, serviceId, startsAt]
      properties:
        professionalId:
          type: string
          format: uuid
        serviceId:
          type: string
          format: uuid
        startsAt:
          type: string
          format: date-time
        notes:
          type: string
          maxLength: 500
    AppointmentStatus:
      type: string
      enum: [AGUARDANDO_PAGAMENTO, CONFIRMADO, CANCELADO, EXPIRADO, FALHO]
    Appointment:
      type: object
      required: [id, clientId, professionalId, serviceId, startsAt, endsAt, amountInCents, currency, status]
      properties:
        id:
          type: string
          format: uuid
        clientId:
          type: string
          format: uuid
        professionalId:
          type: string
          format: uuid
        serviceId:
          type: string
          format: uuid
        startsAt:
          type: string
          format: date-time
        endsAt:
          type: string
          format: date-time
        amountInCents:
          type: integer
        currency:
          type: string
          enum: [BRL]
        status:
          $ref: '#/components/schemas/AppointmentStatus'
        createdAt:
          type: string
          format: date-time
    CancelAppointmentRequest:
      type: object
      required: [reason]
      properties:
        reason:
          type: string
          maxLength: 200
    PaymentStatus:
      type: string
      enum: [PENDENTE, CONFIRMADO, FALHO, REEMBOLSADO]
    CreatePaymentRequest:
      type: object
      required: [appointmentId]
      properties:
        appointmentId:
          type: string
          format: uuid
        paymentMethodToken:
          type: string
          description: Token opaco produzido pelo gateway simulado; não é número de cartão
    Payment:
      type: object
      required: [id, appointmentId, amountInCents, currency, status]
      properties:
        id:
          type: string
          format: uuid
        appointmentId:
          type: string
          format: uuid
        amountInCents:
          type: integer
        currency:
          type: string
          enum: [BRL]
        status:
          $ref: '#/components/schemas/PaymentStatus'
        providerReference:
          type: string
        createdAt:
          type: string
          format: date-time
    RefundRequest:
      type: object
      required: [reason]
      properties:
        reason:
          type: string
          maxLength: 200
    ErrorResponse:
      type: object
      required: [error]
      properties:
        error:
          type: object
          required: [code, message, correlationId]
          properties:
            code:
              type: string
            message:
              type: string
            details:
              type: object
              additionalProperties: true
            correlationId:
              type: string
              format: uuid
    PageMeta:
      type: object
      required: [page, pageSize, total]
      properties:
        page:
          type: integer
        pageSize:
          type: integer
        total:
          type: integer
    ServicePage:
      type: object
      required: [items, meta]
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/Service'
        meta:
          $ref: '#/components/schemas/PageMeta'
    ProfessionalPage:
      type: object
      required: [items, meta]
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/Professional'
        meta:
          $ref: '#/components/schemas/PageMeta'
    AppointmentPage:
      type: object
      required: [items, meta]
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/Appointment'
        meta:
          $ref: '#/components/schemas/PageMeta'
    PaymentPage:
      type: object
      required: [items, meta]
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/Payment'
        meta:
          $ref: '#/components/schemas/PageMeta'
~~~


## docker-compose.yml

~~~yaml
name: agendapay

services:
  api:
    build:
      context: .
      dockerfile: Dockerfile
    image: ${APP_IMAGE:-agendapay-api:local}
    container_name: agendapay-api
    restart: unless-stopped
    env_file:
      - .env
    environment:
      NODE_ENV: ${NODE_ENV:-production}
      APP_VERSION: ${APP_VERSION:-0.1.0}
      PORT: 8080
      LOG_LEVEL: ${LOG_LEVEL:-info}
      DATABASE_URL: postgres://${POSTGRES_USER:-agendapay}:${POSTGRES_PASSWORD:-agendapay}@postgres:5432/${POSTGRES_DB:-agendapay}
      REDIS_URL: redis://redis:6379
      API_BASE_PATH: ${API_BASE_PATH:-/api/v1}
      EVENTS_CHANNEL: ${EVENTS_CHANNEL:-agendapay.eventos}
      CACHE_ENABLED: ${CACHE_ENABLED:-true}
      CACHE_TTL_SECONDS: ${CACHE_TTL_SECONDS:-120}
      CACHE_TTL_CATALOGO_SECONDS: ${CACHE_TTL_CATALOGO_SECONDS:-300}
      CACHE_TTL_PROFISSIONAIS_SECONDS: ${CACHE_TTL_PROFISSIONAIS_SECONDS:-600}
      CACHE_TTL_AGENDA_SECONDS: ${CACHE_TTL_AGENDA_SECONDS:-60}
      GATEWAY_TIMEOUT_MS: ${GATEWAY_TIMEOUT_MS:-500}
      GATEWAY_MAX_ATTEMPTS: ${GATEWAY_MAX_ATTEMPTS:-3}
      GATEWAY_RETRY_BASE_DELAY_MS: ${GATEWAY_RETRY_BASE_DELAY_MS:-100}
      CIRCUIT_BREAKER_FAILURE_THRESHOLD: ${CIRCUIT_BREAKER_FAILURE_THRESHOLD:-50}
      CIRCUIT_BREAKER_WINDOW_MS: ${CIRCUIT_BREAKER_WINDOW_MS:-30000}
      CIRCUIT_BREAKER_OPEN_MS: ${CIRCUIT_BREAKER_OPEN_MS:-30000}
      CIRCUIT_BREAKER_HALF_OPEN_CALLS: ${CIRCUIT_BREAKER_HALF_OPEN_CALLS:-3}
      OUTBOX_POLL_INTERVAL_MS: ${OUTBOX_POLL_INTERVAL_MS:-2000}
      OUTBOX_BATCH_SIZE: ${OUTBOX_BATCH_SIZE:-50}
      RECONCILIATION_INTERVAL_MS: ${RECONCILIATION_INTERVAL_MS:-300000}
      RECONCILIATION_MAX_REPUBLISHES: ${RECONCILIATION_MAX_REPUBLISHES:-3}
      JWT_ACCESS_SECRET: ${JWT_ACCESS_SECRET:?defina JWT_ACCESS_SECRET no arquivo .env}
      JWT_REFRESH_SECRET: ${JWT_REFRESH_SECRET:?defina JWT_REFRESH_SECRET no arquivo .env}
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:8080/health/ready"]
      interval: 10s
      timeout: 5s
      retries: 12
      start_period: 20s
    networks:
      - agendapay

  postgres:
    image: postgres:16-alpine
    container_name: agendapay-postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-agendapay}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-agendapay}
      POSTGRES_DB: ${POSTGRES_DB:-agendapay}
    volumes:
      - postgres-data:/var/lib/postgresql/data
      - ./docker/postgres/init:/docker-entrypoint-initdb.d:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-agendapay} -d ${POSTGRES_DB:-agendapay}"]
      interval: 10s
      timeout: 5s
      retries: 10
      start_period: 10s
    networks:
      - agendapay

  redis:
    image: redis:7-alpine
    container_name: agendapay-redis
    restart: unless-stopped
    command:
      - redis-server
      - --appendonly
      - "yes"
      - --maxmemory
      - 256mb
      - --maxmemory-policy
      - allkeys-lru
    volumes:
      - redis-data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 10
    networks:
      - agendapay

  nginx:
    image: nginx:1.27-alpine
    container_name: agendapay-nginx
    restart: unless-stopped
    ports:
      - "${HTTP_PORT:-8088}:80"
    volumes:
      - ./docker/nginx/nginx.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      api:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost/health/live"]
      interval: 10s
      timeout: 5s
      retries: 10
      start_period: 10s
    networks:
      - agendapay

volumes:
  postgres-data:
  redis-data:

networks:
  agendapay:
    driver: bridge
~~~


## Dockerfile

~~~dockerfile
FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

COPY --from=build /app/dist ./dist

RUN addgroup -S agendapay && adduser -S agendapay -G agendapay && chown -R agendapay:agendapay /app
USER agendapay

EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=12 \
  CMD wget -qO- http://localhost:8080/health/ready || exit 1

CMD ["node", "dist/src/server.js"]
~~~


## docker > nginx > nginx.conf

~~~nginx
upstream agendapay_api {
    server api:8080;
    keepalive 16;
}

server {
    listen 80;
    server_name _;

    client_max_body_size 256k;
    gzip on;
    gzip_types application/json text/plain;

    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header Referrer-Policy "no-referrer" always;

    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Request-Id $http_x_request_id;
    proxy_set_header X-Correlation-Id $http_x_correlation_id;
    proxy_set_header Connection "";

    location = /health/live {
        proxy_pass http://agendapay_api;
        access_log off;
    }

    location = /health/ready {
        proxy_pass http://agendapay_api;
        access_log off;
    }

    location / {
        proxy_pass http://agendapay_api;
        proxy_connect_timeout 2s;
        proxy_send_timeout 30s;
        proxy_read_timeout 30s;
        proxy_next_upstream error timeout http_502 http_503 http_504;
        proxy_next_upstream_tries 2;
    }
}
~~~


## docker > postgres > init > 001_schema.sql

~~~sql
-- Esquema inicial do AgendaPay.
-- Cada contexto de dominio usa um schema proprio; outbox e inbox sao
-- tabelas tecnicas compartilhadas pelo nucleo de infraestrutura.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE SCHEMA IF NOT EXISTS usuarios;
CREATE SCHEMA IF NOT EXISTS catalogo;
CREATE SCHEMA IF NOT EXISTS agendamento;
CREATE SCHEMA IF NOT EXISTS pagamentos;
CREATE SCHEMA IF NOT EXISTS notificacoes;
CREATE SCHEMA IF NOT EXISTS outbox;
CREATE SCHEMA IF NOT EXISTS inbox;

-- Contexto: Usuarios e Profissionais
CREATE TABLE IF NOT EXISTS usuarios.usuarios (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nome text NOT NULL,
    email text NOT NULL UNIQUE,
    senha_hash text NOT NULL,
    papel text NOT NULL CHECK (papel IN ('CLIENT', 'PROFESSIONAL', 'ADMIN')),
    criado_em timestamptz NOT NULL DEFAULT now(),
    atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS usuarios.profissionais (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id uuid NOT NULL REFERENCES usuarios.usuarios (id) ON DELETE CASCADE,
    especialidade text NOT NULL,
    descricao text,
    valor_hora_centavos integer NOT NULL CHECK (valor_hora_centavos >= 0),
    criado_em timestamptz NOT NULL DEFAULT now(),
    atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS usuarios_profissionais_usuario_idx
    ON usuarios.profissionais (usuario_id);

-- Contexto: Catalogo de Servicos
CREATE TABLE IF NOT EXISTS catalogo.servicos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    profissional_id uuid NOT NULL REFERENCES usuarios.profissionais (id) ON DELETE CASCADE,
    nome text NOT NULL,
    descricao text,
    preco_centavos integer NOT NULL CHECK (preco_centavos >= 0),
    duracao_minutos integer NOT NULL CHECK (duracao_minutos BETWEEN 15 AND 480),
    ativo boolean NOT NULL DEFAULT true,
    criado_em timestamptz NOT NULL DEFAULT now(),
    atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS catalogo_servicos_profissional_idx
    ON catalogo.servicos (profissional_id);

CREATE INDEX IF NOT EXISTS catalogo_servicos_ativo_idx
    ON catalogo.servicos (ativo);

-- Projecao publica de leitura usada por outros contextos.
CREATE OR REPLACE VIEW catalogo.v_servicos_publicados AS
SELECT id, profissional_id, nome, preco_centavos, duracao_minutos, ativo
FROM catalogo.servicos;

-- Contexto: Agendamento
CREATE TABLE IF NOT EXISTS agendamento.horarios_trabalho (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    profissional_id uuid NOT NULL REFERENCES usuarios.profissionais (id) ON DELETE CASCADE,
    dia_semana smallint NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
    inicio_minuto smallint NOT NULL CHECK (inicio_minuto BETWEEN 0 AND 1439),
    fim_minuto smallint NOT NULL CHECK (fim_minuto BETWEEN 1 AND 1440),
    duracao_padrao_minutos smallint NOT NULL DEFAULT 30 CHECK (duracao_padrao_minutos BETWEEN 15 AND 480),
    criado_em timestamptz NOT NULL DEFAULT now(),
    UNIQUE (profissional_id, dia_semana, inicio_minuto),
    CHECK (fim_minuto > inicio_minuto)
);

CREATE TABLE IF NOT EXISTS agendamento.appointments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    servico_id uuid NOT NULL REFERENCES catalogo.servicos (id),
    profissional_id uuid NOT NULL REFERENCES usuarios.profissionais (id),
    cliente_id uuid NOT NULL REFERENCES usuarios.usuarios (id),
    inicio timestamptz NOT NULL,
    fim timestamptz NOT NULL,
    periodo tstzrange GENERATED ALWAYS AS (tstzrange(inicio, fim, '[)')) STORED,
    valor_centavos integer NOT NULL CHECK (valor_centavos >= 0),
    status text NOT NULL CHECK (status IN ('AGUARDANDO_PAGAMENTO', 'CONFIRMADO', 'CANCELADO', 'EXPIRADO', 'FALHO')),
    criado_em timestamptz NOT NULL DEFAULT now(),
    atualizado_em timestamptz NOT NULL DEFAULT now(),
    cancelado_em timestamptz,
    motivo_cancelamento text,
    CHECK (fim > inicio)
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'appointments_sem_conflito'
    ) THEN
        ALTER TABLE agendamento.appointments
            ADD CONSTRAINT appointments_sem_conflito
            EXCLUDE USING gist (
                profissional_id WITH =,
                periodo WITH &&
            )
            WHERE (status IN ('AGUARDANDO_PAGAMENTO', 'CONFIRMADO'));
    END IF;
END
$$;

CREATE INDEX IF NOT EXISTS agendamento_appointments_cliente_idx
    ON agendamento.appointments (cliente_id, inicio DESC);

CREATE INDEX IF NOT EXISTS agendamento_appointments_profissional_idx
    ON agendamento.appointments (profissional_id, inicio DESC);

CREATE TABLE IF NOT EXISTS agendamento.idempotencia (
    cliente_id uuid NOT NULL REFERENCES usuarios.usuarios (id),
    chave text NOT NULL,
    hash_requisicao text NOT NULL,
    agendamento_id uuid NOT NULL REFERENCES agendamento.appointments (id),
    criado_em timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (cliente_id, chave)
);

-- Contexto: Pagamentos
CREATE TABLE IF NOT EXISTS pagamentos.pagamentos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    agendamento_id uuid NOT NULL REFERENCES agendamento.appointments (id),
    usuario_id uuid NOT NULL REFERENCES usuarios.usuarios (id),
    valor_centavos integer NOT NULL CHECK (valor_centavos >= 0),
    moeda text NOT NULL DEFAULT 'BRL',
    metodo text NOT NULL,
    status text NOT NULL CHECK (status IN ('PENDENTE', 'PROCESSANDO', 'CONFIRMADO', 'FALHOU', 'REEMBOLSADO')),
    tentativas integer NOT NULL DEFAULT 0,
    gateway_referencia text,
    criado_em timestamptz NOT NULL DEFAULT now(),
    atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS pagamentos_unico_ativo_idx
    ON pagamentos.pagamentos (agendamento_id)
    WHERE status IN ('PENDENTE', 'PROCESSANDO', 'CONFIRMADO');

CREATE INDEX IF NOT EXISTS pagamentos_usuario_idx
    ON pagamentos.pagamentos (usuario_id, criado_em DESC);

CREATE TABLE IF NOT EXISTS pagamentos.idempotencia (
    usuario_id uuid NOT NULL REFERENCES usuarios.usuarios (id),
    chave text NOT NULL,
    hash_requisicao text NOT NULL,
    pagamento_id uuid NOT NULL REFERENCES pagamentos.pagamentos (id),
    criado_em timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (usuario_id, chave)
);

-- Contexto: Notificacoes
CREATE TABLE IF NOT EXISTS notificacoes.notificacoes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id uuid NOT NULL REFERENCES usuarios.usuarios (id),
    tipo text NOT NULL,
    canal text NOT NULL,
    titulo text NOT NULL,
    corpo text NOT NULL,
    status text NOT NULL DEFAULT 'PENDENTE' CHECK (status IN ('PENDENTE', 'ENVIADA', 'LIDA', 'FALHOU')),
    lida_em timestamptz,
    criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notificacoes_usuario_idx
    ON notificacoes.notificacoes (usuario_id, criado_em DESC);

-- Nucleo tecnico: outbox transacional
CREATE TABLE IF NOT EXISTS outbox.events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id uuid NOT NULL UNIQUE,
    event_type text NOT NULL,
    aggregate_type text NOT NULL,
    aggregate_id uuid NOT NULL,
    payload jsonb NOT NULL,
    correlation_id text NOT NULL,
    occurred_at timestamptz NOT NULL,
    published_at timestamptz,
    confirmed_at timestamptz,
    publish_attempts integer NOT NULL DEFAULT 0,
    last_error text,
    criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS outbox_events_pendentes_idx
    ON outbox.events (occurred_at) WHERE published_at IS NULL;

CREATE INDEX IF NOT EXISTS outbox_events_sem_confirmacao_idx
    ON outbox.events (published_at) WHERE confirmed_at IS NULL AND published_at IS NOT NULL;

-- Nucleo tecnico: inbox de confirmacao de consumo
CREATE TABLE IF NOT EXISTS inbox.consumidores (
    consumidor text NOT NULL,
    event_id uuid NOT NULL,
    event_type text NOT NULL,
    outcome text NOT NULL CHECK (outcome IN ('processado', 'duplicado', 'erro')),
    detalhe text,
    processed_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (consumidor, event_id)
);
~~~


## .env.example

~~~
# Aplicacao
NODE_ENV=development
APP_VERSION=0.1.0
HTTP_PORT=8088
PORT=8080
DATABASE_URL=postgres://agendapay:troque-esta-senha@localhost:5432/agendapay
REDIS_URL=redis://localhost:6379
API_BASE_PATH=/api/v1
LOG_LEVEL=info

# Imagem publicada pelo pipeline; o deploy usa digest.
APP_IMAGE=agendapay-api:local

# PostgreSQL
POSTGRES_USER=agendapay
POSTGRES_PASSWORD=troque-esta-senha
POSTGRES_DB=agendapay

# Redis
REDIS_ENABLED=true
CACHE_ENABLED=true
CACHE_TTL_SECONDS=120
CACHE_TTL_CATALOGO_SECONDS=300
CACHE_TTL_PROFISSIONAIS_SECONDS=600
CACHE_TTL_AGENDA_SECONDS=60

# Eventos
EVENTS_CHANNEL=agendapay.eventos
OUTBOX_POLL_INTERVAL_MS=2000
OUTBOX_BATCH_SIZE=50
RECONCILIATION_INTERVAL_MS=300000
RECONCILIATION_MAX_REPUBLISHES=3

# Autenticacao (troque os valores em qualquer ambiente real)
JWT_ACCESS_SECRET=troque-este-segredo-de-acesso-com-tamanho-minimo
JWT_REFRESH_SECRET=troque-este-segredo-de-refresh-com-tamanho-minimo
JWT_ACCESS_TTL_SECONDS=900
JWT_REFRESH_TTL_SECONDS=1209600

# Resiliencia do gateway de pagamento
GATEWAY_TIMEOUT_MS=500
GATEWAY_MAX_ATTEMPTS=3
GATEWAY_RETRY_BASE_DELAY_MS=100
CIRCUIT_BREAKER_FAILURE_THRESHOLD=50
CIRCUIT_BREAKER_WINDOW_MS=30000
CIRCUIT_BREAKER_OPEN_MS=30000
CIRCUIT_BREAKER_HALF_OPEN_CALLS=3
~~~


## package.json

~~~json
{
  "name": "agendapay-api",
  "version": "0.1.0",
  "private": true,
  "description": "API REST de agendamento de servicos com pagamentos - monolito modular em Node.js + TypeScript",
  "type": "module",
  "engines": {
    "node": ">=20"
  },
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "start": "node dist/src/server.js",
    "dev": "tsx watch src/server.ts",
    "migrate": "tsx scripts/migrate.ts",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@node-rs/argon2": "^2.0.2",
    "dotenv": "^16.4.7",
    "express": "^4.21.2",
    "ioredis": "^5.4.2",
    "jsonwebtoken": "^9.0.2",
    "pg": "^8.13.1",
    "pino": "^9.6.0",
    "uuid": "^11.0.5",
    "zod": "^3.24.1"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/jsonwebtoken": "^9.0.7",
    "@types/node": "^22.10.5",
    "@types/pg": "^8.11.10",
    "@vitest/coverage-v8": "^2.1.9",
    "tsx": "^4.19.2",
    "typescript": "^5.7.3",
    "vitest": "^2.1.8"
  }
}
~~~


## tsconfig.json

~~~json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "outDir": "dist",
    "rootDir": ".",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "forceConsistentCasingInFileNames": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "sourceMap": true
  },
  "include": ["src/**/*.ts", "tests/**/*.ts", "scripts/**/*.ts"],
  "exclude": ["node_modules", "dist"]
}
~~~


## vitest.config.ts

~~~typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    reporters: ['default']
  }
});
~~~


## .github > workflows > ci-cd.yml

~~~yaml
name: CI/CD

on:
  pull_request:
  push:
    branches:
      - main
  workflow_dispatch:

permissions:
  contents: read
  packages: write

concurrency:
  group: agendapay-${{ github.ref }}
  # Execuções de pull_request podem ser canceladas; implantações em main nunca são
  # canceladas, para que o rollback automático permaneça garantido.
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

env:
  REGISTRY: ghcr.io

jobs:
  verify:
    name: Verificar e testar
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - name: Obter código
        uses: actions/checkout@v4
      - name: Configurar Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - name: Instalar dependências
        run: npm ci
      - name: Verificar tipos
        run: npm run typecheck
      - name: Executar testes
        run: npm test -- --coverage
      - name: Publicar cobertura
        uses: actions/upload-artifact@v4
        with:
          name: coverage
          path: coverage
          if-no-files-found: error

  image:
    name: Construir e publicar imagem
    needs: verify
    if: github.event_name != 'pull_request'
    runs-on: ubuntu-latest
    timeout-minutes: 20
    permissions:
      contents: read
      packages: write
    outputs:
      digest: ${{ steps.build.outputs.digest }}
      tag: ${{ steps.nome.outputs.tag }}
    steps:
      - name: Obter código
        uses: actions/checkout@v4
      - name: Configurar Buildx
        uses: docker/setup-buildx-action@v3
      - name: Definir nome da imagem
        id: nome
        run: |
          imagem="${{ env.REGISTRY }}/$(echo '${{ github.repository }}' | tr '[:upper:]' '[:lower:]')"
          echo "tag=${imagem}:${{ github.sha }}" >> "$GITHUB_OUTPUT"
      - name: Autenticar no registro
        uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - name: Construir e publicar
        id: build
        uses: docker/build-push-action@v6
        with:
          context: .
          push: true
          tags: ${{ steps.nome.outputs.tag }}
          labels: |
            org.opencontainers.image.revision=${{ github.sha }}
            org.opencontainers.image.source=${{ github.server_url }}/${{ github.repository }}
          provenance: true

  deploy-test:
    name: Implantar em testes
    needs: image
    runs-on: ubuntu-latest
    environment: test
    timeout-minutes: 15
    steps:
      - name: Obter código
        uses: actions/checkout@v4
      - name: Implantar imagem
        id: deploy
        env:
          IMAGE: ${{ needs.image.outputs.tag }}
          IMAGE_DIGEST: ${{ needs.image.outputs.digest }}
          DEPLOY_HOST: ${{ secrets.DEPLOY_HOST }}
          DEPLOY_USER: ${{ secrets.DEPLOY_USER }}
          DEPLOY_SSH_KEY: ${{ secrets.DEPLOY_SSH_KEY }}
          SSH_KNOWN_HOSTS: ${{ secrets.SSH_KNOWN_HOSTS }}
        run: |
          if [ -z "$DEPLOY_HOST" ]; then
            echo "::notice::Ambiente de testes sem DEPLOY_HOST; a implantacao foi ignorada."
            exit 0
          fi
          install -m 600 -D /dev/null ~/.ssh/deploy_key
          printf '%s\n' "$DEPLOY_SSH_KEY" > ~/.ssh/deploy_key
          printf '%s\n' "$SSH_KNOWN_HOSTS" > ~/.ssh/known_hosts
          scp -i ~/.ssh/deploy_key scripts/deploy.sh "deploy.sh"
          scp -i ~/.ssh/deploy_key scripts/rollback.sh "rollback.sh"
          scp -i ~/.ssh/deploy_key scripts/promote.sh "promote.sh"
          ssh -i ~/.ssh/deploy_key "$DEPLOY_USER@$DEPLOY_HOST" \
            "chmod +x deploy.sh rollback.sh promote.sh && IMAGE='$IMAGE' IMAGE_DIGEST='$IMAGE_DIGEST' ./deploy.sh test"
      - name: Verificar fumaça
        env:
          TEST_ENV_URL: ${{ secrets.TEST_ENV_URL }}
        run: |
          if [ -z "$TEST_ENV_URL" ]; then
            echo "::notice::TEST_ENV_URL nao configurada; a verificacao de fumaca foi ignorada."
            exit 0
          fi
          for attempt in 1 2 3 4 5; do
            if curl --fail --silent "$TEST_ENV_URL/health/ready"; then
              exit 0
            fi
            sleep 10
          done
          exit 1
      - name: Confirmar versão
        env:
          DEPLOY_HOST: ${{ secrets.DEPLOY_HOST }}
          DEPLOY_USER: ${{ secrets.DEPLOY_USER }}
          DEPLOY_SSH_KEY: ${{ secrets.DEPLOY_SSH_KEY }}
          SSH_KNOWN_HOSTS: ${{ secrets.SSH_KNOWN_HOSTS }}
        run: |
          if [ -z "$DEPLOY_HOST" ]; then
            echo "::notice::Ambiente de testes sem DEPLOY_HOST; a confirmacao de versao foi ignorada."
            exit 0
          fi
          printf '%s\n' "$DEPLOY_SSH_KEY" > ~/.ssh/deploy_key
          printf '%s\n' "$SSH_KNOWN_HOSTS" > ~/.ssh/known_hosts
          scp -i ~/.ssh/deploy_key scripts/promote.sh "promote.sh"
          ssh -i ~/.ssh/deploy_key "$DEPLOY_USER@$DEPLOY_HOST" \
            "chmod +x promote.sh && ./promote.sh test"
      - name: Executar rollback em falha
        if: (failure() || cancelled()) && steps.deploy.outcome != 'skipped'
        env:
          DEPLOY_HOST: ${{ secrets.DEPLOY_HOST }}
          DEPLOY_USER: ${{ secrets.DEPLOY_USER }}
          DEPLOY_SSH_KEY: ${{ secrets.DEPLOY_SSH_KEY }}
          SSH_KNOWN_HOSTS: ${{ secrets.SSH_KNOWN_HOSTS }}
        run: |
          if [ -z "$DEPLOY_HOST" ]; then
            echo "::notice::Sem ambiente configurado; o rollback nao se aplica."
            exit 0
          fi
          printf '%s\n' "$DEPLOY_SSH_KEY" > ~/.ssh/deploy_key
          printf '%s\n' "$SSH_KNOWN_HOSTS" > ~/.ssh/known_hosts
          scp -i ~/.ssh/deploy_key scripts/rollback.sh "rollback.sh"
          ssh -i ~/.ssh/deploy_key "$DEPLOY_USER@$DEPLOY_HOST" \
            "chmod +x rollback.sh && ./rollback.sh test"

  deploy-production:
    name: Implantar em produção
    needs: [image, deploy-test]
    runs-on: ubuntu-latest
    environment:
      name: production
    timeout-minutes: 20
    steps:
      - name: Obter código
        uses: actions/checkout@v4
      - name: Implantar imagem
        id: deploy
        env:
          IMAGE: ${{ needs.image.outputs.tag }}
          IMAGE_DIGEST: ${{ needs.image.outputs.digest }}
          DEPLOY_HOST: ${{ secrets.DEPLOY_HOST }}
          DEPLOY_USER: ${{ secrets.DEPLOY_USER }}
          DEPLOY_SSH_KEY: ${{ secrets.DEPLOY_SSH_KEY }}
          SSH_KNOWN_HOSTS: ${{ secrets.SSH_KNOWN_HOSTS }}
        run: |
          if [ -z "$DEPLOY_HOST" ]; then
            echo "::notice::Ambiente de producao sem DEPLOY_HOST; a implantacao foi ignorada."
            exit 0
          fi
          install -m 600 -D /dev/null ~/.ssh/deploy_key
          printf '%s\n' "$DEPLOY_SSH_KEY" > ~/.ssh/deploy_key
          printf '%s\n' "$SSH_KNOWN_HOSTS" > ~/.ssh/known_hosts
          scp -i ~/.ssh/deploy_key scripts/deploy.sh "deploy.sh"
          scp -i ~/.ssh/deploy_key scripts/rollback.sh "rollback.sh"
          scp -i ~/.ssh/deploy_key scripts/promote.sh "promote.sh"
          ssh -i ~/.ssh/deploy_key "$DEPLOY_USER@$DEPLOY_HOST" \
            "chmod +x deploy.sh rollback.sh promote.sh && IMAGE='$IMAGE' IMAGE_DIGEST='$IMAGE_DIGEST' ./deploy.sh production"
      - name: Verificar aplicação
        env:
          PRODUCTION_ENV_URL: ${{ secrets.PRODUCTION_ENV_URL }}
        run: |
          if [ -z "$PRODUCTION_ENV_URL" ]; then
            echo "::notice::PRODUCTION_ENV_URL nao configurada; a verificacao da aplicacao foi ignorada."
            exit 0
          fi
          curl --fail --silent "$PRODUCTION_ENV_URL/health/ready"
      - name: Confirmar versão
        env:
          DEPLOY_HOST: ${{ secrets.DEPLOY_HOST }}
          DEPLOY_USER: ${{ secrets.DEPLOY_USER }}
          DEPLOY_SSH_KEY: ${{ secrets.DEPLOY_SSH_KEY }}
          SSH_KNOWN_HOSTS: ${{ secrets.SSH_KNOWN_HOSTS }}
        run: |
          if [ -z "$DEPLOY_HOST" ]; then
            echo "::notice::Ambiente de producao sem DEPLOY_HOST; a confirmacao de versao foi ignorada."
            exit 0
          fi
          printf '%s\n' "$DEPLOY_SSH_KEY" > ~/.ssh/deploy_key
          printf '%s\n' "$SSH_KNOWN_HOSTS" > ~/.ssh/known_hosts
          scp -i ~/.ssh/deploy_key scripts/promote.sh "promote.sh"
          ssh -i ~/.ssh/deploy_key "$DEPLOY_USER@$DEPLOY_HOST" \
            "chmod +x promote.sh && ./promote.sh production"
      - name: Executar rollback em falha
        if: (failure() || cancelled()) && steps.deploy.outcome != 'skipped'
        env:
          DEPLOY_HOST: ${{ secrets.DEPLOY_HOST }}
          DEPLOY_USER: ${{ secrets.DEPLOY_USER }}
          DEPLOY_SSH_KEY: ${{ secrets.DEPLOY_SSH_KEY }}
          SSH_KNOWN_HOSTS: ${{ secrets.SSH_KNOWN_HOSTS }}
        run: |
          if [ -z "$DEPLOY_HOST" ]; then
            echo "::notice::Sem ambiente configurado; o rollback nao se aplica."
            exit 0
          fi
          printf '%s\n' "$DEPLOY_SSH_KEY" > ~/.ssh/deploy_key
          printf '%s\n' "$SSH_KNOWN_HOSTS" > ~/.ssh/known_hosts
          scp -i ~/.ssh/deploy_key scripts/rollback.sh "rollback.sh"
          ssh -i ~/.ssh/deploy_key "$DEPLOY_USER@$DEPLOY_HOST" \
            "chmod +x rollback.sh && ./rollback.sh production"
~~~


## scripts > backup.sh

~~~bash
#!/usr/bin/env bash
set -euo pipefail

compose_file="${COMPOSE_FILE:-docker-compose.yml}"
backup_dir="${BACKUP_DIR:-./backups}"
retention_days="${RETENTION_DAYS:-14}"
timestamp="$(date -u +%Y%m%d-%H%M)"
dump_file="$backup_dir/agendapay-$timestamp.dump"

if [[ ! -f "$compose_file" ]]; then
  echo "Arquivo de composição não encontrado: $compose_file" >&2
  exit 2
fi

mkdir -p "$backup_dir"

echo "Gerando dump lógico do PostgreSQL"
docker compose -f "$compose_file" exec -T postgres \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc > "$dump_file"

sha256sum "$dump_file" > "$dump_file.sha256"

printf '{"arquivo":"%s","geradoEm":"%s","sha256":"%s"}\n' \
  "$(basename "$dump_file")" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  "$(cut -d' ' -f1 "$dump_file.sha256")" > "$backup_dir/estado.json"

echo "Removendo dumps com mais de $retention_days dias"
find "$backup_dir" -maxdepth 1 -name 'agendapay-*.dump' -mtime "+$retention_days" -delete
find "$backup_dir" -maxdepth 1 -name 'agendapay-*.dump.sha256' -mtime "+$retention_days" -delete

echo "Backup concluído: $dump_file"
~~~


## scripts > deploy.sh

~~~bash
#!/usr/bin/env bash
set -euo pipefail

environment="${1:-}"
if [[ -z "${IMAGE:-}" || -z "${IMAGE_DIGEST:-}" ]]; then
  echo "IMAGE e IMAGE_DIGEST são obrigatórios" >&2
  exit 2
fi

case "$environment" in
  test|production) ;;
  *) echo "Ambiente inválido: $environment" >&2; exit 2 ;;
esac

compose_file="${COMPOSE_FILE:-docker-compose.yml}"
if [[ ! -f "$compose_file" ]]; then
  echo "Arquivo de composição não encontrado: $compose_file" >&2
  exit 2
fi

state_dir="${STATE_DIR:-$HOME/agendapay-state}"
mkdir -p "$state_dir"

image_ref="$IMAGE"
if [[ "${IMAGE_DIGEST:-}" == sha256:* ]]; then
  image_ref="$IMAGE@$IMAGE_DIGEST"
fi

# O marcador é gravado antes de qualquer passo que possa falhar, para que o
# rollback automático reconheça que a versão válida ainda é a atual.
printf '%s\n' "$image_ref" > "$state_dir/deploying-image"
echo "Implantação em andamento registrada em $state_dir/deploying-image"

echo "Baixando imagem por digest: $image_ref"
docker pull "$image_ref"

export APP_IMAGE="$image_ref"
export APP_ENVIRONMENT="$environment"

docker compose -f "$compose_file" pull api
docker compose -f "$compose_file" up -d --no-deps api
docker compose -f "$compose_file" ps api

echo "Aguardando a verificação de saúde da aplicação"
for attempt in {1..30}; do
  status="$(docker compose -f "$compose_file" exec -T api wget -qO- http://localhost:8080/health/ready 2>/dev/null || true)"
  if [[ "$status" == *'"status":"ready"'* ]]; then
    printf '%s\n' "$image_ref" > "$state_dir/pending-image"
    rm -f "$state_dir/deploying-image"
    echo "Aplicação pronta; versão registrada como pendente em $state_dir/pending-image"
    echo "A versão só é promovida após o teste de fumaça externo"
    exit 0
  fi
  sleep 5
done

echo "A verificação de saúde não concluiu com sucesso" >&2
echo "A implantação permanece marcada em $state_dir/deploying-image para orientar o rollback" >&2
exit 1
~~~


## scripts > migrate.ts

~~~typescript
import 'dotenv/config';
import { readFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createPool } from '../src/shared/database/pool.js';
import { loadEnv } from '../src/config/env.js';

const env = loadEnv();
const pool = createPool(env.DATABASE_URL, 2);
const diretorio = resolve(process.cwd(), 'docker/postgres/init');

async function main(): Promise<void> {
  await pool.query(
    'CREATE TABLE IF NOT EXISTS public.schema_migrations (nome text PRIMARY KEY, aplicada_em timestamptz NOT NULL DEFAULT now())'
  );

  const arquivos = (await readdir(diretorio))
    .filter((arquivo) => arquivo.endsWith('.sql'))
    .sort();

  for (const arquivo of arquivos) {
    const jaAplicada = await pool.query(
      'SELECT 1 FROM public.schema_migrations WHERE nome = $1',
      [arquivo]
    );
    if (jaAplicada.rowCount && jaAplicada.rowCount > 0) {
      continue;
    }
    const sql = await readFile(join(diretorio, arquivo), 'utf8');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query(
        'INSERT INTO public.schema_migrations (nome) VALUES ($1)',
        [arquivo]
      );
      await client.query('COMMIT');
      process.stdout.write('migracao aplicada: ' + arquivo + '\n');
    } catch (erro) {
      await client.query('ROLLBACK');
      throw erro;
    } finally {
      client.release();
    }
  }
}

main()
  .then(async () => {
    await pool.end();
  })
  .catch(async (erro: unknown) => {
    process.stderr.write(
      'falha na migracao: ' +
        (erro instanceof Error ? erro.message : String(erro)) +
        '\n'
    );
    await pool.end();
    process.exit(1);
  });
~~~


## scripts > promote.sh

~~~bash
#!/usr/bin/env bash
set -euo pipefail

environment="${1:-}"
case "$environment" in
  test|production) ;;
  *) echo "Ambiente inválido: $environment" >&2; exit 2 ;;
esac

state_dir="${STATE_DIR:-$HOME/agendapay-state}"
pending_file="$state_dir/pending-image"
current_file="$state_dir/current-image"
previous_file="$state_dir/previous-image"

if [[ ! -f "$pending_file" ]]; then
  echo "Nenhuma versão pendente registrada em $pending_file" >&2
  exit 2
fi

if [[ -f "$current_file" ]]; then
  cp "$current_file" "$previous_file"
fi

mv "$pending_file" "$current_file"
echo "Versão promovida: $(cat "$current_file")"
~~~


## scripts > rollback.sh

~~~bash
#!/usr/bin/env bash
set -euo pipefail

environment="${1:-}"
case "$environment" in
  test|production) ;;
  *) echo "Ambiente inválido: $environment" >&2; exit 2 ;;
esac

compose_file="${COMPOSE_FILE:-docker-compose.yml}"
if [[ ! -f "$compose_file" ]]; then
  echo "Arquivo de composição não encontrado: $compose_file" >&2
  exit 2
fi

state_dir="${STATE_DIR:-$HOME/agendapay-state}"
pending_file="$state_dir/pending-image"
deploying_file="$state_dir/deploying-image"
current_file="$state_dir/current-image"
previous_file="$state_dir/previous-image"

if [[ -n "${ROLLBACK_IMAGE:-}" ]]; then
  target_image="$ROLLBACK_IMAGE"
  target_origin="informada em ROLLBACK_IMAGE"
elif [[ -f "$pending_file" || -f "$deploying_file" ]]; then
  # A nova versão ainda não foi promovida: a última promovida continua válida.
  if [[ ! -f "$current_file" ]]; then
    echo "Nenhuma versão promovida disponível para rollback" >&2
    exit 2
  fi
  target_image="$(cat "$current_file")"
  if [[ -f "$pending_file" ]]; then
    target_origin="current-image, pois a nova versão aguardava a promoção"
  else
    target_origin="current-image, pois a implantação ainda estava em andamento"
  fi
elif [[ -f "$previous_file" ]]; then
  # A versão problemática já foi promovida: a anterior é a válida.
  target_image="$(cat "$previous_file")"
  target_origin="previous-image, pois a versão problemática já havia sido promovida"
else
  echo "Nenhuma versão anterior disponível para rollback em $state_dir" >&2
  exit 2
fi

echo "Reimplantando a versão anterior ($target_origin): $target_image"

export APP_IMAGE="$target_image"
export APP_ENVIRONMENT="$environment"

docker compose -f "$compose_file" pull api
docker compose -f "$compose_file" up -d --no-deps api

for attempt in {1..30}; do
  status="$(docker compose -f "$compose_file" exec -T api wget -qO- http://localhost:8080/health/ready 2>/dev/null || true)"
  if [[ "$status" == *'"status":"ready"'* ]]; then
    rm -f "$pending_file" "$deploying_file"
    printf '%s\n' "$target_image" > "$current_file"
    printf '%s\n' "$target_image" > "$previous_file"
    echo "Rollback concluído; versão restaurada registrada em current-image e previous-image"
    exit 0
  fi
  sleep 5
done

echo "Rollback implantado, mas a verificação de saúde não foi confirmada" >&2
exit 1
~~~


## src > app.ts

~~~typescript
import express, { type Express, type Request, type Response } from 'express';
import type { Pool } from 'pg';
import type { Redis } from 'ioredis';
import type { AppEnv } from './config/env.js';
import type { AppLogger } from './shared/logger/logger.js';
import {
  errorHandlerMiddleware,
  notFoundHandler
} from './shared/http/error-handler.middleware.js';
import { requestContextMiddleware } from './shared/http/request-context.middleware.js';
import type { TokenConfig } from './shared/http/auth.middleware.js';
import { criarRotasAgendamento } from './modules/agendamento/presentation/agendamento.routes.js';
import type { AgendamentoService } from './modules/agendamento/application/agendamento.service.js';
import { criarRotasPagamentos } from './modules/pagamentos/presentation/pagamento.routes.js';
import type { PagamentoService } from './modules/pagamentos/application/pagamento.service.js';
import { criarRotasAuth } from './modules/usuarios/presentation/auth.routes.js';
import type { AuthService } from './modules/usuarios/application/auth.service.js';
import { criarRotasServicos } from './modules/catalogo/presentation/servico.routes.js';
import type { ServicoService } from './modules/catalogo/application/servico.service.js';
import { criarRotasNotificacoes } from './modules/notificacoes/presentation/notificacao.routes.js';
import type { NotificacaoService } from './modules/notificacoes/application/notificacao.service.js';

export interface DependenciasApp {
  env: AppEnv;
  logger: AppLogger;
  pool: Pool;
  redis: Redis;
  tokenConfig: TokenConfig;
  authService: AuthService;
  servicoService: ServicoService;
  agendamentoService: AgendamentoService;
  pagamentoService: PagamentoService;
  notificacaoService: NotificacaoService;
}

export function createApp(deps: DependenciasApp): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));
  app.use(requestContextMiddleware(deps.logger));

  app.get('/health/live', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', service: 'agendapay-api' });
  });

  app.get('/health/ready', async (_req: Request, res: Response) => {
    const verificacoes: Record<string, string> = {};
    let pronto = true;

    try {
      await deps.pool.query('SELECT 1');
      verificacoes['postgresql'] = 'ok';
    } catch {
      verificacoes['postgresql'] = 'falha';
      pronto = false;
    }

    try {
      const resposta = await deps.redis.ping();
      verificacoes['redis'] = resposta === 'PONG' ? 'ok' : 'falha';
      if (resposta !== 'PONG') pronto = false;
    } catch {
      verificacoes['redis'] = 'falha';
      pronto = false;
    }

    res.status(pronto ? 200 : 503).json({
      status: pronto ? 'ready' : 'degraded',
      checks: verificacoes
    });
  });

  const base = deps.env.API_BASE_PATH;
  app.use(base + '/auth', criarRotasAuth(deps.authService, deps.tokenConfig));
  app.use(base, criarRotasServicos(deps.servicoService, deps.tokenConfig));
  app.use(base, criarRotasAgendamento(deps.agendamentoService, deps.tokenConfig));
  app.use(base, criarRotasPagamentos(deps.pagamentoService, deps.tokenConfig));
  app.use(
    base,
    criarRotasNotificacoes(deps.notificacaoService, deps.tokenConfig)
  );

  app.use(notFoundHandler);
  app.use(errorHandlerMiddleware);

  return app;
}
~~~


## src > config > env.ts

~~~typescript
import { z } from 'zod';

const booleanFlag = z
  .enum(['true', 'false'])
  .default('true')
  .transform((value) => value === 'true');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_VERSION: z.string().default('0.1.0'),
  PORT: z.coerce.number().int().positive().default(8080),
  API_BASE_PATH: z.string().startsWith('/').default('/api/v1'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  DATABASE_URL: z
    .string()
    .default('postgres://agendapay:agendapay@localhost:5432/agendapay'),
  DATABASE_POOL_MAX: z.coerce.number().int().positive().default(10),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  CACHE_ENABLED: booleanFlag,
  CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(120),
  CACHE_TTL_CATALOGO_SECONDS: z.coerce.number().int().positive().default(300),
  CACHE_TTL_PROFISSIONAIS_SECONDS: z.coerce.number().int().positive().default(600),
  CACHE_TTL_AGENDA_SECONDS: z.coerce.number().int().positive().default(60),
  EVENTS_CHANNEL: z.string().default('agendapay.eventos'),
  OUTBOX_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(2000),
  OUTBOX_BATCH_SIZE: z.coerce.number().int().positive().default(50),
  RECONCILIATION_INTERVAL_MS: z.coerce.number().int().positive().default(300000),
  RECONCILIATION_MAX_REPUBLISHES: z.coerce.number().int().positive().default(3),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('segredo-de-desenvolvimento-acesso'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('segredo-de-desenvolvimento-refresh'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().positive().default(1209600),
  GATEWAY_TIMEOUT_MS: z.coerce.number().int().positive().default(500),
  GATEWAY_MAX_ATTEMPTS: z.coerce.number().int().positive().default(3),
  GATEWAY_RETRY_BASE_DELAY_MS: z.coerce.number().int().positive().default(100),
  CIRCUIT_BREAKER_FAILURE_THRESHOLD: z.coerce.number().int().positive().default(50),
  CIRCUIT_BREAKER_WINDOW_MS: z.coerce.number().int().positive().default(30000),
  CIRCUIT_BREAKER_OPEN_MS: z.coerce.number().int().positive().default(30000),
  CIRCUIT_BREAKER_HALF_OPEN_CALLS: z.coerce.number().int().positive().default(3)
});

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const resumo = parsed.error.issues
      .map((issue) => issue.path.join('.') + ': ' + issue.message)
      .join('; ');
    throw new Error('Configuração de ambiente inválida: ' + resumo);
  }
  return parsed.data;
}
~~~


## src > modules > agendamento > application > agendamento.service.ts

~~~typescript
import { createHash, randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import type { CacheAside } from '../../../shared/cache/cache-aside.js';
import { cacheKeys } from '../../../shared/cache/cache-keys.js';
import { IdempotenciaConflitanteError, RecursoNaoEncontradoError } from '../../../shared/errors/concrete-errors.js';
import { EVENT_NAMES } from '../../../shared/events/event-names.js';
import { buildEnvelope } from '../../../shared/events/event-envelope.js';
import { OutboxRepository } from '../../../shared/events/outbox-repository.js';
import type { AppLogger } from '../../../shared/logger/logger.js';
import { withTransaction } from '../../../shared/database/pool.js';
import { HorarioInvalidoError, ServicoIndisponivelError } from '../domain/errors.js';
import { AgendamentoRepository } from '../infrastructure/agendamento-repository.js';
import type {
  CancelarAgendamentoDto,
  CriarAgendamentoDto,
  ListarAgendamentosDto
} from './dto/agendamento.dto.js';

export interface ContextoRequisicao {
  requestId: string;
  correlationId: string;
  clienteId: string;
  profissionalId?: string;
  role: 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';
}

export interface AgendamentoResumido {
  id: string;
  servicoId: string;
  profissionalId: string;
  clienteId: string;
  inicio: string;
  fim: string;
  valorCentavos: number;
  status: string;
  criadoEm: string;
}

export class AgendamentoService {
  constructor(
    private readonly deps: {
      pool: Pool;
      repositorio: AgendamentoRepository;
      outbox: OutboxRepository;
      cache: CacheAside;
      logger: AppLogger;
      ttlAgendaSegundos: number;
    }
  ) {}

  async criar(
    dto: CriarAgendamentoDto,
    contexto: ContextoRequisicao
  ): Promise<AgendamentoResumido> {
    const hash = this.hashRequisicao(dto);

    const resultado = await withTransaction(this.deps.pool, async (client) => {
      const existente = await this.deps.repositorio.buscarIdempotencia(
        contexto.clienteId,
        dto.idempotencyKey,
        client
      );
      if (existente) {
        if (existente.hash_requisicao !== hash) {
          throw new IdempotenciaConflitanteError(dto.idempotencyKey);
        }
        const anterior = await this.deps.repositorio.consultarPorId(
          existente.agendamento_id,
          client
        );
        if (anterior) {
          return { agendamento: anterior, repetido: true };
        }
      }

      const servico = await this.deps.repositorio.servicoPublico(dto.servicoId, client);
      if (!servico || !servico.ativo) {
        throw new ServicoIndisponivelError({ servicoId: dto.servicoId });
      }

      const inicio = new Date(dto.inicio);
      if (Number.isNaN(inicio.getTime())) {
        throw new HorarioInvalidoError({ inicio: dto.inicio });
      }
      const fim = new Date(inicio.getTime() + servico.duracao_minutos * 60_000);

      const criado = await this.deps.repositorio.criar(
        {
          id: randomUUID(),
          servicoId: servico.id,
          profissionalId: servico.profissional_id,
          clienteId: contexto.clienteId,
          inicio,
          fim,
          valorCentavos: servico.preco_centavos
        },
        client
      );

      await this.deps.repositorio.registrarIdempotencia(
        {
          clienteId: contexto.clienteId,
          chave: dto.idempotencyKey,
          hashRequisicao: hash,
          agendamentoId: criado.id
        },
        client
      );

      const envelope = buildEnvelope({
        type: EVENT_NAMES.AGENDAMENTO_CRIADO,
        aggregateId: criado.id,
        aggregateType: 'Agendamento',
        correlationId: contexto.correlationId,
        payload: {
          agendamentoId: criado.id,
          servicoId: criado.servico_id,
          profissionalId: criado.profissional_id,
          clienteId: criado.cliente_id,
          inicio: criado.inicio.toISOString(),
          fim: criado.fim.toISOString(),
          valorCentavos: criado.valor_centavos,
          moeda: 'BRL'
        }
      });
      await this.deps.outbox.enqueue(client, envelope);

      return { agendamento: criado, repetido: false };
    });

    if (resultado.repetido) {
      this.deps.logger.info(
        {
          message: 'aplicacao.agendamento_idempotente',
          agendamentoId: resultado.agendamento.id,
          idempotencyKey: dto.idempotencyKey
        },
        'requisição repetida devolve o agendamento existente'
      );
      return this.paraResumido(resultado.agendamento);
    }

    await this.invalidarDisponibilidade(resultado.agendamento.profissional_id);

    this.deps.logger.info(
      {
        message: 'agendamento.criado',
        agendamentoId: resultado.agendamento.id,
        profissionalId: resultado.agendamento.profissional_id,
        valorCentavos: resultado.agendamento.valor_centavos
      },
      'agendamento criado'
    );

    return this.paraResumido(resultado.agendamento);
  }

  async listar(
    dto: ListarAgendamentosDto,
    contexto: ContextoRequisicao
  ): Promise<{ itens: AgendamentoResumido[]; total: number; pagina: number; tamanho: number }> {
    const filtro =
      contexto.role === 'PROFESSIONAL'
        ? { profissionalId: contexto.profissionalId, status: dto.status }
        : contexto.role === 'ADMIN'
          ? { status: dto.status }
          : { clienteId: contexto.clienteId, status: dto.status };

    const pagina = await this.deps.repositorio.listar({
      ...filtro,
      pagina: dto.pagina,
      tamanho: dto.tamanho
    });

    return {
      itens: pagina.itens.map((item) => this.paraResumido(item)),
      total: pagina.total,
      pagina: dto.pagina,
      tamanho: dto.tamanho
    };
  }

  async consultar(
    id: string,
    contexto: ContextoRequisicao
  ): Promise<AgendamentoResumido> {
    const agendamento = await this.deps.repositorio.consultarPorId(id);
    if (!agendamento) {
      throw new RecursoNaoEncontradoError('Agendamento', id);
    }
    const autorizado =
      contexto.role === 'ADMIN' ||
      agendamento.cliente_id === contexto.clienteId ||
      agendamento.profissional_id === contexto.profissionalId;
    if (!autorizado) {
      throw new RecursoNaoEncontradoError('Agendamento', id);
    }
    return this.paraResumido(agendamento);
  }

  async cancelar(
    id: string,
    dto: CancelarAgendamentoDto,
    contexto: ContextoRequisicao
  ): Promise<AgendamentoResumido> {
    const canceladoEm = new Date();

    const resultado = await withTransaction(this.deps.pool, async (client) => {
      const agendamento = await this.deps.repositorio.consultarPorId(id, client);
      if (!agendamento) {
        throw new RecursoNaoEncontradoError('Agendamento', id);
      }
      const autorizado =
        contexto.role === 'ADMIN' ||
        agendamento.cliente_id === contexto.clienteId ||
        agendamento.profissional_id === contexto.profissionalId;
      if (!autorizado) {
        throw new RecursoNaoEncontradoError('Agendamento', id);
      }
      if (agendamento.status === 'CANCELADO') {
        return { agendamento, atualizado: null, cancelado: false };
      }
      if (agendamento.status === 'EXPIRADO' || agendamento.status === 'FALHO') {
        throw new RecursoNaoEncontradoError('Agendamento', id);
      }

      const atualizado = await this.deps.repositorio.atualizarStatus(
        id,
        'CANCELADO',
        { canceladoEm, motivoCancelamento: dto.motivo },
        client
      );
      const envelope = buildEnvelope({
        type: EVENT_NAMES.AGENDAMENTO_CANCELADO,
        aggregateId: id,
        aggregateType: 'Agendamento',
        correlationId: contexto.correlationId,
        payload: {
          agendamentoId: id,
          clienteId: agendamento.cliente_id,
          profissionalId: agendamento.profissional_id,
          servicoId: agendamento.servico_id,
          motivo: dto.motivo,
          canceladoEm: canceladoEm.toISOString()
        }
      });
      await this.deps.outbox.enqueue(client, envelope);
      return { agendamento, atualizado, cancelado: true };
    });

    if (!resultado.cancelado) {
      return this.paraResumido(resultado.agendamento);
    }

    await this.invalidarDisponibilidade(resultado.agendamento.profissional_id);

    this.deps.logger.info(
      { message: 'agendamento.cancelado', agendamentoId: id },
      'agendamento cancelado'
    );

    return this.paraResumido(
      resultado.atualizado ?? { ...resultado.agendamento, status: 'CANCELADO', cancelado_em: canceladoEm }
    );
  }

  async disponibilidade(
    profissionalId: string,
    data: string
  ): Promise<{ data: string; slots: string[] }> {
    const chave = cacheKeys.disponibilidade(profissionalId, data);
    const resultado = await this.deps.cache.getOrSet(
      chave,
      async () => {
        const dia = new Date(data + 'T00:00:00.000Z');
        const diaSemana = dia.getUTCDay();
        const horarios = await this.deps.repositorio.horariosDeTrabalho(
          profissionalId,
          diaSemana
        );
        if (horarios.length === 0) {
          return { data, slots: [] as string[] };
        }
        const ocupados = await this.deps.repositorio.occupiedSlots(profissionalId, dia);
        const slots: string[] = [];
        for (const horario of horarios) {
          const duracao = horario.duracao_padrao_minutos * 60_000;
          for (
            let minuto = horario.inicio_minuto;
            minuto + horario.duracao_padrao_minutos <= horario.fim_minuto;
            minuto += horario.duracao_padrao_minutos
          ) {
            const inicio = new Date(dia.getTime() + minuto * 60_000);
            const fim = new Date(inicio.getTime() + duracao);
            const conflito = ocupados.some(
              (ocupado) => ocupado.inicio < fim && ocupado.fim > inicio
            );
            if (!conflito) {
              slots.push(inicio.toISOString());
            }
          }
        }
        return { data, slots };
      },
      { ttlSeconds: this.deps.ttlAgendaSegundos }
    );
    return resultado.valor;
  }

  private async invalidarDisponibilidade(profissionalId: string): Promise<void> {
    await this.deps.cache.invalidateByPrefix(cacheKeys.disponibilidadePrefixo(profissionalId));
  }

  private hashRequisicao(dto: CriarAgendamentoDto): string {
    return createHash('sha256')
      .update(JSON.stringify({ servicoId: dto.servicoId, inicio: dto.inicio }))
      .digest('hex');
  }

  private paraResumido(row: {
    id: string;
    servico_id: string;
    profissional_id: string;
    cliente_id: string;
    inicio: Date;
    fim: Date;
    valor_centavos: number;
    status: string;
    criado_em: Date;
  }): AgendamentoResumido {
    return {
      id: row.id,
      servicoId: row.servico_id,
      profissionalId: row.profissional_id,
      clienteId: row.cliente_id,
      inicio: row.inicio.toISOString(),
      fim: row.fim.toISOString(),
      valorCentavos: row.valor_centavos,
      status: row.status,
      criadoEm: row.criado_em.toISOString()
    };
  }
}
~~~


## src > modules > agendamento > application > consumidores-agendamento.ts

~~~typescript
import type { Pool } from 'pg';
import type { CacheAside } from '../../../shared/cache/cache-aside.js';
import { cacheKeys } from '../../../shared/cache/cache-keys.js';
import type { EventSubscriber } from '../../../shared/events/event-subscriber.js';
import type { AppLogger } from '../../../shared/logger/logger.js';
import { EVENT_NAMES } from '../../../shared/events/event-names.js';

/**
 * Consumidor do contexto de Agendamento: reage ao resultado do pagamento
 * para manter o estado da reserva. A comunicacao acontece por evento, sem
 * acesso direto a tabelas do contexto de Pagamentos.
 *
 * Quando o pagamento falha, a reserva deixa de ocupar o horario do profissional.
 * Por isso o consumidor invalida o cache de disponibilidade do profissional,
 * obtido no proprio UPDATE, para que o horario liberado volte a aparecer sem
 * depender da expiracao por TTL.
 */
export function registrarConsumidorAgendamento(
  subscriber: EventSubscriber,
  pool: Pool,
  cache: CacheAside,
  logger: AppLogger
): void {
  subscriber.on(EVENT_NAMES.PAGAMENTO_CONFIRMADO, async (envelope) => {
    const agendamentoId = String(envelope.payload['agendamentoId'] ?? '');
    await pool.query(
      "UPDATE agendamento.appointments SET status = 'CONFIRMADO', atualizado_em = now() " +
        "WHERE id = $1 AND status = 'AGUARDANDO_PAGAMENTO'",
      [agendamentoId]
    );
    logger.info(
      { message: 'aplicacao.agendamento_confirmado_por_pagamento', agendamentoId },
      'agendamento confirmado após pagamento'
    );
  }, 'agendamento');

  subscriber.on(EVENT_NAMES.PAGAMENTO_FALHOU, async (envelope) => {
    const agendamentoId = String(envelope.payload['agendamentoId'] ?? '');
    const resultado = await pool.query<{ profissional_id: string }>(
      "UPDATE agendamento.appointments SET status = 'FALHO', atualizado_em = now() " +
        "WHERE id = $1 AND status = 'AGUARDANDO_PAGAMENTO' " +
        'RETURNING profissional_id',
      [agendamentoId]
    );
    const profissionalId = resultado.rows[0]?.profissional_id;
    if (profissionalId) {
      await cache.invalidateByPrefix(cacheKeys.disponibilidadePrefixo(profissionalId));
    }
    logger.warn(
      {
        message: 'aplicacao.agendamento_falhou_por_pagamento',
        agendamentoId,
        profissionalId: profissionalId ?? null
      },
      'agendamento marcado como falho após recusa de pagamento'
    );
  }, 'agendamento');
}
~~~


## src > modules > agendamento > application > dto > agendamento.dto.ts

~~~typescript
import { z } from 'zod';

export const criarAgendamentoSchema = z.object({
  servicoId: z.string().uuid('servicoId deve ser um UUID'),
  inicio: z.string().datetime({ offset: true }),
  idempotencyKey: z.string().min(8).max(128)
});

export const listarAgendamentosSchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  tamanho: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(['AGUARDANDO_PAGAMENTO', 'CONFIRMADO', 'CANCELADO', 'EXPIRADO', 'FALHO'])
    .optional()
});

export const cancelarAgendamentoSchema = z.object({
  motivo: z.string().min(3).max(500)
});

export const consultarDisponibilidadeSchema = z.object({
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'data deve estar no formato AAAA-MM-DD')
});

export type CriarAgendamentoDto = z.infer<typeof criarAgendamentoSchema>;
export type ListarAgendamentosDto = z.infer<typeof listarAgendamentosSchema>;
export type CancelarAgendamentoDto = z.infer<typeof cancelarAgendamentoSchema>;
export type ConsultarDisponibilidadeDto = z.infer<typeof consultarDisponibilidadeSchema>;
~~~


## src > modules > agendamento > domain > agendamento.ts

~~~typescript
export type StatusAgendamento =
  | 'AGUARDANDO_PAGAMENTO'
  | 'CONFIRMADO'
  | 'CANCELADO'
  | 'EXPIRADO'
  | 'FALHO';

export interface AgendamentoProps {
  id: string;
  servicoId: string;
  profissionalId: string;
  clienteId: string;
  inicio: Date;
  fim: Date;
  valorCentavos: number;
  status: StatusAgendamento;
  criadoEm: Date;
  canceladoEm?: Date | null;
  motivoCancelamento?: string | null;
}

export interface ResultadoTransicao {
  alterado: boolean;
  motivo?: string;
}

const STATUS_FINAIS: StatusAgendamento[] = ['CANCELADO', 'EXPIRADO', 'FALHO'];

export class Agendamento {
  private constructor(private props: AgendamentoProps) {}

  static criar(dados: {
    id: string;
    servicoId: string;
    profissionalId: string;
    clienteId: string;
    inicio: Date;
    fim: Date;
    valorCentavos: number;
  }): Agendamento {
    if (dados.fim <= dados.inicio) {
      throw new Error('Intervalo de tempo inválido');
    }
    if (dados.valorCentavos < 0) {
      throw new Error('Valor inválido');
    }
    return new Agendamento({
      ...dados,
      status: 'AGUARDANDO_PAGAMENTO',
      criadoEm: new Date()
    });
  }

  static restaurar(props: AgendamentoProps): Agendamento {
    return new Agendamento(props);
  }

  get id(): string {
    return this.props.id;
  }

  get status(): StatusAgendamento {
    return this.props.status;
  }

  get inicio(): Date {
    return this.props.inicio;
  }

  get fim(): Date {
    return this.props.fim;
  }

  get valorCentavos(): number {
    return this.props.valorCentavos;
  }

  get clienteId(): string {
    return this.props.clienteId;
  }

  get profissionalId(): string {
    return this.props.profissionalId;
  }

  get servicoId(): string {
    return this.props.servicoId;
  }

  confirmarPagamento(): ResultadoTransicao {
    if (this.props.status !== 'AGUARDANDO_PAGAMENTO') {
      return {
        alterado: false,
        motivo: 'Agendamento não está aguardando pagamento'
      };
    }
    this.props = { ...this.props, status: 'CONFIRMADO' };
    return { alterado: true };
  }

  cancelar(motivo: string): ResultadoTransicao {
    if (STATUS_FINAIS.includes(this.props.status)) {
      return {
        alterado: false,
        motivo: 'Agendamento em estado final não pode ser cancelado'
      };
    }
    this.props = {
      ...this.props,
      status: 'CANCELADO',
      canceladoEm: new Date(),
      motivoCancelamento: motivo
    };
    return { alterado: true };
  }

  expirar(): ResultadoTransicao {
    if (this.props.status !== 'AGUARDANDO_PAGAMENTO') {
      return { alterado: false, motivo: 'Agendamento não expira neste estado' };
    }
    this.props = { ...this.props, status: 'EXPIRADO' };
    return { alterado: true };
  }

  toSnapshot(): AgendamentoProps {
    return { ...this.props };
  }
}
~~~


## src > modules > agendamento > domain > errors.ts

~~~typescript
import { DomainError } from '../../../shared/errors/base-error.js';

export class ConflitoDeAgendaError extends DomainError {
  readonly code = 'SCHEDULE_CONFLICT';
  readonly statusCode = 409;
  constructor(detalhes: Record<string, unknown>) {
    super('O profissional já possui reserva neste intervalo', detalhes);
  }
}

export class ServicoIndisponivelError extends DomainError {
  readonly code = 'SERVICE_UNAVAILABLE';
  readonly statusCode = 422;
  constructor(detalhes: Record<string, unknown>) {
    super('Serviço indisponível para agendamento', detalhes);
  }
}

export class HorarioInvalidoError extends DomainError {
  readonly code = 'INVALID_SCHEDULE';
  readonly statusCode = 422;
  constructor(detalhes: Record<string, unknown>) {
    super('Horário inválido para o agendamento', detalhes);
  }
}
~~~


## src > modules > agendamento > infrastructure > agendamento-repository.ts

~~~typescript
import type { Pool, PoolClient } from 'pg';
import { ConflitoDeAgendaError } from '../domain/errors.js';

export interface AgendamentoRow {
  id: string;
  servico_id: string;
  profissional_id: string;
  cliente_id: string;
  inicio: Date;
  fim: Date;
  valor_centavos: number;
  status: string;
  criado_em: Date;
  cancelado_em: Date | null;
  motivo_cancelamento: string | null;
}

export interface ServicoPublicoRow {
  id: string;
  profissional_id: string;
  nome: string;
  preco_centavos: number;
  duracao_minutos: number;
  ativo: boolean;
}

export interface HorarioTrabalhoRow {
  profissional_id: string;
  dia_semana: number;
  inicio_minuto: number;
  fim_minuto: number;
  duracao_padrao_minutos: number;
}

export interface AgendamentoPaginado {
  itens: AgendamentoRow[];
  total: number;
}

interface ErroPostgres {
  code?: string;
  constraint?: string;
}

export class AgendamentoRepository {
  constructor(private readonly pool: Pool) {}

  async criar(
    dados: {
      id: string;
      servicoId: string;
      profissionalId: string;
      clienteId: string;
      inicio: Date;
      fim: Date;
      valorCentavos: number;
    },
    client?: PoolClient
  ): Promise<AgendamentoRow> {
    const executor = client ?? this.pool;
    try {
      const resultado = await executor.query<AgendamentoRow>(
        'INSERT INTO agendamento.appointments ' +
          '(id, servico_id, profissional_id, cliente_id, inicio, fim, valor_centavos, status) ' +
          'VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ' +
          'RETURNING id, servico_id, profissional_id, cliente_id, inicio, fim, valor_centavos, status, criado_em, cancelado_em, motivo_cancelamento',
        [
          dados.id,
          dados.servicoId,
          dados.profissionalId,
          dados.clienteId,
          dados.inicio,
          dados.fim,
          dados.valorCentavos,
          'AGUARDANDO_PAGAMENTO'
        ]
      );
      return resultado.rows[0] as AgendamentoRow;
    } catch (erro) {
      const postgres = erro as ErroPostgres;
      if (postgres.code === '23P01') {
        throw new ConflitoDeAgendaError({
          profissionalId: dados.profissionalId,
          inicio: dados.inicio.toISOString(),
          fim: dados.fim.toISOString()
        });
      }
      throw erro;
    }
  }

  async consultarPorId(id: string, client?: PoolClient): Promise<AgendamentoRow | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<AgendamentoRow>(
      'SELECT id, servico_id, profissional_id, cliente_id, inicio, fim, valor_centavos, status, criado_em, cancelado_em, motivo_cancelamento ' +
        'FROM agendamento.appointments WHERE id = $1',
      [id]
    );
    return resultado.rows[0] ?? null;
  }

  async listar(
    filtros: {
      clienteId?: string;
      profissionalId?: string;
      status?: string;
      pagina: number;
      tamanho: number;
    },
    client?: PoolClient
  ): Promise<AgendamentoPaginado> {
    const executor = client ?? this.pool;
    const condicoes: string[] = [];
    const valores: unknown[] = [];
    if (filtros.clienteId) {
      valores.push(filtros.clienteId);
      condicoes.push('cliente_id = $' + valores.length);
    }
    if (filtros.profissionalId) {
      valores.push(filtros.profissionalId);
      condicoes.push('profissional_id = $' + valores.length);
    }
    if (filtros.status) {
      valores.push(filtros.status);
      condicoes.push('status = $' + valores.length);
    }
    const where = condicoes.length > 0 ? 'WHERE ' + condicoes.join(' AND ') : '';
    const offset = (filtros.pagina - 1) * filtros.tamanho;

    const total = await executor.query<{ total: string }>(
      'SELECT count(*)::text AS total FROM agendamento.appointments ' + where,
      valores
    );
    const itens = await executor.query<AgendamentoRow>(
      'SELECT id, servico_id, profissional_id, cliente_id, inicio, fim, valor_centavos, status, criado_em, cancelado_em, motivo_cancelamento ' +
        'FROM agendamento.appointments ' +
        where +
        ' ORDER BY inicio DESC LIMIT $' +
        (valores.length + 1) +
        ' OFFSET $' +
        (valores.length + 2),
      [...valores, filtros.tamanho, offset]
    );
    return {
      itens: itens.rows,
      total: Number(total.rows[0]?.total ?? 0)
    };
  }

  async atualizarStatus(
    id: string,
    status: string,
    extras: { canceladoEm?: Date; motivoCancelamento?: string } = {},
    client?: PoolClient
  ): Promise<AgendamentoRow | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<AgendamentoRow>(
      'UPDATE agendamento.appointments SET status = $2, cancelado_em = COALESCE($3, cancelado_em), ' +
        'motivo_cancelamento = COALESCE($4, motivo_cancelamento), atualizado_em = now() ' +
        'WHERE id = $1 ' +
        'RETURNING id, servico_id, profissional_id, cliente_id, inicio, fim, valor_centavos, status, criado_em, cancelado_em, motivo_cancelamento',
      [id, status, extras.canceladoEm ?? null, extras.motivoCancelamento ?? null]
    );
    return resultado.rows[0] ?? null;
  }

  async servicoPublico(
    servicoId: string,
    client?: PoolClient
  ): Promise<ServicoPublicoRow | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<ServicoPublicoRow>(
      'SELECT id, profissional_id, nome, preco_centavos, duracao_minutos, ativo FROM catalogo.v_servicos_publicados WHERE id = $1',
      [servicoId]
    );
    return resultado.rows[0] ?? null;
  }

  async horariosDeTrabalho(
    profissionalId: string,
    diaSemana: number,
    client?: PoolClient
  ): Promise<HorarioTrabalhoRow[]> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<HorarioTrabalhoRow>(
      'SELECT profissional_id, dia_semana, inicio_minuto, fim_minuto, duracao_padrao_minutos ' +
        'FROM agendamento.horarios_trabalho WHERE profissional_id = $1 AND dia_semana = $2',
      [profissionalId, diaSemana]
    );
    return resultado.rows;
  }

  async occupiedSlots(
    profissionalId: string,
    dia: Date,
    client?: PoolClient
  ): Promise<{ inicio: Date; fim: Date }[]> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<{ inicio: Date; fim: Date }>(
      "SELECT inicio, fim FROM agendamento.appointments " +
        "WHERE profissional_id = $1 AND status IN ('AGUARDANDO_PAGAMENTO', 'CONFIRMADO') " +
        'AND inicio >= $2 AND inicio < $3',
      [profissionalId, dia, new Date(dia.getTime() + 24 * 60 * 60 * 1000)]
    );
    return resultado.rows;
  }

  async registrarIdempotencia(
    dados: {
      clienteId: string;
      chave: string;
      hashRequisicao: string;
      agendamentoId: string;
    },
    client?: PoolClient
  ): Promise<void> {
    const executor = client ?? this.pool;
    await executor.query(
      'INSERT INTO agendamento.idempotencia (cliente_id, chave, hash_requisicao, agendamento_id) ' +
        'VALUES ($1, $2, $3, $4) ON CONFLICT (cliente_id, chave) DO NOTHING',
      [dados.clienteId, dados.chave, dados.hashRequisicao, dados.agendamentoId]
    );
  }

  async buscarIdempotencia(
    clienteId: string,
    chave: string,
    client?: PoolClient
  ): Promise<{
    hash_requisicao: string;
    agendamento_id: string;
  } | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<{
      hash_requisicao: string;
      agendamento_id: string;
    }>(
      'SELECT hash_requisicao, agendamento_id FROM agendamento.idempotencia WHERE cliente_id = $1 AND chave = $2',
      [clienteId, chave]
    );
    return resultado.rows[0] ?? null;
  }
}
~~~


## src > modules > agendamento > presentation > agendamento.controller.ts

~~~typescript
import type { Request, Response } from 'express';
import { asyncHandler } from '../../../shared/http/async-handler.js';
import { OperacaoNaoPermitidaError } from '../../../shared/errors/concrete-errors.js';
import {
  cancelarAgendamentoSchema,
  consultarDisponibilidadeSchema,
  criarAgendamentoSchema,
  listarAgendamentosSchema,
  type CancelarAgendamentoDto,
  type CriarAgendamentoDto,
  type ListarAgendamentosDto
} from '../application/dto/agendamento.dto.js';
import {
  AgendamentoService,
  type ContextoRequisicao
} from '../application/agendamento.service.js';

export function contextoDaRequisicao(req: Request): ContextoRequisicao {
  if (!req.auth) {
    throw new OperacaoNaoPermitidaError('usuário não autenticado');
  }
  return {
    requestId: req.requestId,
    correlationId: req.correlationId,
    clienteId: req.auth.userId,
    ...(req.auth.professionalId
      ? { profissionalId: req.auth.professionalId }
      : {}),
    role: req.auth.role
  };
}

export function criarControladorAgendamento(service: AgendamentoService) {
  return {
    listar: asyncHandler(async (req: Request, res: Response) => {
      const dto: ListarAgendamentosDto = listarAgendamentosSchema.parse(req.query);
      const resultado = await service.listar(dto, contextoDaRequisicao(req));
      res.status(200).json(resultado);
    }),

    criar: asyncHandler(async (req: Request, res: Response) => {
      const corpo = criarAgendamentoSchema.parse(req.body);
      const chave = req.header('idempotency-key') ?? corpo.idempotencyKey;
      const dto: CriarAgendamentoDto = { ...corpo, idempotencyKey: chave };
      const agendamento = await service.criar(dto, contextoDaRequisicao(req));
      res.status(201).json(agendamento);
    }),

    consultar: asyncHandler(async (req: Request, res: Response) => {
      const id = req.params['appointmentId'];
      const agendamento = await service.consultar(
        String(id),
        contextoDaRequisicao(req)
      );
      res.status(200).json(agendamento);
    }),

    cancelar: asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params['appointmentId']);
      const dto: CancelarAgendamentoDto = cancelarAgendamentoSchema.parse(req.body);
      const agendamento = await service.cancelar(id, dto, contextoDaRequisicao(req));
      res.status(200).json(agendamento);
    }),

    disponibilidade: asyncHandler(async (req: Request, res: Response) => {
      const dto = consultarDisponibilidadeSchema.parse(req.query);
      const profissionalId = String(req.params['professionalId']);
      const resultado = await service.disponibilidade(profissionalId, dto.data);
      res.status(200).json(resultado);
    })
  };
}
~~~


## src > modules > agendamento > presentation > agendamento.routes.ts

~~~typescript
import { Router } from 'express';
import { authenticate, authorize, type TokenConfig } from '../../../shared/http/auth.middleware.js';
import { criarControladorAgendamento } from './agendamento.controller.js';
import type { AgendamentoService } from '../application/agendamento.service.js';

export function criarRotasAgendamento(
  service: AgendamentoService,
  tokenConfig: TokenConfig
): Router {
  const rotas = Router();
  const controlador = criarControladorAgendamento(service);
  const autenticado = authenticate(tokenConfig);

  rotas.get('/appointments', autenticado, controlador.listar);
  rotas.post('/appointments', autenticado, controlador.criar);
  rotas.get('/appointments/:appointmentId', autenticado, controlador.consultar);
  rotas.post(
    '/appointments/:appointmentId/cancel',
    autenticado,
    controlador.cancelar
  );
  rotas.get(
    '/professionals/:professionalId/availability',
    autenticado,
    controlador.disponibilidade
  );

  return rotas;
}

export { authorize };
~~~


## src > modules > catalogo > application > dto > servico.dto.ts

~~~typescript
import { z } from 'zod';

const consultaBooleana = z.preprocess((valor) => {
  if (valor === 'true') {
    return true;
  }
  if (valor === 'false') {
    return false;
  }
  return valor;
}, z.boolean());

export const listarServicosSchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  tamanho: z.coerce.number().int().min(1).max(100).default(20),
  profissionalId: z.string().uuid('profissionalId deve ser um UUID').optional(),
  ativo: consultaBooleana.optional()
});

export const criarServicoSchema = z.object({
  profissionalId: z.string().uuid('profissionalId deve ser um UUID').optional(),
  nome: z.string().trim().min(2).max(120),
  descricao: z.string().trim().max(2_000).default(''),
  precoCentavos: z.number().int().min(0).max(100_000_000),
  duracaoMinutos: z.number().int().min(1).max(1_440),
  ativo: z.boolean().default(true)
});

export const alterarServicoSchema = z
  .object({
    nome: z.string().trim().min(2).max(120).optional(),
    descricao: z.string().trim().max(2_000).optional(),
    precoCentavos: z.number().int().min(0).max(100_000_000).optional(),
    duracaoMinutos: z.number().int().min(1).max(1_440).optional(),
    ativo: z.boolean().optional()
  })
  .refine(
    (dados) =>
      dados.nome !== undefined ||
      dados.descricao !== undefined ||
      dados.precoCentavos !== undefined ||
      dados.duracaoMinutos !== undefined ||
      dados.ativo !== undefined,
    { message: 'informe ao menos um campo para alteração' }
  );

export type ListarServicosDto = z.infer<typeof listarServicosSchema>;
export type CriarServicoDto = z.infer<typeof criarServicoSchema>;
export type AlterarServicoDto = z.infer<typeof alterarServicoSchema>;
~~~


## src > modules > catalogo > application > servico.service.ts

~~~typescript
import { randomUUID } from 'node:crypto';
import type { CacheAside } from '../../../shared/cache/cache-aside.js';
import { cacheKeys } from '../../../shared/cache/cache-keys.js';
import {
  EntradaInvalidaError,
  OperacaoNaoPermitidaError,
  RecursoNaoEncontradoError
} from '../../../shared/errors/concrete-errors.js';
import { Servico } from '../domain/servico.js';
import type {
  ServicoRepository,
  ServicoRow
} from '../infrastructure/servico-repository.js';
import type {
  AlterarServicoDto,
  CriarServicoDto,
  ListarServicosDto
} from './dto/servico.dto.js';

export type PapelCatalogo = 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';

export interface ContextoCatalogo {
  usuarioId: string;
  papel: PapelCatalogo;
  professionalId?: string;
}

export interface ServicoResposta {
  id: string;
  profissionalId: string;
  nome: string;
  descricao: string;
  precoCentavos: number;
  duracaoMinutos: number;
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ServicoServiceDependencies {
  repository: ServicoRepository;
  cache: CacheAside;
  ttlCatalogoSegundos: number;
}

export class ServicoService {
  constructor(private readonly deps: ServicoServiceDependencies) {}

  async listar(
    dto: ListarServicosDto
  ): Promise<{
    itens: ServicoResposta[];
    total: number;
    pagina: number;
    tamanho: number;
  }> {
    const resultado = await this.deps.cache.getOrSet(
      this.chaveListagem(dto),
      async () => {
        const pagina = await this.deps.repository.listar(dto);
        return {
          itens: pagina.itens.map((item) => this.paraResposta(item)),
          total: pagina.total,
          pagina: dto.pagina,
          tamanho: dto.tamanho
        };
      },
      { ttlSeconds: this.deps.ttlCatalogoSegundos }
    );
    return resultado.valor;
  }

  async consultar(id: string): Promise<ServicoResposta> {
    const resultado = await this.deps.cache.getOrSet(
      cacheKeys.catalogoServico(id),
      async () => {
        const servico = await this.deps.repository.consultarPorId(id);
        if (!servico) {
          throw new RecursoNaoEncontradoError('Serviço', id);
        }
        return this.paraResposta(servico);
      },
      { ttlSeconds: this.deps.ttlCatalogoSegundos }
    );
    return resultado.valor;
  }

  async criar(
    dto: CriarServicoDto,
    contexto: ContextoCatalogo
  ): Promise<ServicoResposta> {
    const profissionalId = this.profissionalAutorizadoParaCriacao(
      dto.profissionalId,
      contexto
    );

    if (!(await this.deps.repository.profissionalExiste(profissionalId))) {
      throw new RecursoNaoEncontradoError('Profissional', profissionalId);
    }

    const id = randomUUID();
    const servico = Servico.criar({
      id,
      profissionalId,
      nome: dto.nome,
      descricao: dto.descricao,
      precoCentavos: dto.precoCentavos,
      duracaoMinutos: dto.duracaoMinutos,
      ativo: dto.ativo
    });
    const criado = await this.deps.repository.criar({
      id: servico.id,
      profissionalId: servico.profissionalId,
      nome: servico.nome,
      descricao: servico.descricao,
      precoCentavos: servico.precoCentavos,
      duracaoMinutos: servico.duracaoMinutos,
      ativo: servico.ativo
    });

    await this.invalidarCatalogo();
    return this.paraResposta(criado);
  }

  async alterar(
    id: string,
    dto: AlterarServicoDto,
    contexto: ContextoCatalogo
  ): Promise<ServicoResposta> {
    const atual = await this.deps.repository.consultarPorId(id);
    if (!atual) {
      throw new RecursoNaoEncontradoError('Serviço', id);
    }
    this.exigirProprietarioOuAdministrador(atual, contexto);

    const atualizado = await this.deps.repository.atualizar(id, dto);
    if (!atualizado) {
      throw new RecursoNaoEncontradoError('Serviço', id);
    }

    await this.invalidarCatalogo();
    return this.paraResposta(atualizado);
  }

  async desativar(
    id: string,
    contexto: ContextoCatalogo
  ): Promise<ServicoResposta> {
    const atual = await this.deps.repository.consultarPorId(id);
    if (!atual) {
      throw new RecursoNaoEncontradoError('Serviço', id);
    }
    this.exigirProprietarioOuAdministrador(atual, contexto);

    const desativado = await this.deps.repository.desativar(id);
    if (!desativado) {
      throw new RecursoNaoEncontradoError('Serviço', id);
    }

    await this.invalidarCatalogo();
    return this.paraResposta(desativado);
  }

  private profissionalAutorizadoParaCriacao(
    profissionalIdInformado: string | undefined,
    contexto: ContextoCatalogo
  ): string {
    if (contexto.papel === 'ADMIN') {
      if (!profissionalIdInformado) {
        throw new EntradaInvalidaError({
          campos: [
            {
              campo: 'profissionalId',
              mensagem: 'profissionalId é obrigatório para ADMIN'
            }
          ]
        });
      }
      return profissionalIdInformado;
    }

    if (contexto.papel !== 'PROFESSIONAL') {
      throw new OperacaoNaoPermitidaError('apenas profissionais e ADMIN podem criar serviços');
    }
    if (!contexto.professionalId) {
      throw new OperacaoNaoPermitidaError('perfil profissional não identificado');
    }
    if (
      profissionalIdInformado &&
      profissionalIdInformado !== contexto.professionalId
    ) {
      throw new OperacaoNaoPermitidaError(
        'profissional não pode criar serviço para outro profissional'
      );
    }
    return contexto.professionalId;
  }

  private exigirProprietarioOuAdministrador(
    servico: ServicoRow,
    contexto: ContextoCatalogo
  ): void {
    if (contexto.papel === 'ADMIN') {
      return;
    }
    if (
      contexto.papel !== 'PROFESSIONAL' ||
      !contexto.professionalId ||
      servico.profissional_id !== contexto.professionalId
    ) {
      throw new OperacaoNaoPermitidaError(
        'apenas o proprietário ou ADMIN pode alterar o serviço'
      );
    }
  }

  private chaveListagem(dto: ListarServicosDto): string {
    const base = cacheKeys.catalogoServicos(dto.pagina, dto.tamanho);
    const filtros: string[] = [];
    if (dto.profissionalId) {
      filtros.push('profissional:' + dto.profissionalId);
    }
    if (dto.ativo !== undefined) {
      filtros.push('ativo:' + String(dto.ativo));
    }
    return filtros.length > 0 ? base + ':filtro:' + filtros.join(':') : base;
  }

  private async invalidarCatalogo(): Promise<void> {
    await this.deps.cache.invalidateByPrefix(cacheKeys.catalogoPrefixo());
  }

  private paraResposta(row: ServicoRow): ServicoResposta {
    return {
      id: row.id,
      profissionalId: row.profissional_id,
      nome: row.nome,
      descricao: row.descricao,
      precoCentavos: row.preco_centavos,
      duracaoMinutos: row.duracao_minutos,
      ativo: row.ativo,
      criadoEm: row.criado_em.toISOString(),
      atualizadoEm: row.atualizado_em.toISOString()
    };
  }
}
~~~


## src > modules > catalogo > domain > servico.ts

~~~typescript
import { ConflitoDeRegraError } from '../../../shared/errors/concrete-errors.js';

export interface ServicoProps {
  id: string;
  profissionalId: string;
  nome: string;
  descricao: string;
  precoCentavos: number;
  duracaoMinutos: number;
  ativo: boolean;
  criadoEm: Date;
  atualizadoEm: Date;
}

export class Servico {
  private constructor(private props: ServicoProps) {}

  static criar(dados: {
    id: string;
    profissionalId: string;
    nome: string;
    descricao: string;
    precoCentavos: number;
    duracaoMinutos: number;
    ativo?: boolean;
  }): Servico {
    if (dados.precoCentavos < 0) {
      throw new ConflitoDeRegraError('preço do serviço não pode ser negativo');
    }
    if (dados.duracaoMinutos <= 0) {
      throw new ConflitoDeRegraError('duração do serviço deve ser positiva');
    }
    const agora = new Date();
    return new Servico({
      id: dados.id,
      profissionalId: dados.profissionalId,
      nome: dados.nome.trim(),
      descricao: dados.descricao.trim(),
      precoCentavos: dados.precoCentavos,
      duracaoMinutos: dados.duracaoMinutos,
      ativo: dados.ativo ?? true,
      criadoEm: agora,
      atualizadoEm: agora
    });
  }

  static restaurar(props: ServicoProps): Servico {
    return new Servico({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get profissionalId(): string {
    return this.props.profissionalId;
  }

  get nome(): string {
    return this.props.nome;
  }

  get descricao(): string {
    return this.props.descricao;
  }

  get precoCentavos(): number {
    return this.props.precoCentavos;
  }

  get duracaoMinutos(): number {
    return this.props.duracaoMinutos;
  }

  get ativo(): boolean {
    return this.props.ativo;
  }

  get criadoEm(): Date {
    return this.props.criadoEm;
  }

  get atualizadoEm(): Date {
    return this.props.atualizadoEm;
  }

  desativar(): void {
    this.props = { ...this.props, ativo: false, atualizadoEm: new Date() };
  }

  toSnapshot(): ServicoProps {
    return { ...this.props };
  }
}
~~~


## src > modules > catalogo > infrastructure > servico-repository.ts

~~~typescript
import type { Pool } from 'pg';
import { query, withTransaction } from '../../../shared/database/pool.js';
import { BancoIndisponivelError } from '../../../shared/errors/concrete-errors.js';

export interface ServicoRow {
  id: string;
  profissional_id: string;
  nome: string;
  descricao: string;
  preco_centavos: number;
  duracao_minutos: number;
  ativo: boolean;
  criado_em: Date;
  atualizado_em: Date;
}

export interface ServicoPaginado {
  itens: ServicoRow[];
  total: number;
}

export interface FiltrosServicos {
  pagina: number;
  tamanho: number;
  profissionalId?: string;
  ativo?: boolean;
}

export interface AtualizarServicoRepositoryInput {
  nome?: string;
  descricao?: string;
  precoCentavos?: number;
  duracaoMinutos?: number;
  ativo?: boolean;
}

export class ServicoRepository {
  constructor(private readonly pool: Pool) {}

  async criar(dados: {
    id: string;
    profissionalId: string;
    nome: string;
    descricao: string;
    precoCentavos: number;
    duracaoMinutos: number;
    ativo: boolean;
  }): Promise<ServicoRow> {
    return withTransaction(this.pool, async (client) => {
      const resultado = await client.query<ServicoRow>(
        'INSERT INTO catalogo.servicos ' +
          '(id, profissional_id, nome, descricao, preco_centavos, duracao_minutos, ativo) ' +
          'VALUES ($1, $2, $3, $4, $5, $6, $7) ' +
          'RETURNING id, profissional_id, nome, descricao, preco_centavos, duracao_minutos, ativo, criado_em, atualizado_em',
        [
          dados.id,
          dados.profissionalId,
          dados.nome,
          dados.descricao,
          dados.precoCentavos,
          dados.duracaoMinutos,
          dados.ativo
        ]
      );
      const servico = resultado.rows[0];
      if (!servico) {
        throw new BancoIndisponivelError('criar serviço');
      }
      return servico;
    });
  }

  async consultarPorId(id: string): Promise<ServicoRow | null> {
    const linhas = await query<ServicoRow>(
      this.pool,
      'SELECT id, profissional_id, nome, descricao, preco_centavos, duracao_minutos, ativo, criado_em, atualizado_em ' +
        'FROM catalogo.servicos WHERE id = $1 LIMIT 1',
      [id]
    );
    return linhas[0] ?? null;
  }

  async listar(filtros: FiltrosServicos): Promise<ServicoPaginado> {
    const condicoes: string[] = [];
    const valores: unknown[] = [];

    if (filtros.profissionalId) {
      valores.push(filtros.profissionalId);
      condicoes.push('profissional_id = $' + valores.length);
    }
    if (filtros.ativo !== undefined) {
      valores.push(filtros.ativo);
      condicoes.push('ativo = $' + valores.length);
    }

    const where = condicoes.length > 0 ? 'WHERE ' + condicoes.join(' AND ') : '';
    const offset = (filtros.pagina - 1) * filtros.tamanho;

    const total = await query<{ total: string }>(
      this.pool,
      'SELECT count(*)::text AS total FROM catalogo.servicos ' + where,
      valores
    );
    const itens = await query<ServicoRow>(
      this.pool,
      'SELECT id, profissional_id, nome, descricao, preco_centavos, duracao_minutos, ativo, criado_em, atualizado_em ' +
        'FROM catalogo.servicos ' +
        where +
        ' ORDER BY criado_em DESC, id ASC ' +
        'LIMIT $' +
        (valores.length + 1) +
        ' OFFSET $' +
        (valores.length + 2),
      [...valores, filtros.tamanho, offset]
    );

    return {
      itens,
      total: Number(total[0]?.total ?? 0)
    };
  }

  async atualizar(
    id: string,
    dados: AtualizarServicoRepositoryInput
  ): Promise<ServicoRow | null> {
    const campos: string[] = [];
    const valores: unknown[] = [];

    if (dados.nome !== undefined) {
      valores.push(dados.nome);
      campos.push('nome = $' + valores.length);
    }
    if (dados.descricao !== undefined) {
      valores.push(dados.descricao);
      campos.push('descricao = $' + valores.length);
    }
    if (dados.precoCentavos !== undefined) {
      valores.push(dados.precoCentavos);
      campos.push('preco_centavos = $' + valores.length);
    }
    if (dados.duracaoMinutos !== undefined) {
      valores.push(dados.duracaoMinutos);
      campos.push('duracao_minutos = $' + valores.length);
    }
    if (dados.ativo !== undefined) {
      valores.push(dados.ativo);
      campos.push('ativo = $' + valores.length);
    }

    if (campos.length === 0) {
      return this.consultarPorId(id);
    }

    valores.push(id);
    const resultado = await query<ServicoRow>(
      this.pool,
      'UPDATE catalogo.servicos SET ' +
        campos.join(', ') +
        ', atualizado_em = now() WHERE id = $' +
        valores.length +
        ' RETURNING id, profissional_id, nome, descricao, preco_centavos, duracao_minutos, ativo, criado_em, atualizado_em',
      valores
    );
    return resultado[0] ?? null;
  }

  async desativar(id: string): Promise<ServicoRow | null> {
    const resultado = await query<ServicoRow>(
      this.pool,
      'UPDATE catalogo.servicos SET ativo = false, atualizado_em = now() ' +
        'WHERE id = $1 ' +
        'RETURNING id, profissional_id, nome, descricao, preco_centavos, duracao_minutos, ativo, criado_em, atualizado_em',
      [id]
    );
    return resultado[0] ?? null;
  }

  async profissionalExiste(profissionalId: string): Promise<boolean> {
    const resultado = await query<{ existe: boolean }>(
      this.pool,
      'SELECT EXISTS (' +
        'SELECT 1 FROM usuarios.profissionais AS p ' +
        'INNER JOIN usuarios.usuarios AS u ON u.id = p.usuario_id ' +
        'WHERE p.id = $1 AND u.papel = $2' +
        ') AS existe',
      [profissionalId, 'PROFESSIONAL']
    );
    return resultado[0]?.existe === true;
  }
}
~~~


## src > modules > catalogo > presentation > servico.controller.ts

~~~typescript
import type { Request, Response } from 'express';
import { asyncHandler } from '../../../shared/http/async-handler.js';
import { OperacaoNaoPermitidaError } from '../../../shared/errors/concrete-errors.js';
import type {
  ContextoCatalogo,
  ServicoService
} from '../application/servico.service.js';
import {
  alterarServicoSchema,
  criarServicoSchema,
  listarServicosSchema
} from '../application/dto/servico.dto.js';

function contextoDaRequisicao(req: Request): ContextoCatalogo {
  if (!req.auth) {
    throw new OperacaoNaoPermitidaError('usuário não autenticado');
  }
  return {
    usuarioId: req.auth.userId,
    papel: req.auth.role,
    ...(req.auth.professionalId
      ? { professionalId: req.auth.professionalId }
      : {})
  };
}

export function criarControladorServicos(service: ServicoService) {
  return {
    listar: asyncHandler(async (req: Request, res: Response) => {
      const dto = listarServicosSchema.parse(req.query);
      const resultado = await service.listar(dto);
      res.status(200).json(resultado);
    }),

    consultar: asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params['serviceId']);
      const servico = await service.consultar(id);
      res.status(200).json(servico);
    }),

    criar: asyncHandler(async (req: Request, res: Response) => {
      const dto = criarServicoSchema.parse(req.body);
      const servico = await service.criar(dto, contextoDaRequisicao(req));
      res.status(201).json(servico);
    }),

    alterar: asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params['serviceId']);
      const dto = alterarServicoSchema.parse(req.body);
      const servico = await service.alterar(id, dto, contextoDaRequisicao(req));
      res.status(200).json(servico);
    }),

    desativar: asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params['serviceId']);
      const servico = await service.desativar(id, contextoDaRequisicao(req));
      res.status(200).json(servico);
    })
  };
}
~~~


## src > modules > catalogo > presentation > servico.routes.ts

~~~typescript
import { Router } from 'express';
import { authenticate, type TokenConfig } from '../../../shared/http/auth.middleware.js';
import type { ServicoService } from '../application/servico.service.js';
import { criarControladorServicos } from './servico.controller.js';

export function criarRotasServicos(
  servicoService: ServicoService,
  tokenConfig: TokenConfig
): Router {
  const rotas = Router();
  const controlador = criarControladorServicos(servicoService);
  const autenticado = authenticate(tokenConfig);

  rotas.get('/services', controlador.listar);
  rotas.get('/services/:serviceId', controlador.consultar);
  rotas.post('/services', autenticado, controlador.criar);
  rotas.patch('/services/:serviceId', autenticado, controlador.alterar);
  rotas.delete('/services/:serviceId', autenticado, controlador.desativar);
  rotas.post(
    '/services/:serviceId/deactivate',
    autenticado,
    controlador.desativar
  );

  return rotas;
}
~~~


## src > modules > notificacoes > application > consumidor-notificacoes.ts

~~~typescript
import type { EventEnvelope } from '../../../shared/events/event-envelope.js';
import { EVENT_NAMES } from '../../../shared/events/event-names.js';
import type { EventSubscriber } from '../../../shared/events/event-subscriber.js';
import type { InboxRepository } from '../../../shared/events/inbox-repository.js';
import type { AppLogger } from '../../../shared/logger/logger.js';
import type { NotificacaoService } from './notificacao.service.js';

export function registrarConsumidorNotificacoes(
  subscriber: EventSubscriber,
  notificacaoService: NotificacaoService,
  inbox: InboxRepository,
  logger: AppLogger
): void {
  const registrarHandler = async (envelope: EventEnvelope): Promise<void> => {
    const resultado = await notificacaoService.processarEvento(envelope, inbox);
    logger.info(
      {
        message: 'notification.event_processed',
        eventId: envelope.eventId,
        eventType: envelope.type,
        consumer: 'notificacoes',
        duplicate: resultado.duplicado,
        created: resultado.notificacoes.length
      },
      resultado.duplicado
        ? 'evento de notificação já consumido'
        : 'evento convertido em notificação'
    );
  };

  subscriber.on(EVENT_NAMES.AGENDAMENTO_CRIADO, registrarHandler, 'notificacoes');
  subscriber.on(EVENT_NAMES.AGENDAMENTO_CANCELADO, registrarHandler, 'notificacoes');
  subscriber.on(EVENT_NAMES.PAGAMENTO_CONFIRMADO, registrarHandler, 'notificacoes');
}
~~~


## src > modules > notificacoes > application > notificacao.service.ts

~~~typescript
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { RecursoNaoEncontradoError } from '../../../shared/errors/concrete-errors.js';
import type { EventEnvelope } from '../../../shared/events/event-envelope.js';
import { EVENT_NAMES } from '../../../shared/events/event-names.js';
import type { InboxRepository } from '../../../shared/events/inbox-repository.js';
import { Notificacao, type StatusNotificacao } from '../domain/notificacao.js';
import type {
  NotificacaoGateway
} from '../infrastructure/notificacao-gateway.js';
import type {
  NotificacaoRepository,
  NotificacaoRow
} from '../infrastructure/notificacao-repository.js';

export const CONSUMIDOR_NOTIFICACOES = 'notificacoes';

export const registrarNotificacaoSchema = z.object({
  usuarioId: z.string().uuid('usuarioId deve ser um UUID'),
  tipo: z.string().trim().min(1).max(100),
  canal: z.string().trim().min(1).max(50),
  titulo: z.string().trim().min(1).max(200),
  corpo: z.string().trim().min(1).max(5_000)
});

export const listarNotificacoesSchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  tamanho: z.coerce.number().int().min(1).max(100).default(20)
});

export type RegistrarNotificacaoDto = z.infer<
  typeof registrarNotificacaoSchema
>;
export type ListarNotificacoesDto = z.infer<typeof listarNotificacoesSchema>;

export interface NotificacaoResposta {
  id: string;
  usuarioId: string;
  tipo: string;
  canal: string;
  titulo: string;
  corpo: string;
  status: StatusNotificacao;
  lidaEm: string | null;
  criadoEm: string;
}

export interface NotificacaoServiceDependencies {
  repository: NotificacaoRepository;
  gateway?: NotificacaoGateway;
}

export interface ResultadoProcessamentoEvento {
  duplicado: boolean;
  notificacoes: NotificacaoResposta[];
}

interface ComandoNotificacao {
  usuarioId: string;
  tipo: string;
  canal: string;
  titulo: string;
  corpo: string;
}

export class NotificacaoService {
  constructor(private readonly deps: NotificacaoServiceDependencies) {}

  async registrar(
    dto: RegistrarNotificacaoDto
  ): Promise<NotificacaoResposta> {
    const row = await this.deps.repository.criar({
      id: randomUUID(),
      usuarioId: dto.usuarioId,
      tipo: dto.tipo,
      canal: dto.canal,
      titulo: dto.titulo,
      corpo: dto.corpo
    });
    const notificacao = this.paraDominio(row);
    await this.deps.gateway?.enviar(notificacao);
    return this.paraResposta(row);
  }

  async listar(
    usuarioId: string,
    dto: ListarNotificacoesDto
  ): Promise<{
    itens: NotificacaoResposta[];
    total: number;
    pagina: number;
    tamanho: number;
  }> {
    const pagina = await this.deps.repository.listarPorUsuario(
      usuarioId,
      dto.pagina,
      dto.tamanho
    );
    return {
      itens: pagina.itens.map((item) => this.paraResposta(item)),
      total: pagina.total,
      pagina: dto.pagina,
      tamanho: dto.tamanho
    };
  }

  async marcarComoLida(
    id: string,
    usuarioId: string
  ): Promise<NotificacaoResposta> {
    const row = await this.deps.repository.marcarComoLida(id, usuarioId);
    if (!row) {
      throw new RecursoNaoEncontradoError('Notificação', id);
    }
    return this.paraResposta(row);
  }

  async registrarComCliente(
    client: PoolClient,
    dto: RegistrarNotificacaoDto
  ): Promise<NotificacaoRow> {
    return this.deps.repository.criarComCliente(client, {
      id: randomUUID(),
      usuarioId: dto.usuarioId,
      tipo: dto.tipo,
      canal: dto.canal,
      titulo: dto.titulo,
      corpo: dto.corpo
    });
  }

  async processarEvento(
    envelope: EventEnvelope,
    inbox: InboxRepository
  ): Promise<ResultadoProcessamentoEvento> {
    const comandos = await this.comandosDoEvento(envelope);
    return this.deps.repository.transacionar(async (client) => {
      const duplicado = await inbox.jaProcessado(
        client,
        CONSUMIDOR_NOTIFICACOES,
        envelope.eventId
      );
      if (duplicado) {
        return { duplicado: true, notificacoes: [] };
      }

      const notificacoes: NotificacaoResposta[] = [];
      for (const comando of comandos) {
        const row = await this.registrarComCliente(client, comando);
        notificacoes.push(this.paraResposta(row));
      }

      await inbox.registrar(
        client,
        CONSUMIDOR_NOTIFICACOES,
        envelope.eventId,
        envelope.type,
        'processado',
        notificacoes.length + ' notificação(ões) criada(s)'
      );

      return { duplicado: false, notificacoes };
    });
  }

  private async comandosDoEvento(
    envelope: EventEnvelope
  ): Promise<ComandoNotificacao[]> {
    if (
      envelope.type === EVENT_NAMES.AGENDAMENTO_CRIADO ||
      envelope.type === EVENT_NAMES.AGENDAMENTO_CANCELADO
    ) {
      return this.comandosDeAgendamento(envelope);
    }
    if (envelope.type === EVENT_NAMES.PAGAMENTO_CONFIRMADO) {
      return this.comandosDePagamento(envelope);
    }
    return [];
  }

  private async comandosDeAgendamento(
    envelope: EventEnvelope
  ): Promise<ComandoNotificacao[]> {
    const clienteId = this.textoDoPayload(envelope.payload, 'clienteId');
    const profissionalId = this.textoDoPayload(
      envelope.payload,
      'profissionalId'
    );
    const agendamentoId = this.textoDoPayload(
      envelope.payload,
      'agendamentoId'
    );
    const cancelado =
      envelope.type === EVENT_NAMES.AGENDAMENTO_CANCELADO;
    const comandos: ComandoNotificacao[] = [];

    if (clienteId) {
      comandos.push({
        usuarioId: clienteId,
        tipo: envelope.type,
        canal: 'IN_APP',
        titulo: cancelado ? 'Agendamento cancelado' : 'Agendamento criado',
        corpo: cancelado
          ? 'Seu agendamento' +
            (agendamentoId ? ' ' + agendamentoId : '') +
            ' foi cancelado.'
          : 'Seu agendamento' +
            (agendamentoId ? ' ' + agendamentoId : '') +
            ' foi criado.'
      });
    }

    if (profissionalId) {
      const usuarioIdProfissional =
        await this.deps.repository.usuarioIdDoProfissional(profissionalId);
      if (usuarioIdProfissional && usuarioIdProfissional !== clienteId) {
        comandos.push({
          usuarioId: usuarioIdProfissional,
          tipo: envelope.type,
          canal: 'IN_APP',
          titulo: cancelado
            ? 'Agendamento cancelado'
            : 'Novo agendamento',
          corpo: cancelado
            ? 'O agendamento' +
              (agendamentoId ? ' ' + agendamentoId : '') +
              ' foi cancelado.'
            : 'Você recebeu um novo agendamento' +
              (agendamentoId ? ' ' + agendamentoId : '') +
              '.'
        });
      }
    }

    return comandos;
  }

  private comandosDePagamento(
    envelope: EventEnvelope
  ): ComandoNotificacao[] {
    const usuarioId = this.textoDoPayload(envelope.payload, 'usuarioId');
    const pagamentoId = this.textoDoPayload(envelope.payload, 'pagamentoId');
    if (!usuarioId) {
      return [];
    }
    return [
      {
        usuarioId,
        tipo: envelope.type,
        canal: 'IN_APP',
        titulo: 'Pagamento confirmado',
        corpo:
          'O pagamento' +
          (pagamentoId ? ' ' + pagamentoId : '') +
          ' foi confirmado.'
      }
    ];
  }

  private textoDoPayload(
    payload: Record<string, unknown>,
    campo: string
  ): string | undefined {
    const valor = payload[campo];
    return typeof valor === 'string' && valor.length > 0 ? valor : undefined;
  }

  private paraDominio(row: NotificacaoRow): Notificacao {
    return Notificacao.restaurar({
      id: row.id,
      usuarioId: row.usuario_id,
      tipo: row.tipo,
      canal: row.canal,
      titulo: row.titulo,
      corpo: row.corpo,
      status: row.status === 'LIDA' ? 'LIDA' : 'PENDENTE',
      lidaEm: row.lida_em,
      criadoEm: row.criado_em
    });
  }

  private paraResposta(row: NotificacaoRow): NotificacaoResposta {
    return {
      id: row.id,
      usuarioId: row.usuario_id,
      tipo: row.tipo,
      canal: row.canal,
      titulo: row.titulo,
      corpo: row.corpo,
      status: row.status === 'LIDA' ? 'LIDA' : 'PENDENTE',
      lidaEm: row.lida_em ? row.lida_em.toISOString() : null,
      criadoEm: row.criado_em.toISOString()
    };
  }
}
~~~


## src > modules > notificacoes > domain > notificacao.ts

~~~typescript
export type StatusNotificacao = 'PENDENTE' | 'LIDA';
export type TipoNotificacao = string;
export type CanalNotificacao = string;

export interface NotificacaoProps {
  id: string;
  usuarioId: string;
  tipo: TipoNotificacao;
  canal: CanalNotificacao;
  titulo: string;
  corpo: string;
  status: StatusNotificacao;
  lidaEm: Date | null;
  criadoEm: Date;
}

export class Notificacao {
  private constructor(private props: NotificacaoProps) {}

  static criar(dados: {
    id: string;
    usuarioId: string;
    tipo: TipoNotificacao;
    canal: CanalNotificacao;
    titulo: string;
    corpo: string;
    status?: StatusNotificacao;
    lidaEm?: Date | null;
    criadoEm?: Date;
  }): Notificacao {
    return new Notificacao({
      id: dados.id,
      usuarioId: dados.usuarioId,
      tipo: dados.tipo,
      canal: dados.canal,
      titulo: dados.titulo,
      corpo: dados.corpo,
      status: dados.status ?? 'PENDENTE',
      lidaEm: dados.lidaEm ?? null,
      criadoEm: dados.criadoEm ?? new Date()
    });
  }

  static restaurar(props: NotificacaoProps): Notificacao {
    return new Notificacao({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get usuarioId(): string {
    return this.props.usuarioId;
  }

  get tipo(): TipoNotificacao {
    return this.props.tipo;
  }

  get canal(): CanalNotificacao {
    return this.props.canal;
  }

  get titulo(): string {
    return this.props.titulo;
  }

  get corpo(): string {
    return this.props.corpo;
  }

  get status(): StatusNotificacao {
    return this.props.status;
  }

  get lidaEm(): Date | null {
    return this.props.lidaEm;
  }

  get criadoEm(): Date {
    return this.props.criadoEm;
  }

  marcarComoLida(em: Date = new Date()): void {
    this.props = {
      ...this.props,
      status: 'LIDA',
      lidaEm: this.props.lidaEm ?? em
    };
  }

  toSnapshot(): NotificacaoProps {
    return { ...this.props };
  }
}
~~~


## src > modules > notificacoes > infrastructure > notificacao-gateway.ts

~~~typescript
import type { AppLogger } from '../../../shared/logger/logger.js';
import type { Notificacao } from '../domain/notificacao.js';

export interface NotificacaoGateway {
  enviar(notificacao: Notificacao): Promise<void>;
}

export class NotificacaoGatewaySimulado implements NotificacaoGateway {
  constructor(private readonly logger: AppLogger) {}

  async enviar(notificacao: Notificacao): Promise<void> {
    this.logger.info(
      {
        message: 'notification.gateway_simulated',
        notificationId: notificacao.id,
        userId: notificacao.usuarioId,
        channel: notificacao.canal
      },
      'notificação entregue ao gateway simulado'
    );
  }
}
~~~


## src > modules > notificacoes > infrastructure > notificacao-repository.ts

~~~typescript
import type { Pool, PoolClient } from 'pg';
import { query, withTransaction } from '../../../shared/database/pool.js';
import { BancoIndisponivelError } from '../../../shared/errors/concrete-errors.js';

export interface NotificacaoRow {
  id: string;
  usuario_id: string;
  tipo: string;
  canal: string;
  titulo: string;
  corpo: string;
  status: string;
  lida_em: Date | null;
  criado_em: Date;
}

export interface NotificacaoPaginado {
  itens: NotificacaoRow[];
  total: number;
}

export interface CriarNotificacaoRepositoryInput {
  id: string;
  usuarioId: string;
  tipo: string;
  canal: string;
  titulo: string;
  corpo: string;
}

export class NotificacaoRepository {
  constructor(private readonly pool: Pool) {}

  async criar(dados: CriarNotificacaoRepositoryInput): Promise<NotificacaoRow> {
    return withTransaction(this.pool, async (client) =>
      this.criarComCliente(client, dados)
    );
  }

  async criarComCliente(
    client: PoolClient,
    dados: CriarNotificacaoRepositoryInput
  ): Promise<NotificacaoRow> {
    const resultado = await client.query<NotificacaoRow>(
      'INSERT INTO notificacoes.notificacoes ' +
        '(id, usuario_id, tipo, canal, titulo, corpo, status) ' +
        'VALUES ($1, $2, $3, $4, $5, $6, $7) ' +
        'RETURNING id, usuario_id, tipo, canal, titulo, corpo, status, lida_em, criado_em',
      [
        dados.id,
        dados.usuarioId,
        dados.tipo,
        dados.canal,
        dados.titulo,
        dados.corpo,
        'PENDENTE'
      ]
    );
    const notificacao = resultado.rows[0];
    if (!notificacao) {
      throw new BancoIndisponivelError('criar notificação');
    }
    return notificacao;
  }

  async listarPorUsuario(
    usuarioId: string,
    pagina: number,
    tamanho: number
  ): Promise<NotificacaoPaginado> {
    const offset = (pagina - 1) * tamanho;
    const total = await query<{ total: string }>(
      this.pool,
      'SELECT count(*)::text AS total FROM notificacoes.notificacoes WHERE usuario_id = $1',
      [usuarioId]
    );
    const itens = await query<NotificacaoRow>(
      this.pool,
      'SELECT id, usuario_id, tipo, canal, titulo, corpo, status, lida_em, criado_em ' +
        'FROM notificacoes.notificacoes WHERE usuario_id = $1 ' +
        'ORDER BY criado_em DESC, id ASC LIMIT $2 OFFSET $3',
      [usuarioId, tamanho, offset]
    );
    return {
      itens,
      total: Number(total[0]?.total ?? 0)
    };
  }

  async marcarComoLida(
    id: string,
    usuarioId: string
  ): Promise<NotificacaoRow | null> {
    const resultado = await query<NotificacaoRow>(
      this.pool,
      'UPDATE notificacoes.notificacoes ' +
        "SET status = 'LIDA', lida_em = COALESCE(lida_em, now()) " +
        'WHERE id = $1 AND usuario_id = $2 ' +
        'RETURNING id, usuario_id, tipo, canal, titulo, corpo, status, lida_em, criado_em',
      [id, usuarioId]
    );
    return resultado[0] ?? null;
  }

  async usuarioIdDoProfissional(profissionalId: string): Promise<string | null> {
    const resultado = await query<{ usuario_id: string }>(
      this.pool,
      'SELECT usuario_id FROM usuarios.profissionais WHERE id = $1 LIMIT 1',
      [profissionalId]
    );
    return resultado[0]?.usuario_id ?? null;
  }

  async transacionar<T>(
    operacao: (client: PoolClient) => Promise<T>
  ): Promise<T> {
    return withTransaction(this.pool, operacao);
  }
}
~~~


## src > modules > notificacoes > presentation > notificacao.controller.ts

~~~typescript
import type { Request, Response } from 'express';
import { asyncHandler } from '../../../shared/http/async-handler.js';
import {
  OperacaoNaoPermitidaError
} from '../../../shared/errors/concrete-errors.js';
import type { NotificacaoService } from '../application/notificacao.service.js';
import {
  listarNotificacoesSchema,
  registrarNotificacaoSchema
} from '../application/notificacao.service.js';

export function criarControladorNotificacoes(service: NotificacaoService) {
  return {
    registrar: asyncHandler(async (req: Request, res: Response) => {
      if (!req.auth) {
        throw new OperacaoNaoPermitidaError('usuário não autenticado');
      }
      const dto = registrarNotificacaoSchema.parse(req.body);
      if (req.auth.role !== 'ADMIN' && dto.usuarioId !== req.auth.userId) {
        throw new OperacaoNaoPermitidaError(
          'usuário não pode registrar notificação para outro usuário'
        );
      }
      const notificacao = await service.registrar(dto);
      res.status(201).json(notificacao);
    }),

    listar: asyncHandler(async (req: Request, res: Response) => {
      if (!req.auth) {
        throw new OperacaoNaoPermitidaError('usuário não autenticado');
      }
      const dto = listarNotificacoesSchema.parse(req.query);
      const resultado = await service.listar(req.auth.userId, dto);
      res.status(200).json(resultado);
    }),

    marcarComoLida: asyncHandler(async (req: Request, res: Response) => {
      if (!req.auth) {
        throw new OperacaoNaoPermitidaError('usuário não autenticado');
      }
      const id = String(req.params['notificationId']);
      const notificacao = await service.marcarComoLida(id, req.auth.userId);
      res.status(200).json(notificacao);
    })
  };
}
~~~


## src > modules > notificacoes > presentation > notificacao.routes.ts

~~~typescript
import { Router } from 'express';
import { authenticate, type TokenConfig } from '../../../shared/http/auth.middleware.js';
import type { NotificacaoService } from '../application/notificacao.service.js';
import { criarControladorNotificacoes } from './notificacao.controller.js';

export function criarRotasNotificacoes(
  notificacaoService: NotificacaoService,
  tokenConfig: TokenConfig
): Router {
  const rotas = Router();
  const controlador = criarControladorNotificacoes(notificacaoService);
  const autenticado = authenticate(tokenConfig);

  rotas.post('/notifications', autenticado, controlador.registrar);
  rotas.get('/notifications', autenticado, controlador.listar);
  rotas.patch(
    '/notifications/:notificationId/read',
    autenticado,
    controlador.marcarComoLida
  );

  return rotas;
}
~~~


## src > modules > pagamentos > application > consumidor-pagamentos.ts

~~~typescript
import type { EventEnvelope } from '../../../shared/events/event-envelope.js';
import { EVENT_NAMES } from '../../../shared/events/event-names.js';
import type { EventSubscriber } from '../../../shared/events/event-subscriber.js';
import type { AppLogger } from '../../../shared/logger/logger.js';
import type { PagamentoService } from './pagamento.service.js';

/**
 * Consumidor do contexto de Pagamentos: reage ao agendamento criado para
 * iniciar a tentativa de pagamento. A operacao e idempotente: quando ja existe
 * pagamento ativo para o agendamento, o servico retoma o pagamento existente
 * em vez de criar um segundo.
 */
export function registrarConsumidorPagamentos(
  subscriber: EventSubscriber,
  pagamentoService: PagamentoService,
  logger: AppLogger
): void {
  const registrarHandler = async (envelope: EventEnvelope): Promise<void> => {
    const agendamentoId = String(envelope.payload['agendamentoId'] ?? '');
    if (!agendamentoId) {
      logger.warn(
        {
          message: 'payment.trigger_skipped',
          eventId: envelope.eventId,
          correlationId: envelope.correlationId
        },
        'evento de agendamento sem identificador de agendamento'
      );
      return;
    }

    const pagamento = await pagamentoService.iniciarPorAgendamento(
      agendamentoId,
      envelope.correlationId
    );

    logger.info(
      {
        message: 'payment.triggered_by_agendamento',
        eventId: envelope.eventId,
        correlationId: envelope.correlationId,
        agendamentoId,
        pagamentoId: pagamento?.id ?? null,
        status: pagamento?.status ?? null
      },
      'tentativa de pagamento iniciada a partir do agendamento criado'
    );
  };

  subscriber.on(EVENT_NAMES.AGENDAMENTO_CRIADO, registrarHandler, 'pagamentos');
}
~~~


## src > modules > pagamentos > application > dto > pagamento.dto.ts

~~~typescript
import { z } from 'zod';

export const criarPagamentoSchema = z.object({
  agendamentoId: z.string().uuid('agendamentoId deve ser um UUID'),
  metodo: z.enum(['CARTAO_CREDITO', 'CARTAO_DEBITO', 'PIX', 'BOLETO']),
  idempotencyKey: z.string().min(8).max(128)
});

export const listarPagamentosSchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  tamanho: z.coerce.number().int().min(1).max(100).default(20),
  agendamentoId: z.string().uuid().optional()
});

export const reembolsarPagamentoSchema = z.object({
  motivo: z.string().min(3).max(500)
});

export type CriarPagamentoDto = z.infer<typeof criarPagamentoSchema>;
export type ListarPagamentosDto = z.infer<typeof listarPagamentosSchema>;
export type ReembolsarPagamentoDto = z.infer<typeof reembolsarPagamentoSchema>;
~~~


## src > modules > pagamentos > application > pagamento.service.ts

~~~typescript
import { createHash, randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import { withTransaction } from '../../../shared/database/pool.js';
import {
  IdempotenciaConflitanteError,
  OperacaoNaoPermitidaError,
  RecursoNaoEncontradoError
} from '../../../shared/errors/concrete-errors.js';
import { EVENT_NAMES } from '../../../shared/events/event-names.js';
import { buildEnvelope } from '../../../shared/events/event-envelope.js';
import { OutboxRepository } from '../../../shared/events/outbox-repository.js';
import type { AppLogger } from '../../../shared/logger/logger.js';
import {
  PagamentoNaoEncontradoError,
  PagamentoNaoReembolsavelError
} from '../domain/errors.js';
import { PagamentoRepository, type PagamentoRow } from '../infrastructure/pagamento-repository.js';
import type {
  PagamentoGateway,
  RespostaGateway
} from '../infrastructure/gateway/pagamento-gateway.js';
import type {
  CriarPagamentoDto,
  ListarPagamentosDto,
  ReembolsarPagamentoDto
} from './dto/pagamento.dto.js';

export interface ContextoPagamento {
  requestId: string;
  correlationId: string;
  usuarioId: string;
  role: 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';
}

export interface PagamentoResumido {
  id: string;
  agendamentoId: string;
  usuarioId: string;
  valorCentavos: number;
  moeda: string;
  metodo: string;
  status: string;
  tentativas: number;
  gatewayReferencia: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export class PagamentoService {
  constructor(
    private readonly deps: {
      pool: Pool;
      repositorio: PagamentoRepository;
      outbox: OutboxRepository;
      gateway: PagamentoGateway;
      logger: AppLogger;
    }
  ) {}

  async criar(
    dto: CriarPagamentoDto,
    contexto: ContextoPagamento
  ): Promise<PagamentoResumido> {
    const hash = this.hashRequisicao(dto);

    // Transacao curta 1: idempotencia, pagamento ativo e criacao do pagamento
    // como PENDENTE. Nenhuma chamada externa acontece dentro desta transacao.
    const resultado = await withTransaction(this.deps.pool, async (client) => {
      const existente = await this.deps.repositorio.buscarIdempotencia(
        contexto.usuarioId,
        dto.idempotencyKey,
        client
      );
      if (existente) {
        if (existente.hash_requisicao !== hash) {
          throw new IdempotenciaConflitanteError(dto.idempotencyKey);
        }
        const anterior = await this.deps.repositorio.consultarPorId(
          existente.pagamento_id,
          client
        );
        if (anterior) {
          return { pagamento: anterior };
        }
      }

      const pagamentoExistente =
        await this.deps.repositorio.consultarAtivoPorAgendamento(dto.agendamentoId, client);
      if (pagamentoExistente) {
        this.deps.logger.info(
          {
            message: 'payment.reused',
            pagamentoId: pagamentoExistente.id,
            agendamentoId: dto.agendamentoId
          },
          'retomada do pagamento já existente para o agendamento'
        );
        return { pagamento: pagamentoExistente };
      }

      const agendamento = await this.deps.repositorio.valorDoAgendamento(
        dto.agendamentoId,
        client
      );
      if (!agendamento) {
        throw new RecursoNaoEncontradoError('Agendamento', dto.agendamentoId);
      }

      const pagamento = await this.deps.repositorio.criar(
        {
          id: randomUUID(),
          agendamentoId: dto.agendamentoId,
          usuarioId: contexto.usuarioId,
          valorCentavos: agendamento.valor_centavos,
          metodo: dto.metodo
        },
        client
      );

      await this.deps.repositorio.registrarIdempotencia(
        {
          usuarioId: contexto.usuarioId,
          chave: dto.idempotencyKey,
          hashRequisicao: hash,
          pagamentoId: pagamento.id
        },
        client
      );

      return { pagamento };
    });

    // Fora de qualquer transacao: registro da tentativa e chamada ao gateway.
    if (resultado.pagamento.status === 'PENDENTE') {
      await this.processar(resultado.pagamento.id, contexto.correlationId);
    }

    const atualizado = await this.deps.repositorio.consultarPorId(resultado.pagamento.id);
    return this.paraResumido(atualizado ?? resultado.pagamento);
  }

  /**
   * Gatilho automatico: o consumo de agendamento.criado inicia a tentativa de
   * pagamento. A rota de criacao apenas retoma a tentativa existente, de modo
   * que nunca existe mais de um pagamento ativo por agendamento.
   */
  async iniciarPorAgendamento(
    agendamentoId: string,
    correlationId: string
  ): Promise<PagamentoResumido | null> {
    // Transacao curta 1: consulta do pagamento ativo e criacao do pagamento
    // como PENDENTE, quando ainda nao existe pagamento ativo para o agendamento.
    const pagamento = await withTransaction(this.deps.pool, async (client) => {
      const existente =
        await this.deps.repositorio.consultarAtivoPorAgendamento(agendamentoId, client);
      if (existente) {
        return existente;
      }

      const agendamento = await this.deps.repositorio.valorDoAgendamento(agendamentoId, client);
      if (!agendamento) {
        return null;
      }

      return this.deps.repositorio.criar(
        {
          id: randomUUID(),
          agendamentoId,
          usuarioId: agendamento.cliente_id,
          valorCentavos: agendamento.valor_centavos,
          metodo: 'PIX'
        },
        client
      );
    });

    if (!pagamento) {
      return null;
    }

    // Fora de qualquer transacao: registro da tentativa e chamada ao gateway.
    if (pagamento.status === 'PENDENTE') {
      await this.processar(pagamento.id, correlationId);
    }

    const atualizado = await this.deps.repositorio.consultarPorId(pagamento.id);
    return atualizado ? this.paraResumido(atualizado) : null;
  }

  async listar(
    dto: ListarPagamentosDto,
    contexto: ContextoPagamento
  ): Promise<{
    itens: PagamentoResumido[];
    total: number;
    pagina: number;
    tamanho: number;
  }> {
    const filtro =
      contexto.role === 'ADMIN'
        ? { agendamentoId: dto.agendamentoId }
        : { usuarioId: contexto.usuarioId, agendamentoId: dto.agendamentoId };

    const pagina = await this.deps.repositorio.listar({
      ...filtro,
      pagina: dto.pagina,
      tamanho: dto.tamanho
    });

    return {
      itens: pagina.itens.map((item) => this.paraResumido(item)),
      total: pagina.total,
      pagina: dto.pagina,
      tamanho: dto.tamanho
    };
  }

  async consultar(
    id: string,
    contexto: ContextoPagamento
  ): Promise<PagamentoResumido> {
    const pagamento = await this.deps.repositorio.consultarPorId(id);
    if (!pagamento) {
      throw new PagamentoNaoEncontradoError(id);
    }
    if (
      contexto.role !== 'ADMIN' &&
      pagamento.usuario_id !== contexto.usuarioId &&
      contexto.role !== 'PROFESSIONAL'
    ) {
      throw new OperacaoNaoPermitidaError('pagamento de outro usuário');
    }
    return this.paraResumido(pagamento);
  }

  async reembolsar(
    id: string,
    dto: ReembolsarPagamentoDto,
    contexto: ContextoPagamento
  ): Promise<PagamentoResumido> {
    if (contexto.role !== 'ADMIN') {
      throw new OperacaoNaoPermitidaError('somente ADMIN pode reembolsar');
    }
    const pagamento = await this.deps.repositorio.consultarPorId(id);
    if (!pagamento) {
      throw new PagamentoNaoEncontradoError(id);
    }
    if (pagamento.status !== 'CONFIRMADO') {
      throw new PagamentoNaoReembolsavelError(id, pagamento.status);
    }

    const atualizado = await withTransaction(this.deps.pool, async (client) => {
      const resultado = await this.deps.repositorio.atualizarStatus(
        id,
        'REEMBOLSADO',
        undefined,
        client
      );
      const envelope = buildEnvelope({
        type: EVENT_NAMES.PAGAMENTO_REEMBOLSADO,
        aggregateId: id,
        aggregateType: 'Pagamento',
        correlationId: contexto.correlationId,
        payload: {
          pagamentoId: id,
          agendamentoId: pagamento.agendamento_id,
          usuarioId: pagamento.usuario_id,
          valorCentavos: pagamento.valor_centavos,
          moeda: pagamento.moeda,
          motivo: dto.motivo
        }
      });
      await this.deps.outbox.enqueue(client, envelope);
      return resultado;
    });

    return this.paraResumido(atualizado ?? pagamento);
  }

  private async processar(pagamentoId: string, correlationId: string): Promise<void> {
    const pagamento = await this.deps.repositorio.consultarPorId(pagamentoId);
    if (!pagamento) {
      throw new PagamentoNaoEncontradoError(pagamentoId);
    }
    if (pagamento.status !== 'PENDENTE') {
      return;
    }

    // Fora de transacao: o registro da tentativa e a chamada ao gateway nao
    // seguram conexao do pool e nao podem ser desfeitos por rollback.
    await this.deps.repositorio.registrarTentativa(pagamentoId);

    let resposta: RespostaGateway;
    try {
      resposta = await this.deps.gateway.autorizar({
        referencia: pagamento.id,
        valorCentavos: pagamento.valor_centavos,
        moeda: pagamento.moeda,
        metodo: pagamento.metodo
      });
    } catch (erro) {
      // O pagamento continua gravado: volta a PENDENTE, com a contagem de
      // tentativas preservada, para retomada posterior.
      await this.deps.repositorio.atualizarStatus(pagamentoId, 'PENDENTE');
      this.deps.logger.error(
        {
          message: 'payment.gateway_unavailable',
          pagamentoId,
          correlationId,
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'gateway indisponível: pagamento mantido como pendente para retomada'
      );
      throw erro;
    }

    const status = resposta.aprovado ? 'CONFIRMADO' : 'FALHOU';

    // Transacao curta 2: status do pagamento e evento da outbox na mesma
    // transacao.
    await withTransaction(this.deps.pool, async (client) => {
      await this.deps.repositorio.atualizarStatus(
        pagamentoId,
        status,
        resposta.codigoAutorizacao,
        client
      );
      const envelope = buildEnvelope({
        type: resposta.aprovado
          ? EVENT_NAMES.PAGAMENTO_CONFIRMADO
          : EVENT_NAMES.PAGAMENTO_FALHOU,
        aggregateId: pagamentoId,
        aggregateType: 'Pagamento',
        correlationId,
        payload: resposta.aprovado
          ? {
              pagamentoId,
              agendamentoId: pagamento.agendamento_id,
              usuarioId: pagamento.usuario_id,
              valorCentavos: pagamento.valor_centavos,
              moeda: pagamento.moeda,
              codigoAutorizacao: resposta.codigoAutorizacao
            }
          : {
              pagamentoId,
              agendamentoId: pagamento.agendamento_id,
              usuarioId: pagamento.usuario_id,
              valorCentavos: pagamento.valor_centavos,
              moeda: pagamento.moeda,
              motivo: resposta.motivo ?? 'recusa do provedor'
            }
      });
      await this.deps.outbox.enqueue(client, envelope);
    });

    this.deps.logger.info(
      {
        message: 'payment.processed',
        pagamentoId,
        status,
        tentativas: pagamento.tentativas + 1
      },
      'processamento de pagamento concluído'
    );
  }

  private hashRequisicao(dto: CriarPagamentoDto): string {
    return createHash('sha256')
      .update(
        JSON.stringify({
          agendamentoId: dto.agendamentoId,
          metodo: dto.metodo
        })
      )
      .digest('hex');
  }

  private paraResumido(row: PagamentoRow): PagamentoResumido {
    return {
      id: row.id,
      agendamentoId: row.agendamento_id,
      usuarioId: row.usuario_id,
      valorCentavos: row.valor_centavos,
      moeda: row.moeda,
      metodo: row.metodo,
      status: row.status,
      tentativas: row.tentativas,
      gatewayReferencia: row.gateway_referencia,
      criadoEm: row.criado_em.toISOString(),
      atualizadoEm: row.atualizado_em.toISOString()
    };
  }
}
~~~


## src > modules > pagamentos > domain > errors.ts

~~~typescript
import { DomainError } from '../../../shared/errors/base-error.js';

export class PagamentoJaConfirmadoError extends DomainError {
  readonly code = 'PAYMENT_ALREADY_CONFIRMED';
  readonly statusCode = 409;
  constructor(pagamentoId: string) {
    super('O pagamento já está confirmado', { pagamentoId });
  }
}

export class PagamentoNaoEncontradoError extends DomainError {
  readonly code = 'PAYMENT_NOT_FOUND';
  readonly statusCode = 404;
  constructor(pagamentoId: string) {
    super('Pagamento não encontrado', { pagamentoId });
  }
}

export class PagamentoNaoReembolsavelError extends DomainError {
  readonly code = 'PAYMENT_NOT_REFUNDABLE';
  readonly statusCode = 422;
  constructor(pagamentoId: string, status: string) {
    super('Pagamento não está em estado reembolsável', { pagamentoId, status });
  }
}
~~~


## src > modules > pagamentos > domain > pagamento.ts

~~~typescript
export type StatusPagamento =
  | 'PENDENTE'
  | 'PROCESSANDO'
  | 'CONFIRMADO'
  | 'FALHOU'
  | 'REEMBOLSADO';

export interface PagamentoProps {
  id: string;
  agendamentoId: string;
  usuarioId: string;
  valorCentavos: number;
  moeda: string;
  metodo: string;
  status: StatusPagamento;
  tentativas: number;
  gatewayReferencia: string | null;
  criadoEm: Date;
  atualizadoEm: Date;
}

export class Pagamento {
  private constructor(private props: PagamentoProps) {}

  static criar(dados: {
    id: string;
    agendamentoId: string;
    usuarioId: string;
    valorCentavos: number;
    metodo: string;
  }): Pagamento {
    return new Pagamento({
      ...dados,
      moeda: 'BRL',
      status: 'PENDENTE',
      tentativas: 0,
      gatewayReferencia: null,
      criadoEm: new Date(),
      atualizadoEm: new Date()
    });
  }

  static restaurar(props: PagamentoProps): Pagamento {
    return new Pagamento(props);
  }

  get id(): string {
    return this.props.id;
  }

  get status(): StatusPagamento {
    return this.props.status;
  }

  get agendamentoId(): string {
    return this.props.agendamentoId;
  }

  get valorCentavos(): number {
    return this.props.valorCentavos;
  }

  get usuarioId(): string {
    return this.props.usuarioId;
  }

  get tentativas(): number {
    return this.props.tentativas;
  }

  get gatewayReferencia(): string | null {
    return this.props.gatewayReferencia;
  }

  iniciarProcessamento(): void {
    this.props = {
      ...this.props,
      status: 'PROCESSANDO',
      tentativas: this.props.tentativas + 1,
      atualizadoEm: new Date()
    };
  }

  confirmar(referencia: string): void {
    this.props = {
      ...this.props,
      status: 'CONFIRMADO',
      gatewayReferencia: referencia,
      atualizadoEm: new Date()
    };
  }

  falhar(): void {
    this.props = { ...this.props, status: 'FALHOU', atualizadoEm: new Date() };
  }

  reembolsar(): void {
    this.props = { ...this.props, status: 'REEMBOLSADO', atualizadoEm: new Date() };
  }

  toSnapshot(): PagamentoProps {
    return { ...this.props };
  }
}
~~~


## src > modules > pagamentos > infrastructure > gateway > gateway-resiliente.ts

~~~typescript
import {
  CircuitBreaker,
  CircuitOpenError
} from '../../../../shared/resilience/circuit-breaker.js';
import { GatewayIndisponivelError } from '../../../../shared/errors/concrete-errors.js';
import type { AppLogger } from '../../../../shared/logger/logger.js';
import type { DadosAutorizacao, PagamentoGateway, RespostaGateway } from './pagamento-gateway.js';

export interface GatewayResilienteOptions {
  timeoutMs: number;
  maxAttempts: number;
  baseDelayMs: number;
  circuitBreaker: CircuitBreaker;
}

export class TimeoutDoGatewayError extends Error {
  constructor(timeoutMs: number) {
    super('Tempo limite excedido na chamada ao gateway');
    this.name = 'TimeoutDoGatewayError';
  }
}

/**
 * Aplica timeout por tentativa, repeticao com espera crescente e circuit
 * breaker. O budget total fica em 3 tentativas de 500 ms mais 300 ms de
 * espera, dentro da janela de 2 s do pagamento.
 */
export class GatewayResiliente implements PagamentoGateway {
  constructor(
    private readonly gateway: PagamentoGateway,
    private readonly opcoes: GatewayResilienteOptions,
    private readonly logger: AppLogger
  ) {}

  async autorizar(dados: DadosAutorizacao): Promise<RespostaGateway> {
    let ultimaErro: unknown;
    for (let tentativa = 1; tentativa <= this.opcoes.maxAttempts; tentativa += 1) {
      const inicio = process.hrtime.bigint();
      try {
        const resposta = await this.opcoes.circuitBreaker.executar(() =>
          this.comTimeout(() => this.gateway.autorizar(dados))
        );
        this.logger.info(
          {
            message: 'payment.gateway.call',
            tentativa,
            aprovado: resposta.aprovado,
            durationMs: Math.round(
              (Number(process.hrtime.bigint() - inicio) / 1_000_000) * 100
            ) / 100
          },
          'chamada ao gateway concluída'
        );
        return resposta;
      } catch (erro) {
        ultimaErro = erro;
        const duracao = Math.round(
          (Number(process.hrtime.bigint() - inicio) / 1_000_000) * 100
        ) / 100;
        this.logger.warn(
          {
            message: 'payment.gateway.retry',
            tentativa,
            duracaoMs: duracao,
            erro: erro instanceof Error ? erro.message : String(erro),
            circuito: this.opcoes.circuitBreaker.snapshot.estado
          },
          'falha na chamada ao gateway'
        );
        if (tentativa < this.opcoes.maxAttempts) {
          await this.esperar(this.opcoes.baseDelayMs * tentativa);
        }
      }
    }
    throw new GatewayIndisponivelError(
      {
        tentativas: this.opcoes.maxAttempts,
        causa: ultimaErro instanceof Error ? ultimaErro.message : undefined
      },
      ultimaErro
    );
  }

  private comTimeout<T>(acao: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const temporizador = setTimeout(() => {
        reject(new TimeoutDoGatewayError(this.opcoes.timeoutMs));
      }, this.opcoes.timeoutMs);
      acao()
        .then((resultado) => {
          clearTimeout(temporizador);
          resolve(resultado);
        })
        .catch((erro: unknown) => {
          clearTimeout(temporizador);
          reject(erro);
        });
    });
  }

  private esperar(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export { CircuitOpenError };
~~~


## src > modules > pagamentos > infrastructure > gateway > pagamento-gateway.ts

~~~typescript
export interface DadosAutorizacao {
  referencia: string;
  valorCentavos: number;
  moeda: string;
  metodo: string;
}

export interface RespostaGateway {
  aprovado: boolean;
  codigoAutorizacao: string | null;
  motivo: string | null;
}

export interface PagamentoGateway {
  autorizar(dados: DadosAutorizacao): Promise<RespostaGateway>;
}

export interface GatewaySimuladoOptions {
  latenciaMs?: number;
  taxaRecusa?: number;
  /** Valor em centavos usado para forçar recusa, util em testes. */
  valorRecusado?: number;
}

/**
 * Adaptador simulado do gateway. Nao ha integracao externa real no projeto:
 * a decisao e deterministica e configuravel, e nenhuma informacao de cartao
 * e recebida ou registrada.
 */
export class GatewaySimulado implements PagamentoGateway {
  private readonly latenciaMs: number;
  private readonly taxaRecusa: number;
  private readonly valorRecusado?: number;

  constructor(opcoes: GatewaySimuladoOptions = {}) {
    this.latenciaMs = opcoes.latenciaMs ?? 40;
    this.taxaRecusa = opcoes.taxaRecusa ?? 0.05;
    this.valorRecusado = opcoes.valorRecusado;
  }

  async autorizar(dados: DadosAutorizacao): Promise<RespostaGateway> {
    await new Promise((resolve) => setTimeout(resolve, this.latenciaMs));
    const recusadoPorValor =
      this.valorRecusado !== undefined && dados.valorCentavos === this.valorRecusado;
    const recusadoPorSorteio = Math.random() < this.taxaRecusa;
    if (recusadoPorValor || recusadoPorSorteio) {
      return {
        aprovado: false,
        codigoAutorizacao: null,
        motivo: recusadoPorValor
          ? 'recusa simulada por valor de teste'
          : 'recusa simulada do provedor'
      };
    }
    return {
      aprovado: true,
      codigoAutorizacao: 'AUTH-' + dados.referencia.slice(0, 8).toUpperCase(),
      motivo: null
    };
  }
}
~~~


## src > modules > pagamentos > infrastructure > pagamento-repository.ts

~~~typescript
import type { Pool, PoolClient } from 'pg';

export interface PagamentoRow {
  id: string;
  agendamento_id: string;
  usuario_id: string;
  valor_centavos: number;
  moeda: string;
  metodo: string;
  status: string;
  tentativas: number;
  gateway_referencia: string | null;
  criado_em: Date;
  atualizado_em: Date;
}

export class PagamentoRepository {
  constructor(private readonly pool: Pool) {}

  async criar(
    dados: {
      id: string;
      agendamentoId: string;
      usuarioId: string;
      valorCentavos: number;
      metodo: string;
    },
    client?: PoolClient
  ): Promise<PagamentoRow> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<PagamentoRow>(
      'INSERT INTO pagamentos.pagamentos ' +
        '(id, agendamento_id, usuario_id, valor_centavos, metodo, status) ' +
        'VALUES ($1, $2, $3, $4, $5, $6) ' +
        'RETURNING id, agendamento_id, usuario_id, valor_centavos, moeda, metodo, status, tentativas, gateway_referencia, criado_em, atualizado_em',
      [
        dados.id,
        dados.agendamentoId,
        dados.usuarioId,
        dados.valorCentavos,
        dados.metodo,
        'PENDENTE'
      ]
    );
    return resultado.rows[0] as PagamentoRow;
  }

  async consultarPorId(id: string, client?: PoolClient): Promise<PagamentoRow | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<PagamentoRow>(
      'SELECT id, agendamento_id, usuario_id, valor_centavos, moeda, metodo, status, tentativas, gateway_referencia, criado_em, atualizado_em ' +
        'FROM pagamentos.pagamentos WHERE id = $1',
      [id]
    );
    return resultado.rows[0] ?? null;
  }

  async consultarAtivoPorAgendamento(
    agendamentoId: string,
    client?: PoolClient
  ): Promise<PagamentoRow | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<PagamentoRow>(
      "SELECT id, agendamento_id, usuario_id, valor_centavos, moeda, metodo, status, tentativas, gateway_referencia, criado_em, atualizado_em " +
        "FROM pagamentos.pagamentos WHERE agendamento_id = $1 AND status IN ('PENDENTE', 'PROCESSANDO', 'CONFIRMADO') " +
        'ORDER BY criado_em DESC LIMIT 1',
      [agendamentoId]
    );
    return resultado.rows[0] ?? null;
  }

  async atualizarStatus(
    id: string,
    status: string,
    gatewayReferencia?: string | null,
    client?: PoolClient
  ): Promise<PagamentoRow | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<PagamentoRow>(
      'UPDATE pagamentos.pagamentos SET status = $2, gateway_referencia = COALESCE($3, gateway_referencia), atualizado_em = now() ' +
        'WHERE id = $1 ' +
        'RETURNING id, agendamento_id, usuario_id, valor_centavos, moeda, metodo, status, tentativas, gateway_referencia, criado_em, atualizado_em',
      [id, status, gatewayReferencia ?? null]
    );
    return resultado.rows[0] ?? null;
  }

  async registrarTentativa(id: string, client?: PoolClient): Promise<void> {
    const executor = client ?? this.pool;
    await executor.query(
      'UPDATE pagamentos.pagamentos SET status = $2, tentativas = tentativas + 1, atualizado_em = now() WHERE id = $1',
      [id, 'PROCESSANDO']
    );
  }

  async listar(
    filtros: {
      usuarioId?: string;
      agendamentoId?: string;
      pagina: number;
      tamanho: number;
    },
    client?: PoolClient
  ): Promise<{ itens: PagamentoRow[]; total: number }> {
    const executor = client ?? this.pool;
    const condicoes: string[] = [];
    const valores: unknown[] = [];
    if (filtros.usuarioId) {
      valores.push(filtros.usuarioId);
      condicoes.push('usuario_id = $' + valores.length);
    }
    if (filtros.agendamentoId) {
      valores.push(filtros.agendamentoId);
      condicoes.push('agendamento_id = $' + valores.length);
    }
    const where = condicoes.length > 0 ? 'WHERE ' + condicoes.join(' AND ') : '';
    const offset = (filtros.pagina - 1) * filtros.tamanho;

    const total = await executor.query<{ total: string }>(
      'SELECT count(*)::text AS total FROM pagamentos.pagamentos ' + where,
      valores
    );
    const itens = await executor.query<PagamentoRow>(
      'SELECT id, agendamento_id, usuario_id, valor_centavos, moeda, metodo, status, tentativas, gateway_referencia, criado_em, atualizado_em ' +
        'FROM pagamentos.pagamentos ' +
        where +
        ' ORDER BY criado_em DESC LIMIT $' +
        (valores.length + 1) +
        ' OFFSET $' +
        (valores.length + 2),
      [...valores, filtros.tamanho, offset]
    );
    return { itens: itens.rows, total: Number(total.rows[0]?.total ?? 0) };
  }

  async registrarIdempotencia(
    dados: {
      usuarioId: string;
      chave: string;
      hashRequisicao: string;
      pagamentoId: string;
    },
    client?: PoolClient
  ): Promise<void> {
    const executor = client ?? this.pool;
    await executor.query(
      'INSERT INTO pagamentos.idempotencia (usuario_id, chave, hash_requisicao, pagamento_id) ' +
        'VALUES ($1, $2, $3, $4) ON CONFLICT (usuario_id, chave) DO NOTHING',
      [dados.usuarioId, dados.chave, dados.hashRequisicao, dados.pagamentoId]
    );
  }

  async buscarIdempotencia(
    usuarioId: string,
    chave: string,
    client?: PoolClient
  ): Promise<{ hash_requisicao: string; pagamento_id: string } | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<{
      hash_requisicao: string;
      pagamento_id: string;
    }>(
      'SELECT hash_requisicao, pagamento_id FROM pagamentos.idempotencia WHERE usuario_id = $1 AND chave = $2',
      [usuarioId, chave]
    );
    return resultado.rows[0] ?? null;
  }

  async valorDoAgendamento(
    agendamentoId: string,
    client?: PoolClient
  ): Promise<{
    valor_centavos: number;
    cliente_id: string;
  } | null> {
    const executor = client ?? this.pool;
    const resultado = await executor.query<{
      valor_centavos: number;
      cliente_id: string;
    }>(
      'SELECT valor_centavos, cliente_id FROM agendamento.appointments WHERE id = $1',
      [agendamentoId]
    );
    return resultado.rows[0] ?? null;
  }
}
~~~


## src > modules > pagamentos > presentation > pagamento.controller.ts

~~~typescript
import type { Request, Response } from 'express';
import { asyncHandler } from '../../../shared/http/async-handler.js';
import { OperacaoNaoPermitidaError } from '../../../shared/errors/concrete-errors.js';
import {
  criarPagamentoSchema,
  listarPagamentosSchema,
  reembolsarPagamentoSchema,
  type CriarPagamentoDto,
  type ListarPagamentosDto,
  type ReembolsarPagamentoDto
} from '../application/dto/pagamento.dto.js';
import {
  PagamentoService,
  type ContextoPagamento
} from '../application/pagamento.service.js';

function contextoDaRequisicao(req: Request): ContextoPagamento {
  if (!req.auth) {
    throw new OperacaoNaoPermitidaError('usuário não autenticado');
  }
  return {
    requestId: req.requestId,
    correlationId: req.correlationId,
    usuarioId: req.auth.userId,
    role: req.auth.role
  };
}

export function criarControladorPagamento(service: PagamentoService) {
  return {
    listar: asyncHandler(async (req: Request, res: Response) => {
      const dto: ListarPagamentosDto = listarPagamentosSchema.parse(req.query);
      const resultado = await service.listar(dto, contextoDaRequisicao(req));
      res.status(200).json(resultado);
    }),

    criar: asyncHandler(async (req: Request, res: Response) => {
      const corpo = criarPagamentoSchema.parse(req.body);
      const chave = req.header('idempotency-key') ?? corpo.idempotencyKey;
      const dto: CriarPagamentoDto = { ...corpo, idempotencyKey: chave };
      const pagamento = await service.criar(dto, contextoDaRequisicao(req));
      res.status(201).json(pagamento);
    }),

    consultar: asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params['paymentId']);
      const pagamento = await service.consultar(id, contextoDaRequisicao(req));
      res.status(200).json(pagamento);
    }),

    reembolsar: asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params['paymentId']);
      const dto: ReembolsarPagamentoDto = reembolsarPagamentoSchema.parse(req.body);
      const pagamento = await service.reembolsar(id, dto, contextoDaRequisicao(req));
      res.status(200).json(pagamento);
    })
  };
}
~~~


## src > modules > pagamentos > presentation > pagamento.routes.ts

~~~typescript
import { Router } from 'express';
import { authenticate, authorize, type TokenConfig } from '../../../shared/http/auth.middleware.js';
import { criarControladorPagamento } from './pagamento.controller.js';
import type { PagamentoService } from '../application/pagamento.service.js';

export function criarRotasPagamentos(
  service: PagamentoService,
  tokenConfig: TokenConfig
): Router {
  const rotas = Router();
  const controlador = criarControladorPagamento(service);
  const autenticado = authenticate(tokenConfig);

  rotas.get('/payments', autenticado, controlador.listar);
  rotas.post('/payments', autenticado, controlador.criar);
  rotas.get('/payments/:paymentId', autenticado, controlador.consultar);
  rotas.post(
    '/payments/:paymentId/refund',
    autenticado,
    authorize('ADMIN'),
    controlador.reembolsar
  );

  return rotas;
}
~~~


## src > modules > usuarios > application > auth.service.ts

~~~typescript
import { randomUUID } from 'node:crypto';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import {
  signAccessToken,
  signRefreshToken,
  type TokenConfig
} from '../../../shared/http/auth.middleware.js';
import type { AppLogger } from '../../../shared/logger/logger.js';
import {
  CredenciaisInvalidasError,
  TokenInvalidoError
} from '../domain/errors.js';
import type { PapelUsuario } from '../domain/usuario.js';
import type {
  UsuarioAutenticacaoRow,
  UsuarioRepository
} from '../infrastructure/usuario-repository.js';
import type { PasswordHasher } from '../infrastructure/password-hasher.js';
import type {
  CadastrarUsuarioDto,
  LoginDto,
  RenovarTokenDto
} from './dto/auth.dto.js';

const HASH_SENHA_INEXISTENTE =
  '$argon2id$v=19$m=19456,t=2,p=1$bV7pMhZnUheoeXJhuMrvzA$IU24+wI4sRksIDRBHtjTfvvq/3vNkfJU3f7ZyQ/QziI';

const PAPEIS: readonly PapelUsuario[] = ['CLIENT', 'PROFESSIONAL', 'ADMIN'];

export interface UsuarioPublico {
  id: string;
  nome: string;
  email: string;
  papel: PapelUsuario;
  professionalId?: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface RespostaAutenticacao {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  usuario: UsuarioPublico;
}

export interface AuthServiceDependencies {
  repository: UsuarioRepository;
  hasher: PasswordHasher;
  tokenConfig: TokenConfig;
  logger?: AppLogger;
}

export class AuthService {
  constructor(private readonly deps: AuthServiceDependencies) {}

  async registrar(dto: CadastrarUsuarioDto): Promise<RespostaAutenticacao> {
    const usuarioId = randomUUID();
    const perfilProfissionalId =
      dto.papel === 'PROFESSIONAL' && dto.perfilProfissional
        ? randomUUID()
        : undefined;

    const senhaHash = await this.deps.hasher.hashSenha(dto.senha);
    const usuario = await this.deps.repository.criar({
      id: usuarioId,
      nome: dto.nome.trim(),
      email: dto.email.trim().toLowerCase(),
      senhaHash,
      papel: dto.papel,
      ...(dto.perfilProfissional && perfilProfissionalId
        ? {
            perfilProfissional: {
              id: perfilProfissionalId,
              especialidade: dto.perfilProfissional.especialidade,
              descricao: dto.perfilProfissional.descricao,
              valorHoraCentavos: dto.perfilProfissional.valorHoraCentavos
            }
          }
        : {})
    });

    this.deps.logger?.info(
      { message: 'auth.user_registered', userId: usuario.id, role: usuario.papel },
      'usuário cadastrado'
    );

    return this.emitirTokens(usuario);
  }

  async autenticar(dto: LoginDto): Promise<RespostaAutenticacao> {
    const usuario = await this.deps.repository.buscarPorEmail(
      dto.email.trim().toLowerCase()
    );

    if (!usuario) {
      await this.verificarHashInexistente(dto.senha);
      throw new CredenciaisInvalidasError();
    }

    let senhaValida = false;
    try {
      senhaValida = await this.deps.hasher.verificarSenha(
        usuario.senha_hash,
        dto.senha
      );
    } catch {
      senhaValida = false;
    }

    if (!senhaValida) {
      throw new CredenciaisInvalidasError();
    }

    this.deps.logger?.info(
      { message: 'auth.login_succeeded', userId: usuario.id },
      'autenticação concluída'
    );
    return this.emitirTokens(usuario);
  }

  async renovarToken(
    entrada: string | RenovarTokenDto
  ): Promise<RespostaAutenticacao> {
    const refreshToken =
      typeof entrada === 'string' ? entrada : entrada.refreshToken;

    let payload: JwtPayload;
    try {
      const decodificado = jwt.verify(
        refreshToken,
        this.deps.tokenConfig.refreshSecret
      );
      if (typeof decodificado === 'string') {
        throw new TokenInvalidoError();
      }
      payload = decodificado;
    } catch (erro) {
      if (erro instanceof TokenInvalidoError) {
        throw erro;
      }
      throw new TokenInvalidoError();
    }

    if (
      payload.type !== 'refresh' ||
      typeof payload.sub !== 'string' ||
      typeof payload['role'] !== 'string' ||
      !PAPEIS.includes(payload['role'] as PapelUsuario)
    ) {
      throw new TokenInvalidoError();
    }

    const usuario = await this.deps.repository.buscarPorId(payload.sub);
    if (!usuario) {
      throw new TokenInvalidoError();
    }

    return this.emitirTokens(usuario);
  }

  async consultarPerfil(usuarioId: string): Promise<UsuarioPublico> {
    const usuario = await this.deps.repository.buscarPorId(usuarioId);
    if (!usuario) {
      throw new TokenInvalidoError();
    }
    return this.paraUsuarioPublico(usuario);
  }

  private emitirTokens(usuario: UsuarioAutenticacaoRow): RespostaAutenticacao {
    const payloadAcesso = {
      sub: usuario.id,
      role: usuario.papel,
      ...(usuario.profissional_id
        ? { professionalId: usuario.profissional_id }
        : {})
    };

    const accessToken = signAccessToken(
      payloadAcesso,
      this.deps.tokenConfig
    );
    const refreshToken = signRefreshToken(
      { sub: usuario.id, role: usuario.papel },
      this.deps.tokenConfig
    );

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.deps.tokenConfig.accessTtlSeconds,
      usuario: this.paraUsuarioPublico(usuario)
    };
  }

  private paraUsuarioPublico(usuario: UsuarioAutenticacaoRow): UsuarioPublico {
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      papel: usuario.papel,
      ...(usuario.profissional_id
        ? { professionalId: usuario.profissional_id }
        : {}),
      criadoEm: usuario.criado_em.toISOString(),
      atualizadoEm: usuario.atualizado_em.toISOString()
    };
  }

  private async verificarHashInexistente(senha: string): Promise<void> {
    try {
      await this.deps.hasher.verificarSenha(HASH_SENHA_INEXISTENTE, senha);
    } catch {
      // A resposta ao cliente deve ser a mesma tanto para email inexistente
      // quanto para senha incorreta.
    }
  }
}
~~~


## src > modules > usuarios > application > dto > auth.dto.ts

~~~typescript
import { z } from 'zod';

const perfilProfissionalSchema = z.object({
  especialidade: z.string().trim().min(2).max(120),
  descricao: z.string().trim().max(2_000).default(''),
  valorHoraCentavos: z.number().int().min(0).max(100_000_000)
});

export const cadastrarUsuarioSchema = z
  .object({
    nome: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
    senha: z.string().min(8).max(72),
    papel: z.enum(['CLIENT', 'PROFESSIONAL', 'ADMIN']),
    perfilProfissional: perfilProfissionalSchema.optional()
  })
  .superRefine((dados, contexto) => {
    if (dados.papel !== 'PROFESSIONAL' && dados.perfilProfissional !== undefined) {
      contexto.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['perfilProfissional'],
        message: 'perfilProfissional é permitido somente para PROFESSIONAL'
      });
    }
  });

export const registrarUsuarioSchema = cadastrarUsuarioSchema;

export const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  senha: z.string().min(1).max(72)
});

export const autenticarUsuarioSchema = loginSchema;

export const renovarTokenSchema = z.object({
  refreshToken: z.string().min(1)
});

export type CadastrarUsuarioDto = z.infer<typeof cadastrarUsuarioSchema>;
export type RegistrarUsuarioDto = z.infer<typeof registrarUsuarioSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
export type AutenticarUsuarioDto = z.infer<typeof autenticarUsuarioSchema>;
export type RenovarTokenDto = z.infer<typeof renovarTokenSchema>;
export type PerfilProfissionalDto = z.infer<typeof perfilProfissionalSchema>;
~~~


## src > modules > usuarios > application > usuario.service.ts

~~~typescript
import { RecursoNaoEncontradoError } from '../../../shared/errors/concrete-errors.js';
import type { UsuarioRepository } from '../infrastructure/usuario-repository.js';

export interface UsuarioServiceDependencies {
  repository: UsuarioRepository;
}

export class UsuarioService {
  constructor(private readonly deps: UsuarioServiceDependencies) {}

  async consultarPorId(id: string): Promise<{
    id: string;
    nome: string;
    email: string;
    papel: string;
    professionalId?: string;
    criadoEm: string;
    atualizadoEm: string;
  }> {
    const usuario = await this.deps.repository.buscarPorId(id);
    if (!usuario) {
      throw new RecursoNaoEncontradoError('Usuário', id);
    }
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      papel: usuario.papel,
      ...(usuario.profissional_id
        ? { professionalId: usuario.profissional_id }
        : {}),
      criadoEm: usuario.criado_em.toISOString(),
      atualizadoEm: usuario.atualizado_em.toISOString()
    };
  }
}
~~~


## src > modules > usuarios > domain > errors.ts

~~~typescript
import { ApplicationError, DomainError } from '../../../shared/errors/base-error.js';

export class EmailJaCadastradoError extends DomainError {
  readonly code = 'EMAIL_ALREADY_REGISTERED';
  readonly statusCode = 409;

  constructor() {
    super('Já existe um usuário cadastrado com este email', {
      campo: 'email'
    });
  }
}

export class CredenciaisInvalidasError extends ApplicationError {
  readonly code = 'INVALID_CREDENTIALS';
  readonly statusCode = 401;

  constructor() {
    super('Credenciais inválidas');
  }
}

export class TokenInvalidoError extends ApplicationError {
  readonly code = 'INVALID_TOKEN';
  readonly statusCode = 401;

  constructor() {
    super('Token de refresh inválido ou expirado');
  }
}

export class PerfilProfissionalInvalidoError extends DomainError {
  readonly code = 'INVALID_PROFESSIONAL_PROFILE';
  readonly statusCode = 422;

  constructor(motivo: string) {
    super('Perfil profissional inválido: ' + motivo, { motivo });
  }
}
~~~


## src > modules > usuarios > domain > usuario.ts

~~~typescript
import type { Papel } from '../../../shared/http/auth.middleware.js';
import { PerfilProfissionalInvalidoError } from './errors.js';

export type PapelUsuario = Papel;

export interface PerfilProfissionalProps {
  id: string;
  usuarioId: string;
  especialidade: string;
  descricao: string;
  valorHoraCentavos: number;
  criadoEm: Date;
  atualizadoEm: Date;
}

export interface UsuarioProps {
  id: string;
  nome: string;
  email: string;
  papel: PapelUsuario;
  perfilProfissional?: PerfilProfissionalProps | null;
  criadoEm: Date;
  atualizadoEm: Date;
}

export class Usuario {
  private constructor(private readonly props: UsuarioProps) {}

  static criar(dados: {
    id: string;
    nome: string;
    email: string;
    papel: PapelUsuario;
    perfilProfissional?: PerfilProfissionalProps | null;
    criadoEm?: Date;
    atualizadoEm?: Date;
  }): Usuario {
    const nome = dados.nome.trim();
    const email = dados.email.trim().toLowerCase();

    if (nome.length < 2) {
      throw new PerfilProfissionalInvalidoError('nome deve ter ao menos dois caracteres');
    }
    if (!email.includes('@')) {
      throw new PerfilProfissionalInvalidoError('email inválido');
    }
    if (dados.papel !== 'PROFESSIONAL' && dados.perfilProfissional) {
      throw new PerfilProfissionalInvalidoError(
        'perfil profissional é permitido somente para PROFESSIONAL'
      );
    }
    if (
      dados.perfilProfissional &&
      dados.perfilProfissional.valorHoraCentavos < 0
    ) {
      throw new PerfilProfissionalInvalidoError(
        'valorHoraCentavos não pode ser negativo'
      );
    }

    const agora = new Date();
    return new Usuario({
      id: dados.id,
      nome,
      email,
      papel: dados.papel,
      ...(dados.perfilProfissional
        ? { perfilProfissional: dados.perfilProfissional }
        : {}),
      criadoEm: dados.criadoEm ?? agora,
      atualizadoEm: dados.atualizadoEm ?? agora
    });
  }

  static restaurar(props: UsuarioProps): Usuario {
    return new Usuario({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get nome(): string {
    return this.props.nome;
  }

  get email(): string {
    return this.props.email;
  }

  get papel(): PapelUsuario {
    return this.props.papel;
  }

  get perfilProfissional(): PerfilProfissionalProps | null {
    return this.props.perfilProfissional ?? null;
  }

  get criadoEm(): Date {
    return this.props.criadoEm;
  }

  get atualizadoEm(): Date {
    return this.props.atualizadoEm;
  }

  toSnapshot(): UsuarioProps {
    return {
      ...this.props,
      ...(this.props.perfilProfissional
        ? { perfilProfissional: { ...this.props.perfilProfissional } }
        : { perfilProfissional: null })
    };
  }
}
~~~


## src > modules > usuarios > infrastructure > password-hasher.ts

~~~typescript
import { hash, verify, type Options } from '@node-rs/argon2';

const ARGON2ID_OPCOES: Options = {
  algorithm: 2,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32
};

export interface PasswordHasher {
  hashSenha(senha: string): Promise<string>;
  verificarSenha(hash: string, senha: string): Promise<boolean>;
}

export async function hashSenhaArgon2id(senha: string): Promise<string> {
  return hash(senha, ARGON2ID_OPCOES);
}

export async function verificarSenhaArgon2id(
  senhaHash: string,
  senha: string
): Promise<boolean> {
  return verify(senhaHash, senha, ARGON2ID_OPCOES);
}

export class Argon2PasswordHasher implements PasswordHasher {
  hashSenha(senha: string): Promise<string> {
    return hashSenhaArgon2id(senha);
  }

  verificarSenha(hash: string, senha: string): Promise<boolean> {
    return verificarSenhaArgon2id(hash, senha);
  }
}
~~~


## src > modules > usuarios > infrastructure > usuario-repository.ts

~~~typescript
import type { Pool, PoolClient } from 'pg';
import { query, withTransaction } from '../../../shared/database/pool.js';
import {
  BancoIndisponivelError,
  ConflitoDeRegraError
} from '../../../shared/errors/concrete-errors.js';
import { EmailJaCadastradoError } from '../domain/errors.js';
import type { PapelUsuario } from '../domain/usuario.js';
import {
  hashSenhaArgon2id,
  verificarSenhaArgon2id,
  type PasswordHasher
} from './password-hasher.js';

export interface UsuarioRow {
  id: string;
  nome: string;
  email: string;
  senha_hash: string;
  papel: PapelUsuario;
  criado_em: Date;
  atualizado_em: Date;
}

export interface ProfissionalRow {
  id: string;
  usuario_id: string;
  especialidade: string;
  descricao: string;
  valor_hora_centavos: number;
  criado_em: Date;
  atualizado_em: Date;
}

export interface UsuarioAutenticacaoRow extends UsuarioRow {
  profissional_id: string | null;
}

export interface CriarUsuarioRepositoryInput {
  id: string;
  nome: string;
  email: string;
  senhaHash: string;
  papel: PapelUsuario;
  perfilProfissional?: {
    id: string;
    especialidade: string;
    descricao: string;
    valorHoraCentavos: number;
  };
}

interface ErroPostgres {
  code?: string;
  constraint?: string;
}

export class UsuarioRepository implements PasswordHasher {
  constructor(private readonly pool: Pool) {}

  async hashSenha(senha: string): Promise<string> {
    return hashSenhaArgon2id(senha);
  }

  async verificarSenha(hash: string, senha: string): Promise<boolean> {
    return verificarSenhaArgon2id(hash, senha);
  }

  async buscarPorEmail(email: string): Promise<UsuarioAutenticacaoRow | null> {
    const linhas = await query<UsuarioAutenticacaoRow>(
      this.pool,
      'SELECT u.id, u.nome, u.email, u.senha_hash, u.papel, u.criado_em, u.atualizado_em, p.id AS profissional_id ' +
        'FROM usuarios.usuarios AS u ' +
        'LEFT JOIN usuarios.profissionais AS p ON p.usuario_id = u.id ' +
        'WHERE lower(u.email) = lower($1) ' +
        'LIMIT 1',
      [email]
    );
    return linhas[0] ?? null;
  }

  async buscarPorId(id: string): Promise<UsuarioAutenticacaoRow | null> {
    const linhas = await query<UsuarioAutenticacaoRow>(
      this.pool,
      'SELECT u.id, u.nome, u.email, u.senha_hash, u.papel, u.criado_em, u.atualizado_em, p.id AS profissional_id ' +
        'FROM usuarios.usuarios AS u ' +
        'LEFT JOIN usuarios.profissionais AS p ON p.usuario_id = u.id ' +
        'WHERE u.id = $1 ' +
        'LIMIT 1',
      [id]
    );
    return linhas[0] ?? null;
  }

  async criar(dados: CriarUsuarioRepositoryInput): Promise<UsuarioAutenticacaoRow> {
    try {
      return await withTransaction(this.pool, async (client) => {
        const usuario = await this.criarUsuario(client, dados);
        if (dados.perfilProfissional) {
          await this.criarProfissional(client, {
            ...dados.perfilProfissional,
            usuarioId: dados.id
          });
        }
        return {
          ...usuario,
          profissional_id: dados.perfilProfissional?.id ?? null
        };
      });
    } catch (erro) {
      if (erro instanceof EmailJaCadastradoError) {
        throw erro;
      }
      if (erro instanceof ConflitoDeRegraError) {
        throw erro;
      }
      const postgres = erro as ErroPostgres;
      if (postgres.code === '23505') {
        if (postgres.constraint?.includes('email')) {
          throw new EmailJaCadastradoError();
        }
        throw new ConflitoDeRegraError('conflito de unicidade ao cadastrar usuário');
      }
      throw new BancoIndisponivelError('criar usuário', erro);
    }
  }

  async criarUsuario(
    client: PoolClient,
    dados: CriarUsuarioRepositoryInput
  ): Promise<UsuarioRow> {
    const resultado = await client.query<UsuarioRow>(
      'INSERT INTO usuarios.usuarios (id, nome, email, senha_hash, papel) ' +
        'VALUES ($1, $2, $3, $4, $5) ' +
        'RETURNING id, nome, email, senha_hash, papel, criado_em, atualizado_em',
      [dados.id, dados.nome, dados.email, dados.senhaHash, dados.papel]
    );
    const usuario = resultado.rows[0];
    if (!usuario) {
      throw new BancoIndisponivelError('criar usuário');
    }
    return usuario;
  }

  async criarProfissional(
    client: PoolClient,
    dados: {
      id: string;
      usuarioId: string;
      especialidade: string;
      descricao: string;
      valorHoraCentavos: number;
    }
  ): Promise<ProfissionalRow> {
    const resultado = await client.query<ProfissionalRow>(
      'INSERT INTO usuarios.profissionais ' +
        '(id, usuario_id, especialidade, descricao, valor_hora_centavos) ' +
        'VALUES ($1, $2, $3, $4, $5) ' +
        'RETURNING id, usuario_id, especialidade, descricao, valor_hora_centavos, criado_em, atualizado_em',
      [
        dados.id,
        dados.usuarioId,
        dados.especialidade,
        dados.descricao,
        dados.valorHoraCentavos
      ]
    );
    const profissional = resultado.rows[0];
    if (!profissional) {
      throw new BancoIndisponivelError('criar perfil profissional');
    }
    return profissional;
  }
}
~~~


## src > modules > usuarios > presentation > auth.controller.ts

~~~typescript
import type { Request, Response } from 'express';
import { asyncHandler } from '../../../shared/http/async-handler.js';
import { OperacaoNaoPermitidaError } from '../../../shared/errors/concrete-errors.js';
import type { AuthService } from '../application/auth.service.js';
import {
  cadastrarUsuarioSchema,
  loginSchema,
  renovarTokenSchema
} from '../application/dto/auth.dto.js';

export function criarControladorAuth(service: AuthService) {
  return {
    registrar: asyncHandler(async (req: Request, res: Response) => {
      const dto = cadastrarUsuarioSchema.parse(req.body);
      const resultado = await service.registrar(dto);
      res.status(201).json(resultado);
    }),

    login: asyncHandler(async (req: Request, res: Response) => {
      const dto = loginSchema.parse(req.body);
      const resultado = await service.autenticar(dto);
      res.status(200).json(resultado);
    }),

    renovarToken: asyncHandler(async (req: Request, res: Response) => {
      const dto = renovarTokenSchema.parse(req.body);
      const resultado = await service.renovarToken(dto);
      res.status(200).json(resultado);
    }),

    perfil: asyncHandler(async (req: Request, res: Response) => {
      if (!req.auth) {
        throw new OperacaoNaoPermitidaError('usuário não autenticado');
      }
      const usuario = await service.consultarPerfil(req.auth.userId);
      res.status(200).json(usuario);
    })
  };
}
~~~


## src > modules > usuarios > presentation > auth.routes.ts

~~~typescript
import { Router } from 'express';
import { authenticate, type TokenConfig } from '../../../shared/http/auth.middleware.js';
import type { AuthService } from '../application/auth.service.js';
import { criarControladorAuth } from './auth.controller.js';

export function criarRotasAuth(
  authService: AuthService,
  tokenConfig: TokenConfig
): Router {
  const rotas = Router();
  const controlador = criarControladorAuth(authService);

  rotas.post('/register', controlador.registrar);
  rotas.post('/login', controlador.login);
  rotas.post('/refresh', controlador.renovarToken);
  rotas.get('/me', authenticate(tokenConfig), controlador.perfil);

  return rotas;
}
~~~


## src > server.ts

~~~typescript
import 'dotenv/config';
import { createPool } from './shared/database/pool.js';
import { createRedisClients } from './shared/cache/redis-client.js';
import { CacheAside } from './shared/cache/cache-aside.js';
import { createLogger } from './shared/logger/logger.js';
import { loadEnv } from './config/env.js';
import { createApp } from './app.js';
import { EventPublisher } from './shared/events/event-publisher.js';
import { EventSubscriber } from './shared/events/event-subscriber.js';
import { InboxRepository } from './shared/events/inbox-repository.js';
import { OutboxRepository } from './shared/events/outbox-repository.js';
import { EventRelay } from './workers/event-relay.js';
import { CircuitBreaker } from './shared/resilience/circuit-breaker.js';
import { AgendamentoRepository } from './modules/agendamento/infrastructure/agendamento-repository.js';
import { AgendamentoService } from './modules/agendamento/application/agendamento.service.js';
import { registrarConsumidorAgendamento } from './modules/agendamento/application/consumidores-agendamento.js';
import { PagamentoRepository } from './modules/pagamentos/infrastructure/pagamento-repository.js';
import { PagamentoService } from './modules/pagamentos/application/pagamento.service.js';
import { registrarConsumidorPagamentos } from './modules/pagamentos/application/consumidor-pagamentos.js';
import { GatewaySimulado } from './modules/pagamentos/infrastructure/gateway/pagamento-gateway.js';
import { GatewayResiliente } from './modules/pagamentos/infrastructure/gateway/gateway-resiliente.js';
import { UsuarioRepository } from './modules/usuarios/infrastructure/usuario-repository.js';
import { AuthService } from './modules/usuarios/application/auth.service.js';
import { UsuarioService } from './modules/usuarios/application/usuario.service.js';
import { ServicoRepository } from './modules/catalogo/infrastructure/servico-repository.js';
import { ServicoService } from './modules/catalogo/application/servico.service.js';
import { NotificacaoRepository } from './modules/notificacoes/infrastructure/notificacao-repository.js';
import { NotificacaoService } from './modules/notificacoes/application/notificacao.service.js';
import { registrarConsumidorNotificacoes } from './modules/notificacoes/application/consumidor-notificacoes.js';

const env = loadEnv();
const logger = createLogger(env);

const pool = createPool(env.DATABASE_URL, env.DATABASE_POOL_MAX);
const { cliente: redis, publisher: redisPublisher, subscriber: redisSubscriber } =
  createRedisClients(env.REDIS_URL, logger);

const cache = new CacheAside(
  redis,
  logger,
  env.CACHE_TTL_SECONDS,
  env.CACHE_ENABLED
);
const outbox = new OutboxRepository(pool);
const inbox = new InboxRepository();

const tokenConfig = {
  accessSecret: env.JWT_ACCESS_SECRET,
  accessTtlSeconds: env.JWT_ACCESS_TTL_SECONDS,
  refreshSecret: env.JWT_REFRESH_SECRET,
  refreshTtlSeconds: env.JWT_REFRESH_TTL_SECONDS
};

const usuarioRepository = new UsuarioRepository(pool);
const authService = new AuthService({
  repository: usuarioRepository,
  hasher: usuarioRepository,
  tokenConfig
});
const usuarioService = new UsuarioService({ repository: usuarioRepository });

const servicoRepository = new ServicoRepository(pool);
const servicoService = new ServicoService({
  repository: servicoRepository,
  cache,
  ttlCatalogoSegundos: env.CACHE_TTL_CATALOGO_SECONDS
});

const agendamentoRepository = new AgendamentoRepository(pool);
const agendamentoService = new AgendamentoService({
  pool,
  repositorio: agendamentoRepository,
  outbox,
  cache,
  logger,
  ttlAgendaSegundos: env.CACHE_TTL_AGENDA_SECONDS
});

const pagamentoRepository = new PagamentoRepository(pool);
const circuitBreaker = new CircuitBreaker({
  failureThresholdPercent: env.CIRCUIT_BREAKER_FAILURE_THRESHOLD,
  windowMs: env.CIRCUIT_BREAKER_WINDOW_MS,
  openMs: env.CIRCUIT_BREAKER_OPEN_MS,
  halfOpenCalls: env.CIRCUIT_BREAKER_HALF_OPEN_CALLS,
  minimumCalls: 20
});
const gateway = new GatewayResiliente(
  new GatewaySimulado(),
  {
    timeoutMs: env.GATEWAY_TIMEOUT_MS,
    maxAttempts: env.GATEWAY_MAX_ATTEMPTS,
    baseDelayMs: env.GATEWAY_RETRY_BASE_DELAY_MS,
    circuitBreaker
  },
  logger
);
const pagamentoService = new PagamentoService({
  pool,
  repositorio: pagamentoRepository,
  outbox,
  gateway,
  logger
});

const notificacaoRepository = new NotificacaoRepository(pool);
const notificacaoService = new NotificacaoService({
  repository: notificacaoRepository
});

const publisher = new EventPublisher(redisPublisher, logger, env.EVENTS_CHANNEL);
const subscriber = new EventSubscriber(redisSubscriber, logger, env.EVENTS_CHANNEL);

registrarConsumidorAgendamento(subscriber, pool, cache, logger);
registrarConsumidorPagamentos(subscriber, pagamentoService, logger);
registrarConsumidorNotificacoes(subscriber, notificacaoService, inbox, logger);

const relay = new EventRelay(
  { pool, outbox, publisher, logger },
  {
    pollIntervalMs: env.OUTBOX_POLL_INTERVAL_MS,
    batchSize: env.OUTBOX_BATCH_SIZE,
    reconciliationIntervalMs: env.RECONCILIATION_INTERVAL_MS,
    reconciliationMaxRepublishes: env.RECONCILIATION_MAX_REPUBLISHES,
    janelaConfirmacaoMinutos: 15
  }
);

const app = createApp({
  env,
  logger,
  pool,
  redis,
  tokenConfig,
  authService,
  servicoService,
  agendamentoService,
  pagamentoService,
  notificacaoService
});

const servidor = app.listen(env.PORT, () => {
  logger.info(
    { message: 'server.started', port: env.PORT, basePath: env.API_BASE_PATH },
    'API iniciada'
  );
  relay.start();
  void subscriber.start({
    consumidor: 'agendapay',
    aoConfirmar: async (envelope) => {
      await outbox.marcarConfirmado(envelope.eventId);
    }
  });
});

async function encerrar(sinal: string): Promise<void> {
  logger.info({ message: 'server.stopping', sinal }, 'encerrando a aplicação');
  relay.stop();
  servidor.close();
  await subscriber.stop().catch(() => undefined);
  await redis.quit().catch(() => undefined);
  await redisPublisher.quit().catch(() => undefined);
  await redisSubscriber.quit().catch(() => undefined);
  await pool.end().catch(() => undefined);
  process.exit(0);
}

process.on('SIGTERM', () => void encerrar('SIGTERM'));
process.on('SIGINT', () => void encerrar('SIGINT'));
~~~


## src > shared > cache > cache-aside.ts

~~~typescript
import type { Redis } from 'ioredis';
import type { AppLogger } from '../logger/logger.js';

export type CacheOutcome = 'hit' | 'miss' | 'invalidation' | 'bypass' | 'error';

export interface CacheResult<T> {
  valor: T;
  outcome: CacheOutcome;
  cacheKey: string;
  durationMs: number;
}

export interface CacheAsideOptions {
  ttlSeconds?: number;
  bypass?: boolean;
}

export interface CacheAsideLogger {
  info: AppLogger['info'];
  warn: AppLogger['warn'];
  error: AppLogger['error'];
}

/**
 * Cache-aside: a aplicacao le do cache e, em caso de ausencia, carrega da
 * fonte de verdade e grava o resultado. Falhas de cache nao derrubam a
 * requisicao; o acesso direto a fonte de verdade e registrado como bypass.
 */
export class CacheAside {
  constructor(
    private readonly redis: Redis,
    private readonly logger: CacheAsideLogger,
    private readonly ttlPadraoSegundos: number,
    private readonly habilitado: boolean
  ) {}

  async getOrSet<T>(
    cacheKey: string,
    loader: () => Promise<T>,
    options: CacheAsideOptions = {}
  ): Promise<CacheResult<T>> {
    const startedAt = process.hrtime.bigint();
    const ttl = options.ttlSeconds ?? this.ttlPadraoSegundos;

    if (!this.habilitado || options.bypass) {
      const valor = await loader();
      this.registrar('bypass', cacheKey, startedAt);
      return { valor, outcome: 'bypass', cacheKey, durationMs: this.elapsed(startedAt) };
    }

    try {
      const bruto = await this.redis.get(cacheKey);
      if (bruto !== null) {
        this.registrar('hit', cacheKey, startedAt);
        return {
          valor: JSON.parse(bruto) as T,
          outcome: 'hit',
          cacheKey,
          durationMs: this.elapsed(startedAt)
        };
      }
    } catch (erro) {
      this.logger.warn(
        {
          message: 'cache.operation',
          outcome: 'error',
          cacheKey,
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'falha ao ler o cache; seguindo para a fonte de verdade'
      );
      const valor = await loader();
      return { valor, outcome: 'error', cacheKey, durationMs: this.elapsed(startedAt) };
    }

    const valor = await loader();

    try {
      await this.redis.set(cacheKey, JSON.stringify(valor), 'EX', ttl);
      this.registrar('miss', cacheKey, startedAt, { ttlSeconds: ttl });
    } catch (erro) {
      this.logger.warn(
        {
          message: 'cache.operation',
          outcome: 'error',
          cacheKey,
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'falha ao gravar no cache'
      );
      return { valor, outcome: 'error', cacheKey, durationMs: this.elapsed(startedAt) };
    }

    return { valor, outcome: 'miss', cacheKey, durationMs: this.elapsed(startedAt) };
  }

  async invalidate(cacheKey: string): Promise<void> {
    try {
      await this.redis.del(cacheKey);
      this.logger.info(
        { message: 'cache.operation', outcome: 'invalidation', cacheKey },
        'chave de cache invalidada'
      );
    } catch (erro) {
      this.logger.warn(
        {
          message: 'cache.operation',
          outcome: 'error',
          cacheKey,
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'falha ao invalidar a chave de cache'
      );
    }
  }

  async invalidateByPrefix(prefixo: string): Promise<number> {
    let removidas = 0;
    try {
      let cursor = '0';
      do {
        const [proximo, chaves] = await this.redis.scan(
          cursor,
          'MATCH',
          prefixo + '*',
          'COUNT',
          100
        );
        cursor = proximo;
        if (chaves.length > 0) {
          removidas += await this.redis.del(...chaves);
        }
      } while (cursor !== '0');
      this.logger.info(
        { message: 'cache.operation', outcome: 'invalidation', prefixo, removidas },
        'chaves de cache invalidadas por prefixo'
      );
    } catch (erro) {
      this.logger.warn(
        {
          message: 'cache.operation',
          outcome: 'error',
          prefixo,
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'falha ao invalidar chaves por prefixo'
      );
    }
    return removidas;
  }

  private registrar(
    outcome: CacheOutcome,
    cacheKey: string,
    startedAt: bigint,
    extra: Record<string, unknown> = {}
  ): void {
    this.logger.info(
      {
        message: 'cache.operation',
        outcome,
        cacheKey,
        durationMs: this.elapsed(startedAt),
        ...extra
      },
      'operação de cache'
    );
  }

  private elapsed(startedAt: bigint): number {
    return Math.round((Number(process.hrtime.bigint() - startedAt) / 1_000_000) * 100) / 100;
  }
}
~~~


## src > shared > cache > cache-keys.ts

~~~typescript
export const CACHE_PREFIX = 'agendapay';

export const cacheKeys = {
  catalogoServicos: (pagina: number, tamanho: number): string =>
    'catalogo:services:v1:list:' + pagina + ':' + tamanho,
  catalogoServico: (id: string): string => 'catalogo:services:v1:item:' + id,
  catalogoPrefixo: (): string => 'catalogo:services:v1:',
  profissionaisLista: (pagina: number, tamanho: number): string =>
    'profissionais:v1:list:' + pagina + ':' + tamanho,
  profissionalItem: (id: string): string => 'profissionais:v1:item:' + id,
  profissionaisPrefixo: (): string => 'profissionais:v1:',
  disponibilidade: (profissionalId: string, dia: string): string =>
    'agenda:v1:disponibilidade:' + profissionalId + ':' + dia,
  disponibilidadePrefixo: (profissionalId: string): string =>
    'agenda:v1:disponibilidade:' + profissionalId + ':'
};
~~~


## src > shared > cache > redis-client.ts

~~~typescript
import { Redis, type RedisOptions } from 'ioredis';
import type { AppLogger } from '../logger/logger.js';

export interface RedisConectado {
  cliente: Redis;
  publisher: Redis;
  subscriber: Redis;
}

export function createRedisClients(
  url: string,
  logger: AppLogger
): RedisConectado {
  const base: RedisOptions = {
    lazyConnect: true,
    maxRetriesPerRequest: 2,
    enableOfflineQueue: false,
    retryStrategy: (tentativa) => Math.min(tentativa * 200, 2_000)
  };

  const cliente = new Redis(url, base);
  const publisher = new Redis(url, base);
  const subscriber = new Redis(url, base);

  for (const [nome, conexao] of [
    ['cache', cliente],
    ['publisher', publisher],
    ['subscriber', subscriber]
  ] as const) {
    conexao.on('error', (erro: Error) => {
      logger.warn(
        { message: 'redis.error', origem: nome, erro: erro.message },
        'erro de conexão com o Redis'
      );
    });
    conexao.on('ready', () => {
      logger.info({ message: 'redis.ready', origem: nome }, 'Redis pronto');
    });
  }

  return { cliente, publisher, subscriber };
}
~~~


## src > shared > database > pool.ts

~~~typescript
import { Pool, type PoolClient, type QueryResultRow } from 'pg';
import { BancoIndisponivelError } from '../errors/concrete-errors.js';

export function createPool(connectionString: string, max: number): Pool {
  const pool = new Pool({
    connectionString,
    max,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000
  });
  pool.on('error', (erro) => {
    // eslint-disable-next-line no-console
    console.error('pool.postgresql.error', { mensagem: erro.message });
  });
  return pool;
}

export async function query<T extends QueryResultRow>(
  pool: Pool,
  text: string,
  values: readonly unknown[] = []
): Promise<T[]> {
  try {
    const result = await pool.query<T>(text, values as unknown[]);
    return result.rows;
  } catch (erro) {
    throw new BancoIndisponivelError('query', erro);
  }
}

export async function withTransaction<T>(
  pool: Pool,
  operacao: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const resultado = await operacao(client);
    await client.query('COMMIT');
    return resultado;
  } catch (erro) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw erro;
  } finally {
    client.release();
  }
}
~~~


## src > shared > errors > base-error.ts

~~~typescript
export type ErrorCategory = 'dominio' | 'aplicacao' | 'infraestrutura';

export interface ErrorDetails {
  [chave: string]: unknown;
}

export abstract class BaseError extends Error {
  abstract readonly category: ErrorCategory;
  abstract readonly code: string;
  abstract readonly statusCode: number;
  readonly details: ErrorDetails;
  readonly expose: boolean;

  constructor(
    message: string,
    details: ErrorDetails = {},
    expose = true,
    options?: { cause?: unknown }
  ) {
    super(message, options);
    this.name = new.target.name;
    this.details = details;
    this.expose = expose;
  }
}

/**
 * Erro de regra de negocio do dominio. Nao depende de tecnologia e pode ser
 * traduzido diretamente para o cliente sem vazar detalhe interno.
 */
export abstract class DomainError extends BaseError {
  override readonly category = 'dominio' as const;
  override readonly expose = true;
}

/**
 * Erro de regra da camada de aplicacao, como operacao nao permitida ou
 * conflito de idempotencia. Ainda e seguro expor ao cliente.
 */
export abstract class ApplicationError extends BaseError {
  override readonly category = 'aplicacao' as const;
  override readonly expose = true;
}

/**
 * Erro de infraestrutura (banco, cache, fila, gateway). A mensagem interna nao
 * e exposta ao cliente; o log interno preserva causa e pilha.
 */
export abstract class InfrastructureError extends BaseError {
  override readonly category = 'infraestrutura' as const;
  override readonly expose = false;

  constructor(
    message: string,
    details: ErrorDetails = {},
    options?: { cause?: unknown }
  ) {
    super(message, details, false, options);
  }
}
~~~


## src > shared > errors > concrete-errors.ts

~~~typescript
import {
  ApplicationError,
  DomainError,
  InfrastructureError
} from './base-error.js';

export class RecursoNaoEncontradoError extends DomainError {
  readonly code = 'RESOURCE_NOT_FOUND';
  readonly statusCode = 404;
  constructor(recurso: string, id: string) {
    super(recurso + ' não encontrado', { recurso, id });
  }
}

export class ConflitoDeRegraError extends DomainError {
  readonly code = 'DOMAIN_RULE_VIOLATION';
  readonly statusCode = 422;
  constructor(regra: string, details: Record<string, unknown> = {}) {
    super('Regra de domínio violada: ' + regra, { regra, ...details });
  }
}

export class TransicaoDeEstadoInvalidaError extends DomainError {
  readonly code = 'INVALID_STATE_TRANSITION';
  readonly statusCode = 409;
  constructor(de: string, para: string) {
    super('Transição de estado inválida', { de, para });
  }
}

export class OperacaoNaoPermitidaError extends ApplicationError {
  readonly code = 'OPERATION_NOT_ALLOWED';
  readonly statusCode = 403;
  constructor(motivo: string, details: Record<string, unknown> = {}) {
    super('Operação não permitida: ' + motivo, { motivo, ...details });
  }
}

export class IdempotenciaConflitanteError extends ApplicationError {
  readonly code = 'IDEMPOTENCY_CONFLICT';
  readonly statusCode = 409;
  constructor(chave: string) {
    super('A chave de idempotência já foi usada com outro conteúdo', { chave });
  }
}

export class EntradaInvalidaError extends ApplicationError {
  readonly code = 'VALIDATION_ERROR';
  readonly statusCode = 400;
  constructor(detalhes: Record<string, unknown>) {
    super('Requisição inválida', detalhes);
  }
}

export class BancoIndisponivelError extends InfrastructureError {
  readonly code = 'DATABASE_UNAVAILABLE';
  readonly statusCode = 503;
  constructor(operacao: string, cause?: unknown) {
    super('Banco de dados indisponível', { operacao }, { cause });
  }
}

export class CacheIndisponivelError extends InfrastructureError {
  readonly code = 'CACHE_UNAVAILABLE';
  readonly statusCode = 503;
  constructor(operacao: string, cause?: unknown) {
    super('Cache indisponível', { operacao }, { cause });
  }
}

export class GatewayIndisponivelError extends InfrastructureError {
  readonly code = 'PAYMENT_PROVIDER_UNAVAILABLE';
  readonly statusCode = 503;
  constructor(detalhes: Record<string, unknown> = {}, cause?: unknown) {
    super('Provedor de pagamento indisponível', { retryable: true, ...detalhes }, { cause });
  }
}

export class PublicadorDeEventosIndisponivelError extends InfrastructureError {
  readonly code = 'EVENT_BROKER_UNAVAILABLE';
  readonly statusCode = 503;
  constructor(operacao: string, cause?: unknown) {
    super('Broker de eventos indisponível', { operacao }, { cause });
  }
}
~~~


## src > shared > events > event-envelope.ts

~~~typescript
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { isCanonicalEventName, type EventName } from './event-names.js';

export interface EventEnvelope<TPayload = Record<string, unknown>> {
  eventId: string;
  occurredAt: string;
  schemaVersion: 1;
  correlationId: string;
  type: EventName;
  aggregate: {
    id: string;
    type: string;
  };
  payload: TPayload;
}

export interface BuildEnvelopeInput<TPayload> {
  type: EventName;
  aggregateId: string;
  aggregateType: string;
  correlationId: string;
  payload: TPayload;
  eventId?: string;
  occurredAt?: string;
}

export function buildEnvelope<TPayload>(
  input: BuildEnvelopeInput<TPayload>
): EventEnvelope<TPayload> {
  return {
    eventId: input.eventId ?? randomUUID(),
    occurredAt: input.occurredAt ?? new Date().toISOString(),
    schemaVersion: 1,
    correlationId: input.correlationId,
    type: input.type,
    aggregate: {
      id: input.aggregateId,
      type: input.aggregateType
    },
    payload: input.payload
  };
}

const envelopeSchema = z.object({
  eventId: z.string().min(1),
  occurredAt: z.string().min(1),
  schemaVersion: z.literal(1),
  correlationId: z.string().min(1),
  type: z.string().refine(isCanonicalEventName, {
    message: 'tipo de evento fora do catálogo canônico'
  }),
  aggregate: z.object({
    id: z.string().min(1),
    type: z.string().min(1)
  }),
  payload: z.record(z.unknown())
});

export function parseEnvelope(bruto: string): EventEnvelope | null {
  let convertido: unknown;
  try {
    convertido = JSON.parse(bruto);
  } catch {
    return null;
  }
  const resultado = envelopeSchema.safeParse(convertido);
  if (!resultado.success) {
    return null;
  }
  return resultado.data as EventEnvelope;
}
~~~


## src > shared > events > event-names.ts

~~~typescript
export const EVENT_NAMES = {
  AGENDAMENTO_CRIADO: 'agendamento.criado',
  AGENDAMENTO_CANCELADO: 'agendamento.cancelado',
  PAGAMENTO_CONFIRMADO: 'pagamento.confirmado',
  PAGAMENTO_FALHOU: 'pagamento.falhou',
  PAGAMENTO_REEMBOLSADO: 'pagamento.reembolsado'
} as const;

export type EventName = (typeof EVENT_NAMES)[keyof typeof EVENT_NAMES];

export const CANONICAL_EVENT_NAMES: readonly EventName[] =
  Object.values(EVENT_NAMES);

export function isCanonicalEventName(value: string): value is EventName {
  return (CANONICAL_EVENT_NAMES as readonly string[]).includes(value);
}
~~~


## src > shared > events > event-publisher.ts

~~~typescript
import type { Redis } from 'ioredis';
import type { AppLogger } from '../logger/logger.js';
import type { EventEnvelope } from './event-envelope.js';

export class EventPublisher {
  constructor(
    private readonly redis: Redis,
    private readonly logger: AppLogger,
    private readonly canal: string
  ) {}

  async publish(envelope: EventEnvelope): Promise<void> {
    const startedAt = process.hrtime.bigint();
    try {
      await this.redis.publish(this.canal, JSON.stringify(envelope));
      this.logger.info(
        {
          message: 'event.published',
          eventType: envelope.type,
          eventId: envelope.eventId,
          correlationId: envelope.correlationId,
          aggregateId: envelope.aggregate.id,
          canal: this.canal,
          durationMs: Math.round(
            (Number(process.hrtime.bigint() - startedAt) / 1_000_000) * 100
          ) / 100
        },
        'evento publicado'
      );
    } catch (erro) {
      this.logger.error(
        {
          message: 'event.publish_failed',
          eventType: envelope.type,
          eventId: envelope.eventId,
          correlationId: envelope.correlationId,
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'falha ao publicar evento'
      );
      throw erro;
    }
  }
}
~~~


## src > shared > events > event-subscriber.ts

~~~typescript
import type { Redis } from 'ioredis';
import type { AppLogger } from '../logger/logger.js';
import { parseEnvelope, type EventEnvelope } from './event-envelope.js';

export type EventHandler = (
  envelope: EventEnvelope
) => Promise<void>;

export interface SubscriberOptions {
  consumidor: string;
  aoConfirmar?: (envelope: EventEnvelope) => Promise<void>;
}

interface RegistroHandler {
  handler: EventHandler;
  consumidor: string;
}

/**
 * Consumidor de eventos do Pub/Sub. Cada consumo gera um log estruturado com
 * o resultado e o indicador de duplicidade, permitindo medir o atraso e a
 * taxa de erro por consumidor. O mesmo evento pode ter varios handlers
 * registrados, um por contexto interessado, e todos sao executados.
 */
export class EventSubscriber {
  private readonly handlers = new Map<string, RegistroHandler[]>();

  constructor(
    private readonly redis: Redis,
    private readonly logger: AppLogger,
    private readonly canal: string
  ) {}

  on(tipo: string, handler: EventHandler, consumidor = 'agendapay'): void {
    const registros = this.handlers.get(tipo) ?? [];
    registros.push({ handler, consumidor });
    this.handlers.set(tipo, registros);
  }

  async start(opcoes: SubscriberOptions): Promise<void> {
    await this.redis.subscribe(this.canal);
    this.redis.on('message', (canal: string, mensagem: string) => {
      if (canal !== this.canal) {
        return;
      }
      void this.processar(mensagem, opcoes);
    });
    this.logger.info(
      { message: 'event.subscriber_started', canal: this.canal, consumidor: opcoes.consumidor },
      'consumidor de eventos iniciado'
    );
  }

  async stop(): Promise<void> {
    await this.redis.unsubscribe(this.canal);
  }

  private async processar(
    mensagem: string,
    opcoes: SubscriberOptions
  ): Promise<void> {
    const envelope = parseEnvelope(mensagem);
    if (!envelope) {
      this.logger.warn(
        { message: 'event.consume_rejected', consumidor: opcoes.consumidor },
        'mensagem de evento inválida descartada'
      );
      return;
    }

    const registros = this.handlers.get(envelope.type);
    if (!registros || registros.length === 0) {
      this.logger.debug(
        {
          message: 'event.consume_ignored',
          eventType: envelope.type,
          eventId: envelope.eventId,
          consumidor: opcoes.consumidor
        },
        'evento sem handler registrado neste consumidor'
      );
      return;
    }

    let todosProcessados = true;
    for (const registro of registros) {
      const startedAt = process.hrtime.bigint();
      try {
        await registro.handler(envelope);
        this.logger.info(
          {
            message: 'event.consumed',
            eventType: envelope.type,
            eventId: envelope.eventId,
            correlationId: envelope.correlationId,
            consumidor: registro.consumidor,
            outcome: 'success',
            duplicate: false,
            durationMs: Math.round(
              (Number(process.hrtime.bigint() - startedAt) / 1_000_000) * 100
            ) / 100
          },
          'evento consumido'
        );
      } catch (erro) {
        todosProcessados = false;
        this.logger.error(
          {
            message: 'event.consume_failed',
            eventType: envelope.type,
            eventId: envelope.eventId,
            correlationId: envelope.correlationId,
            consumidor: registro.consumidor,
            outcome: 'error',
            erro: erro instanceof Error ? erro.message : String(erro)
          },
          'falha no consumo do evento'
        );
      }
    }

    if (todosProcessados) {
      await opcoes.aoConfirmar?.(envelope);
    }
  }
}
~~~


## src > shared > events > inbox-repository.ts

~~~typescript
import type { PoolClient } from 'pg';

export type InboxOutcome = 'processado' | 'duplicado' | 'erro';

export class InboxRepository {
  async jaProcessado(
    client: PoolClient,
    consumidor: string,
    eventId: string
  ): Promise<boolean> {
    const resultado = await client.query<{ processado: boolean }>(
      'SELECT EXISTS (SELECT 1 FROM inbox.consumidores WHERE consumidor = $1 AND event_id = $2) AS processado',
      [consumidor, eventId]
    );
    return resultado.rows[0]?.processado === true;
  }

  async registrar(
    client: PoolClient,
    consumidor: string,
    eventId: string,
    eventType: string,
    outcome: InboxOutcome,
    detalhe?: string
  ): Promise<void> {
    await client.query(
      'INSERT INTO inbox.consumidores (consumidor, event_id, event_type, outcome, detalhe, processed_at) ' +
        'VALUES ($1, $2, $3, $4, $5, now()) ' +
        'ON CONFLICT (consumidor, event_id) DO UPDATE SET outcome = EXCLUDED.outcome, detalhe = EXCLUDED.detalhe, processed_at = now()',
      [consumidor, eventId, eventType, outcome, detalhe ?? null]
    );
  }
}
~~~


## src > shared > events > outbox-repository.ts

~~~typescript
import type { Pool, PoolClient } from 'pg';
import type { EventEnvelope } from './event-envelope.js';

export interface OutboxRow {
  id: string;
  event_id: string;
  event_type: string;
  aggregate_id: string;
  payload: EventEnvelope;
  publish_attempts: number;
  published_at: Date | null;
  confirmed_at: Date | null;
}

export class OutboxRepository {
  constructor(private readonly pool: Pool) {}

  async enqueue(client: PoolClient, envelope: EventEnvelope): Promise<void> {
    await client.query(
      'INSERT INTO outbox.events (event_id, event_type, aggregate_type, aggregate_id, payload, correlation_id, occurred_at) ' +
        'VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (event_id) DO NOTHING',
      [
        envelope.eventId,
        envelope.type,
        envelope.aggregate.type,
        envelope.aggregate.id,
        JSON.stringify(envelope),
        envelope.correlationId,
        envelope.occurredAt
      ]
    );
  }

  async listarPendentes(limite: number): Promise<OutboxRow[]> {
    const resultado = await this.pool.query<OutboxRow>(
      'SELECT id, event_id, event_type, aggregate_id, payload, publish_attempts, published_at, confirmed_at ' +
        'FROM outbox.events WHERE published_at IS NULL ORDER BY occurred_at ASC LIMIT $1',
      [limite]
    );
    return resultado.rows;
  }

  async marcarPublicado(id: string): Promise<void> {
    await this.pool.query(
      'UPDATE outbox.events SET published_at = now(), publish_attempts = publish_attempts + 1, last_error = NULL WHERE id = $1',
      [id]
    );
  }

  async registrarFalhaPublicacao(id: string, erro: string): Promise<void> {
    await this.pool.query(
      'UPDATE outbox.events SET publish_attempts = publish_attempts + 1, last_error = $2 WHERE id = $1',
      [id, erro.slice(0, 500)]
    );
  }

  async marcarConfirmado(eventId: string): Promise<void> {
    await this.pool.query(
      'UPDATE outbox.events SET confirmed_at = now() WHERE event_id = $1 AND confirmed_at IS NULL',
      [eventId]
    );
  }

  async listarSemConfirmacao(janelaMinutos: number, maxRepublicacoes: number): Promise<OutboxRow[]> {
    const resultado = await this.pool.query<OutboxRow>(
      'SELECT id, event_id, event_type, aggregate_id, payload, publish_attempts, published_at, confirmed_at ' +
        'FROM outbox.events ' +
        'WHERE published_at IS NOT NULL AND confirmed_at IS NULL ' +
        'AND published_at < now() - make_interval(mins => $1) ' +
        'AND publish_attempts < $2 ORDER BY published_at ASC LIMIT 100',
      [janelaMinutos, maxRepublicacoes]
    );
    return resultado.rows;
  }
}
~~~


## src > shared > http > async-handler.ts

~~~typescript
import type { NextFunction, Request, RequestHandler, Response } from 'express';

export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    void Promise.resolve(handler(req, res, next)).catch(next);
  };
}
~~~


## src > shared > http > auth.middleware.ts

~~~typescript
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { OperacaoNaoPermitidaError } from '../errors/concrete-errors.js';

export type Papel = 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';

interface TokenPayload {
  sub: string;
  role: Papel;
  professionalId?: string;
  type: 'access' | 'refresh';
}

export interface TokenConfig {
  accessSecret: string;
  accessTtlSeconds: number;
  refreshSecret: string;
  refreshTtlSeconds: number;
}

export function signAccessToken(
  payload: Omit<TokenPayload, 'type'>,
  config: TokenConfig
): string {
  return jwt.sign({ ...payload, type: 'access' }, config.accessSecret, {
    expiresIn: config.accessTtlSeconds
  });
}

export function signRefreshToken(
  payload: Omit<TokenPayload, 'type' | 'professionalId'>,
  config: TokenConfig
): string {
  return jwt.sign({ ...payload, type: 'refresh' }, config.refreshSecret, {
    expiresIn: config.refreshTtlSeconds
  });
}

export function verifyAccessToken(token: string, config: TokenConfig): TokenPayload {
  const decoded = jwt.verify(token, config.accessSecret);
  if (typeof decoded === 'string') {
    throw new OperacaoNaoPermitidaError('token inválido');
  }
  const payload = decoded as TokenPayload;
  if (payload.type !== 'access') {
    throw new OperacaoNaoPermitidaError('tipo de token inválido');
  }
  return payload;
}

export function authenticate(config: TokenConfig) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const header = req.header('authorization');
    if (!header || !header.toLowerCase().startsWith('bearer ')) {
      next(new OperacaoNaoPermitidaError('token de acesso ausente'));
      return;
    }
    try {
      const payload = verifyAccessToken(header.slice(7).trim(), config);
      req.auth = {
        userId: payload.sub,
        role: payload.role,
        ...(payload.professionalId ? { professionalId: payload.professionalId } : {})
      };
      next();
    } catch (error) {
      next(new OperacaoNaoPermitidaError('token de acesso inválido ou expirado'));
    }
  };
}

export function authorize(...papeis: Papel[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new OperacaoNaoPermitidaError('usuário não autenticado'));
      return;
    }
    if (!papeis.includes(req.auth.role)) {
      next(
        new OperacaoNaoPermitidaError('perfil sem permissão para a operação', {
          perfisPermitidos: papeis
        })
      );
      return;
    }
    next();
  };
}
~~~


## src > shared > http > error-handler.middleware.ts

~~~typescript
import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { BaseError } from '../errors/base-error.js';
import { EntradaInvalidaError } from '../errors/concrete-errors.js';

interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details: Record<string, unknown>;
    correlationId: string;
  };
}

const MENSAGEM_PADRAO_INFRA = 'Indisponibilidade temporária do serviço';
const MENSAGEM_PADRAO = 'Não foi possível processar a requisição';

export function notFoundHandler(req: Request, res: Response): void {
  const envelope: ErrorEnvelope = {
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: 'Rota não encontrada',
      details: { method: req.method, path: req.path },
      correlationId: req.correlationId
    }
  };
  res.status(404).json(envelope);
}

/**
 * Tratamento centralizado de erros. A distincao entre dominio, aplicacao e
 * infraestrutura define a mensagem devolvida e o nivel do log; detalhes de
 * infraestrutura nunca vazam para o cliente.
 */
export function errorHandlerMiddleware(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (res.headersSent) {
    return;
  }

  const log = req.log ?? req.app?.get('logger');

  if (error instanceof ZodError) {
    const detalhes = error.issues.map((issue) => ({
      campo: issue.path.join('.') || '(raiz)',
      mensagem: issue.message
    }));
    const erro = new EntradaInvalidaError({ campos: detalhes });
    log?.warn({ message: 'request.rejected', code: erro.code }, erro.message);
    res.status(erro.statusCode).json({
      error: {
        code: erro.code,
        message: erro.message,
        details: erro.details,
        correlationId: req.correlationId
      }
    });
    return;
  }

  if (error instanceof BaseError) {
    const payload: ErrorEnvelope = {
      error: {
        code: error.code,
        message: error.expose ? error.message : MENSAGEM_PADRAO_INFRA,
        details: error.expose ? error.details : {},
        correlationId: req.correlationId
      }
    };

    if (error.category === 'infraestrutura') {
      log?.error(
        {
          message: 'request.failed',
          category: error.category,
          code: error.code,
          cause: error.cause instanceof Error ? error.cause.message : undefined,
          stack: error.stack
        },
        error.message
      );
    } else {
      log?.warn(
        { message: 'request.rejected', category: error.category, code: error.code },
        error.message
      );
    }

    res.status(error.statusCode).json(payload);
    return;
  }

  log?.error(
    {
      message: 'request.unhandled_error',
      stack: error instanceof Error ? error.stack : undefined
    },
    MENSAGEM_PADRAO
  );

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: MENSAGEM_PADRAO,
      details: {},
      correlationId: req.correlationId
    }
  });
}
~~~


## src > shared > http > request-context.middleware.ts

~~~typescript
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { withContext, type AppLogger } from '../logger/logger.js';

const REQUEST_ID_HEADER = 'x-request-id';
const CORRELATION_ID_HEADER = 'x-correlation-id';
const IDENTIFIER_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;

function resolveIdentifier(header: string | undefined, fallback: () => string): string {
  if (header && IDENTIFIER_PATTERN.test(header)) {
    return header;
  }
  return fallback();
}

/**
 * Garante um identificador de correlacao por requisicao. O requestId volta na
 * resposta e alimenta todos os logs do ciclo da requisicao.
 */
export function requestContextMiddleware(rootLogger: AppLogger) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const requestId = resolveIdentifier(
      req.header(REQUEST_ID_HEADER),
      () => randomUUID()
    );
    const correlationId = resolveIdentifier(
      req.header(CORRELATION_ID_HEADER),
      () => requestId
    );

    req.requestId = requestId;
    req.correlationId = correlationId;
    req.log = withContext(rootLogger, { requestId, correlationId });
    res.setHeader('X-Request-Id', requestId);

    const startedAt = process.hrtime.bigint();
    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      req.log.info(
        {
          message: 'http.request.completed',
          method: req.method,
          route: req.route?.path ?? req.path,
          statusCode: res.statusCode,
          durationMs: Math.round(durationMs * 100) / 100
        },
        'requisição concluída'
      );
    });

    next();
  };
}
~~~


## src > shared > logger > logger.ts

~~~typescript
import pino, { type Logger } from 'pino';
import type { AppEnv } from '../../config/env.js';

export type AppLogger = Logger;

export interface LogContext {
  requestId?: string;
  correlationId?: string;
  eventId?: string;
}

export function createLogger(env: AppEnv): AppLogger {
  return pino({
    level: env.LOG_LEVEL,
    base: {
      service: 'agendapay-api',
      environment: env.NODE_ENV,
      version: env.APP_VERSION
    },
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: {
      level: (label) => ({ level: label })
    }
  });
}

export function withContext(
  logger: AppLogger,
  context: LogContext
): AppLogger {
  const child: Record<string, string> = {};
  if (context.requestId) child.requestId = context.requestId;
  if (context.correlationId) child.correlationId = context.correlationId;
  if (context.eventId) child.eventId = context.eventId;
  return child.requestId || child.correlationId || child.eventId
    ? logger.child(child)
    : logger;
}
~~~


## src > shared > resilience > circuit-breaker.ts

~~~typescript
export type EstadoCircuito = 'FECHADO' | 'ABERTO' | 'SEMI_ABERTO';

export interface CircuitBreakerOptions {
  failureThresholdPercent: number;
  windowMs: number;
  openMs: number;
  halfOpenCalls: number;
  minimumCalls: number;
  now?: () => number;
}

export interface CircuitBreakerSnapshot {
  estado: EstadoCircuito;
  falhasNaJanela: number;
  totalNaJanela: number;
  chamadasEmSemiAberto: number;
}

export class CircuitOpenError extends Error {
  constructor(public readonly snapshot: CircuitBreakerSnapshot) {
    super('Circuito aberto: chamada bloqueada para proteger a dependência');
    this.name = 'CircuitOpenError';
  }
}

/**
 * Circuit breaker com janela deslizante simples. Fecha o circuito quando a
 * taxa de falhas na janela ultrapassa o limiar, abre pelo tempo definido e
 * permite chamadas de teste em estado semiaberto.
 */
export class CircuitBreaker {
  private readonly now: () => number;
  private estado: EstadoCircuito = 'FECHADO';
  private resultados: { timestamp: number; sucesso: boolean }[] = [];
  private abertoEm = 0;
  private chamadasEmSemiAberto = 0;
  private sucessosEmSemiAberto = 0;

  constructor(private readonly opcoes: CircuitBreakerOptions) {
    this.now = opcoes.now ?? Date.now;
  }

  get snapshot(): CircuitBreakerSnapshot {
    const janela = this.resultados.filter(
      (item) => this.now() - item.timestamp <= this.opcoes.windowMs
    );
    const falhas = janela.filter((item) => !item.sucesso).length;
    return {
      estado: this.estado,
      falhasNaJanela: falhas,
      totalNaJanela: janela.length,
      chamadasEmSemiAberto: this.chamadasEmSemiAberto
    };
  }

  async executar<T>(acao: () => Promise<T>): Promise<T> {
    this.verificarEstado();
    if (this.estado === 'ABERTO') {
      throw new CircuitOpenError(this.snapshot);
    }
    if (this.estado === 'SEMI_ABERTO') {
      this.chamadasEmSemiAberto += 1;
    }

    try {
      const resultado = await acao();
      this.registrar(true);
      return resultado;
    } catch (erro) {
      this.registrar(false);
      throw erro;
    }
  }

  private registrar(sucesso: boolean): void {
    const agora = this.now();
    this.resultados.push({ timestamp: agora, sucesso });
    this.resultados = this.resultados.filter(
      (item) => agora - item.timestamp <= this.opcoes.windowMs
    );

    if (this.estado === 'SEMI_ABERTO') {
      if (sucesso) {
        this.sucessosEmSemiAberto += 1;
        if (this.sucessosEmSemiAberto >= this.opcoes.halfOpenCalls) {
          this.fechar();
        }
      } else {
        this.abrir();
      }
      return;
    }

    const janela = this.resultados;
    if (janela.length < this.opcoes.minimumCalls) {
      return;
    }
    const falhas = janela.filter((item) => !item.sucesso).length;
    const percentual = (falhas / janela.length) * 100;
    if (percentual >= this.opcoes.failureThresholdPercent) {
      this.abrir();
    }
  }

  private verificarEstado(): void {
    if (this.estado === 'ABERTO' && this.now() - this.abertoEm >= this.opcoes.openMs) {
      this.estado = 'SEMI_ABERTO';
      this.chamadasEmSemiAberto = 0;
      this.sucessosEmSemiAberto = 0;
    }
  }

  private abrir(): void {
    this.estado = 'ABERTO';
    this.abertoEm = this.now();
    this.chamadasEmSemiAberto = 0;
    this.sucessosEmSemiAberto = 0;
  }

  private fechar(): void {
    this.estado = 'FECHADO';
    this.resultados = [];
    this.chamadasEmSemiAberto = 0;
    this.sucessosEmSemiAberto = 0;
  }
}
~~~


## src > types > express.d.ts

~~~typescript
import type { Request } from 'express';

declare module 'express-serve-static-core' {
  interface Request {
    requestId: string;
    correlationId: string;
    auth?: {
      userId: string;
      role: 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';
      professionalId?: string;
    };
    log: import('pino').Logger;
  }
}

export type RequestWithContext = Request;
~~~


## src > workers > event-relay.ts

~~~typescript
import type { Pool } from 'pg';
import type { EventPublisher } from '../shared/events/event-publisher.js';
import { OutboxRepository } from '../shared/events/outbox-repository.js';
import type { EventEnvelope } from '../shared/events/event-envelope.js';
import type { AppLogger } from '../shared/logger/logger.js';

export interface RelayOptions {
  pollIntervalMs: number;
  batchSize: number;
  reconciliationIntervalMs: number;
  reconciliationMaxRepublishes: number;
  janelaConfirmacaoMinutos: number;
}

/**
 * Relay da outbox: le os eventos gravados nas transacoes de dominio e publica
 * no Redis Pub/Sub. A reconciliacao republica eventos publicados que nao
 * receberam confirmacao do consumidor, com limite de tentativas.
 */
export class EventRelay {
  private timer: NodeJS.Timeout | null = null;
  private timerReconciliacao: NodeJS.Timeout | null = null;
  private executando = false;

  constructor(
    private readonly deps: {
      pool: Pool;
      outbox: OutboxRepository;
      publisher: EventPublisher;
      logger: AppLogger;
    },
    private readonly opcoes: RelayOptions
  ) {}

  start(): void {
    this.timer = setInterval(() => {
      void this.processar();
    }, this.opcoes.pollIntervalMs);
    this.timer.unref?.();

    this.timerReconciliacao = setInterval(() => {
      void this.reconciliar();
    }, this.opcoes.reconciliationIntervalMs);
    this.timerReconciliacao.unref?.();

    this.deps.logger.info(
      {
        message: 'event.relay_started',
        pollIntervalMs: this.opcoes.pollIntervalMs,
        reconciliationIntervalMs: this.opcoes.reconciliationIntervalMs
      },
      'relay de eventos iniciado'
    );
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    if (this.timerReconciliacao) clearInterval(this.timerReconciliacao);
    this.timer = null;
    this.timerReconciliacao = null;
  }

  async processar(): Promise<number> {
    if (this.executando) {
      return 0;
    }
    this.executando = true;
    let publicados = 0;
    try {
      const pendentes = await this.deps.outbox.listarPendentes(
        this.opcoes.batchSize
      );
      for (const linha of pendentes) {
        try {
          const envelope = linha.payload as unknown as EventEnvelope;
          await this.deps.publisher.publish(envelope);
          await this.deps.outbox.marcarPublicado(linha.id);
          publicados += 1;
        } catch (erro) {
          await this.deps.outbox.registrarFalhaPublicacao(
            linha.id,
            erro instanceof Error ? erro.message : String(erro)
          );
        }
      }
    } catch (erro) {
      this.deps.logger.error(
        {
          message: 'event.relay_failed',
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'falha ao processar a outbox'
      );
    } finally {
      this.executando = false;
    }
    return publicados;
  }

  async reconciliar(): Promise<number> {
    try {
      const semConfirmacao = await this.deps.outbox.listarSemConfirmacao(
        this.opcoes.janelaConfirmacaoMinutos,
        this.opcoes.reconciliationMaxRepublishes
      );
      let republicados = 0;
      for (const linha of semConfirmacao) {
        const envelope = linha.payload as unknown as EventEnvelope;
        await this.deps.publisher.publish(envelope);
        await this.deps.outbox.marcarPublicado(linha.id);
        this.deps.logger.warn(
          {
            message: 'event.reconciled',
            eventId: linha.event_id,
            eventType: linha.event_type,
            tentativas: linha.publish_attempts + 1
          },
          'evento republicado pela reconciliação'
        );
        republicados += 1;
      }
      return republicados;
    } catch (erro) {
      this.deps.logger.error(
        {
          message: 'event.reconciliation_failed',
          erro: erro instanceof Error ? erro.message : String(erro)
        },
        'falha na reconciliação da outbox'
      );
      return 0;
    }
  }
}
~~~


## tests > unit > agendamento.dominio.test.ts

~~~typescript
import { describe, expect, it } from 'vitest';
import { Agendamento } from '../../src/modules/agendamento/domain/agendamento.js';

function novoAgendamento() {
  return Agendamento.criar({
    id: 'agendamento-1',
    servicoId: 'servico-1',
    profissionalId: 'profissional-1',
    clienteId: 'cliente-1',
    inicio: new Date('2026-03-10T13:00:00.000Z'),
    fim: new Date('2026-03-10T14:00:00.000Z'),
    valorCentavos: 12000
  });
}

describe('Agendamento', () => {
  it('nace aguardando pagamento', () => {
    expect(novoAgendamento().status).toBe('AGUARDANDO_PAGAMENTO');
  });

  it('confirma o pagamento somente quando esta aguardando', () => {
    const agendamento = novoAgendamento();
    expect(agendamento.confirmarPagamento().alterado).toBe(true);
    expect(agendamento.status).toBe('CONFIRMADO');

    const segunda = agendamento.confirmarPagamento();
    expect(segunda.alterado).toBe(false);
    expect(agendamento.status).toBe('CONFIRMADO');
  });

  it('nao permite cancelar um agendamento ja cancelado', () => {
    const agendamento = novoAgendamento();
    expect(agendamento.cancelar('cliente desistiu').alterado).toBe(true);
    expect(agendamento.status).toBe('CANCELADO');

    const segunda = agendamento.cancelar('nova tentativa');
    expect(segunda.alterado).toBe(false);
  });

  it('recusa intervalo de tempo invalido', () => {
    expect(() =>
      Agendamento.criar({
        id: 'agendamento-2',
        servicoId: 'servico-1',
        profissionalId: 'profissional-1',
        clienteId: 'cliente-1',
        inicio: new Date('2026-03-10T14:00:00.000Z'),
        fim: new Date('2026-03-10T13:00:00.000Z'),
        valorCentavos: 100
      })
    ).toThrow();
  });
});
~~~


## tests > unit > auth.service.test.ts

~~~typescript
import { describe, expect, it } from 'vitest';
import { AuthService } from '../../src/modules/usuarios/application/auth.service.js';
import { CredenciaisInvalidasError } from '../../src/modules/usuarios/domain/errors.js';
import type {
  UsuarioAutenticacaoRow,
  UsuarioRepository
} from '../../src/modules/usuarios/infrastructure/usuario-repository.js';
import type { PasswordHasher } from '../../src/modules/usuarios/infrastructure/password-hasher.js';
import { signRefreshToken } from '../../src/shared/http/auth.middleware.js';

const tokenConfig = {
  accessSecret: 'segredo-de-teste-acesso-com-tamanho',
  accessTtlSeconds: 900,
  refreshSecret: 'segredo-de-teste-refresh-com-tamanho',
  refreshTtlSeconds: 1209600
};

function usuarioRow(): UsuarioAutenticacaoRow {
  return {
    id: 'usuario-1',
    nome: 'Cliente Exemplo',
    email: 'cliente@exemplo.test',
    senha_hash: 'hash-falso',
    papel: 'CLIENT',
    profissional_id: null,
    criado_em: new Date('2026-03-01T10:00:00.000Z'),
    atualizado_em: new Date('2026-03-01T10:00:00.000Z')
  };
}

function hasherFalso(senhaCorreta: string): PasswordHasher {
  return {
    hashSenha: async (senha: string) => 'hash:' + senha,
    verificarSenha: async (hash: string, senha: string) => hash === 'hash:' + senhaCorreta && senha === senhaCorreta
  };
}

function repositorioFalso(usuario: UsuarioAutenticacaoRow | null) {
  return {
    criar: async (dados: { id: string; nome: string; email: string; senhaHash: string; papel: string }) => ({
      ...usuarioRow(),
      id: dados.id,
      nome: dados.nome,
      email: dados.email,
      senha_hash: dados.senhaHash,
      papel: dados.papel as UsuarioAutenticacaoRow['papel']
    }),
    buscarPorEmail: async () => usuario,
    buscarPorId: async () => usuario,
    atualizarSenha: async () => undefined,
    hashSenha: async (senha: string) => 'hash:' + senha,
    verificarSenha: async () => true
  } as unknown as UsuarioRepository;
}

describe('AuthService', () => {
  it('cadastra o usuario com a senha em hash e devolve tokens', async () => {
    const service = new AuthService({
      repository: repositorioFalso(null),
      hasher: hasherFalso('Senha123'),
      tokenConfig
    });

    const resposta = await service.registrar({
      nome: 'Cliente Exemplo',
      email: 'cliente@exemplo.test',
      senha: 'Senha123',
      papel: 'CLIENT'
    });

    expect(resposta.tokenType).toBe('Bearer');
    expect(resposta.accessToken).toBeTruthy();
    expect(resposta.refreshToken).toBeTruthy();
    expect(resposta.usuario.email).toBe('cliente@exemplo.test');
  });

  it('recusa senha incorreta sem indicar se o email existe', async () => {
    const service = new AuthService({
      repository: repositorioFalso(usuarioRow()),
      hasher: hasherFalso('Senha123'),
      tokenConfig
    });

    await expect(
      service.autenticar({ email: 'cliente@exemplo.test', senha: 'SenhaErrada' })
    ).rejects.toBeInstanceOf(CredenciaisInvalidasError);

    const serviceSemUsuario = new AuthService({
      repository: repositorioFalso(null),
      hasher: hasherFalso('Senha123'),
      tokenConfig
    });

    await expect(
      serviceSemUsuario.autenticar({ email: 'inexistente@exemplo.test', senha: 'Senha123' })
    ).rejects.toBeInstanceOf(CredenciaisInvalidasError);
  });

  it('renova o token de acesso a partir do refresh token valido', async () => {
    const service = new AuthService({
      repository: repositorioFalso(usuarioRow()),
      hasher: hasherFalso('Senha123'),
      tokenConfig
    });

    const refreshToken = signRefreshToken(
      { sub: 'usuario-1', role: 'CLIENT' },
      tokenConfig
    );

    const resposta = await service.renovarToken({ refreshToken });

    expect(resposta.accessToken).toBeTruthy();
    expect(resposta.refreshToken).toBeTruthy();
  });
});
~~~


## tests > unit > cache-aside.test.ts

~~~typescript
import { describe, expect, it, vi } from 'vitest';
import { CacheAside } from '../../src/shared/cache/cache-aside.js';
import type { AppLogger } from '../../src/shared/logger/logger.js';

class RedisFalso {
  public readonly store = new Map<string, string>();
  public get = vi.fn(async (chave: string) => this.store.get(chave) ?? null);
  public set = vi.fn(async (chave: string, valor: string) => {
    this.store.set(chave, valor);
    return 'OK';
  });
  public del = vi.fn(async (chave: string) => (this.store.delete(chave) ? 1 : 0));
  public scan = vi.fn(async () => ['0', [...this.store.keys()]] as [string, string[]]);
}

interface LoggerEspiao {
  info: ReturnType<typeof vi.fn>;
  warn: ReturnType<typeof vi.fn>;
  error: ReturnType<typeof vi.fn>;
}

function loggerFalso(): LoggerEspiao {
  return { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
}

describe('CacheAside', () => {
  it('registra miss na primeira leitura e hit na segunda', async () => {
    const redis = new RedisFalso();
    const logger = loggerFalso();
    const cache = new CacheAside(redis as never, logger as unknown as AppLogger, 120, true);
    const loader = vi.fn(async () => ({ valor: 42 }));

    const primeiro = await cache.getOrSet('chave:1', loader);
    const segundo = await cache.getOrSet('chave:1', loader);

    expect(primeiro.outcome).toBe('miss');
    expect(segundo.outcome).toBe('hit');
    expect(segundo.valor).toEqual({ valor: 42 });
    expect(loader).toHaveBeenCalledTimes(1);
    expect(redis.set).toHaveBeenCalledWith('chave:1', JSON.stringify({ valor: 42 }), 'EX', 120);
  });

  it('registra invalidacao ao remover a chave', async () => {
    const redis = new RedisFalso();
    const logger = loggerFalso();
    const cache = new CacheAside(redis as never, logger as unknown as AppLogger, 120, true);

    await cache.getOrSet('chave:2', async () => 'x');
    await cache.invalidate('chave:2');

    expect(redis.store.has('chave:2')).toBe(false);
    const invalidacao = logger.info.mock.calls.find(
      (argumentos: unknown[]) =>
        (argumentos[0] as { outcome?: string }).outcome === 'invalidation'
    );
    expect(invalidacao).toBeDefined();
  });

  it('nao consulta o redis quando o cache esta desabilitado', async () => {
    const redis = new RedisFalso();
    const logger = loggerFalso();
    const cache = new CacheAside(redis as never, logger as unknown as AppLogger, 120, false);

    const resultado = await cache.getOrSet('chave:3', async () => 'y');

    expect(resultado.outcome).toBe('bypass');
    expect(redis.get).not.toHaveBeenCalled();
  });
});
~~~


## tests > unit > circuit-breaker.test.ts

~~~typescript
import { describe, expect, it } from 'vitest';
import { CircuitBreaker, CircuitOpenError } from '../../src/shared/resilience/circuit-breaker.js';

describe('CircuitBreaker', () => {
  it('abre o circuito quando a taxa de falhas passa do limiar', async () => {
    let agora = 0;
    const breaker = new CircuitBreaker({
      failureThresholdPercent: 50,
      windowMs: 30_000,
      openMs: 30_000,
      halfOpenCalls: 3,
      minimumCalls: 4,
      now: () => agora
    });

    for (let indice = 0; indice < 2; indice += 1) {
      await breaker
        .executar(async () => {
          throw new Error('falha');
        })
        .catch(() => undefined);
    }
    await breaker
      .executar(async () => 'ok')
      .catch(() => undefined);

    expect(breaker.snapshot.estado).toBe('FECHADO');
    await breaker
      .executar(async () => {
        throw new Error('falha');
      })
      .catch(() => undefined);

    expect(breaker.snapshot.estado).toBe('ABERTO');
    await expect(breaker.executar(async () => 'ok')).rejects.toBeInstanceOf(
      CircuitOpenError
    );
  });

  it('volta a permitir chamadas depois do tempo de abertura', async () => {
    let agora = 0;
    const breaker = new CircuitBreaker({
      failureThresholdPercent: 50,
      windowMs: 30_000,
      openMs: 10_000,
      halfOpenCalls: 1,
      minimumCalls: 2,
      now: () => agora
    });

    for (let indice = 0; indice < 2; indice += 1) {
      await breaker
        .executar(async () => {
          throw new Error('falha');
        })
        .catch(() => undefined);
    }
    expect(breaker.snapshot.estado).toBe('ABERTO');

    agora = 11_000;
    const resultado = await breaker.executar(async () => 'ok');
    expect(resultado).toBe('ok');
    expect(breaker.snapshot.estado).toBe('FECHADO');
  });
});
~~~


## tests > unit > consumidor-agendamento.test.ts

~~~typescript
import { describe, expect, it } from 'vitest';
import { registrarConsumidorAgendamento } from '../../src/modules/agendamento/application/consumidores-agendamento.js';
import { EVENT_NAMES } from '../../src/shared/events/event-names.js';
import type { EventEnvelope } from '../../src/shared/events/event-envelope.js';

type Handler = (envelope: EventEnvelope) => Promise<void>;

function assinanteFalso() {
  const handlers = new Map<string, Handler>();
  const assinante = {
    on: (tipo: string, handler: Handler) => {
      handlers.set(tipo, handler);
    }
  };
  return { assinante, handlers };
}

function envelope(tipo: string, payload: Record<string, unknown>): EventEnvelope {
  return {
    eventId: 'event-1',
    occurredAt: '2026-03-10T13:00:00.000Z',
    schemaVersion: 1,
    correlationId: 'corr-1',
    type: tipo,
    aggregate: { id: 'agendamento-1', type: 'Agendamento' },
    payload
  } as EventEnvelope;
}

function poolFalso(linhas: { profissional_id: string }[]) {
  const consultas: string[] = [];
  const pool = {
    query: async (texto: string) => {
      consultas.push(texto);
      return { rows: linhas, rowCount: linhas.length };
    }
  };
  return { pool: pool as never, consultas };
}

function cacheFalso() {
  const prefixos: string[] = [];
  const cache = {
    invalidateByPrefix: async (prefixo: string) => {
      prefixos.push(prefixo);
      return 1;
    }
  };
  return { cache: cache as never, prefixos };
}

function loggerFalso() {
  return {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined,
    debug: () => undefined
  } as never;
}

describe('consumidor do contexto de Agendamento', () => {
  it('invalida o cache de disponibilidade quando o pagamento falha', async () => {
    const { assinante, handlers } = assinanteFalso();
    const { pool } = poolFalso([{ profissional_id: 'profissional-1' }]);
    const { cache, prefixos } = cacheFalso();

    registrarConsumidorAgendamento(assinante as never, pool, cache, loggerFalso());

    const handler = handlers.get(EVENT_NAMES.PAGAMENTO_FALHOU);
    expect(handler).toBeDefined();

    await handler?.(envelope(EVENT_NAMES.PAGAMENTO_FALHOU, { agendamentoId: 'agendamento-1' }));

    expect(prefixos).toEqual(['agenda:v1:disponibilidade:profissional-1:']);
  });

  it('nao invalida o cache quando o pagamento e confirmado', async () => {
    const { assinante, handlers } = assinanteFalso();
    const { pool } = poolFalso([{ profissional_id: 'profissional-1' }]);
    const { cache, prefixos } = cacheFalso();

    registrarConsumidorAgendamento(assinante as never, pool, cache, loggerFalso());

    const handler = handlers.get(EVENT_NAMES.PAGAMENTO_CONFIRMADO);
    expect(handler).toBeDefined();

    await handler?.(envelope(EVENT_NAMES.PAGAMENTO_CONFIRMADO, { agendamentoId: 'agendamento-1' }));

    expect(prefixos).toHaveLength(0);
  });

  it('nao invalida o cache quando o agendamento nao estava aguardando pagamento', async () => {
    const { assinante, handlers } = assinanteFalso();
    const { pool } = poolFalso([]);
    const { cache, prefixos } = cacheFalso();

    registrarConsumidorAgendamento(assinante as never, pool, cache, loggerFalso());

    const handler = handlers.get(EVENT_NAMES.PAGAMENTO_FALHOU);

    await handler?.(envelope(EVENT_NAMES.PAGAMENTO_FALHOU, { agendamentoId: 'agendamento-1' }));

    expect(prefixos).toHaveLength(0);
  });
});
~~~


## tests > unit > consumidor-pagamentos.test.ts

~~~typescript
import { describe, expect, it, vi } from 'vitest';
import { registrarConsumidorPagamentos } from '../../src/modules/pagamentos/application/consumidor-pagamentos.js';
import { EVENT_NAMES } from '../../src/shared/events/event-names.js';
import { buildEnvelope } from '../../src/shared/events/event-envelope.js';
import type { EventHandler, EventSubscriber } from '../../src/shared/events/event-subscriber.js';
import type { AppLogger } from '../../src/shared/logger/logger.js';

function subscriberFalso() {
  const registros: { tipo: string; handler: EventHandler; consumidor: string }[] = [];
  const subscriber = {
    on: (tipo: string, handler: EventHandler, consumidor = 'agendapay') => {
      registros.push({ tipo, handler, consumidor });
    }
  } as unknown as EventSubscriber;
  return { subscriber, registros };
}

interface LoggerEspiao {
  info: ReturnType<typeof vi.fn>;
  warn: ReturnType<typeof vi.fn>;
  error: ReturnType<typeof vi.fn>;
  debug: ReturnType<typeof vi.fn>;
}

function loggerFalso(): LoggerEspiao {
  return { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() };
}

describe('consumidor de Pagamentos', () => {
  it('registra o handler de agendamento.criado para o contexto de pagamentos', () => {
    const { subscriber, registros } = subscriberFalso();
    const logger = loggerFalso();
    const servico = {
      iniciarPorAgendamento: vi.fn(async () => null)
    } as never;

    registrarConsumidorPagamentos(subscriber, servico, logger as unknown as AppLogger);

    expect(registros).toHaveLength(1);
    expect(registros[0]?.tipo).toBe(EVENT_NAMES.AGENDAMENTO_CRIADO);
    expect(registros[0]?.consumidor).toBe('pagamentos');
  });

  it('inicia o pagamento do agendamento e registra log estruturado', async () => {
    const { subscriber, registros } = subscriberFalso();
    const logger = loggerFalso();
    const iniciarPorAgendamento = vi.fn(async () => ({
      id: 'pagamento-1',
      status: 'CONFIRMADO'
    }));
    const servico = { iniciarPorAgendamento } as never;

    registrarConsumidorPagamentos(subscriber, servico, logger as unknown as AppLogger);

    const envelope = buildEnvelope({
      type: EVENT_NAMES.AGENDAMENTO_CRIADO,
      aggregateId: 'agendamento-1',
      aggregateType: 'Agendamento',
      correlationId: 'correlacao-1',
      payload: { agendamentoId: 'agendamento-1' }
    });

    await registros[0]?.handler(envelope);

    expect(iniciarPorAgendamento).toHaveBeenCalledTimes(1);
    expect(iniciarPorAgendamento).toHaveBeenCalledWith('agendamento-1', 'correlacao-1');

    const registrado = logger.info.mock.calls.map((argumentos) => argumentos[0]);
    const chamada = registrado.find(
      (dados) => (dados as { message?: string }).message === 'payment.triggered_by_agendamento'
    );
    expect(chamada).toBeDefined();
    expect((chamada as { pagamentoId?: string }).pagamentoId).toBe('pagamento-1');
  });

  it('e idempotente quando o mesmo evento chega duas vezes', async () => {
    const { subscriber, registros } = subscriberFalso();
    const logger = loggerFalso();
    const pagamentoExistente = { id: 'pagamento-1', status: 'CONFIRMADO' };
    const iniciarPorAgendamento = vi.fn(async () => pagamentoExistente);
    const servico = { iniciarPorAgendamento } as never;

    registrarConsumidorPagamentos(subscriber, servico, logger as unknown as AppLogger);

    const envelope = buildEnvelope({
      type: EVENT_NAMES.AGENDAMENTO_CRIADO,
      aggregateId: 'agendamento-1',
      aggregateType: 'Agendamento',
      correlationId: 'correlacao-1',
      payload: { agendamentoId: 'agendamento-1' }
    });

    await registros[0]?.handler(envelope);
    await registros[0]?.handler(envelope);

    expect(iniciarPorAgendamento).toHaveBeenCalledTimes(2);
    expect(iniciarPorAgendamento).toHaveBeenLastCalledWith('agendamento-1', 'correlacao-1');
  });

  it('ignora evento sem identificador de agendamento', async () => {
    const { subscriber, registros } = subscriberFalso();
    const logger = loggerFalso();
    const iniciarPorAgendamento = vi.fn(async () => null);
    const servico = { iniciarPorAgendamento } as never;

    registrarConsumidorPagamentos(subscriber, servico, logger as unknown as AppLogger);

    const envelope = buildEnvelope({
      type: EVENT_NAMES.AGENDAMENTO_CRIADO,
      aggregateId: 'agendamento-1',
      aggregateType: 'Agendamento',
      correlationId: 'correlacao-1',
      payload: {}
    });

    await registros[0]?.handler(envelope);

    expect(iniciarPorAgendamento).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalled();
  });
});
~~~


## tests > unit > eventos.test.ts

~~~typescript
import { describe, expect, it } from 'vitest';
import {
  CANONICAL_EVENT_NAMES,
  EVENT_NAMES,
  isCanonicalEventName
} from '../../src/shared/events/event-names.js';
import {
  buildEnvelope,
  parseEnvelope
} from '../../src/shared/events/event-envelope.js';

describe('Eventos canonicos', () => {
  it('mantem exatamente o catalogo combinado na arquitetura', () => {
    expect([...CANONICAL_EVENT_NAMES].sort()).toEqual(
      [
        'agendamento.cancelado',
        'agendamento.criado',
        'pagamento.confirmado',
        'pagamento.falhou',
        'pagamento.reembolsado'
      ].sort()
    );
  });

  it('rejeita eventos fora do catalogo', () => {
    expect(isCanonicalEventName('pagamento.estornado')).toBe(false);
    expect(isCanonicalEventName(EVENT_NAMES.PAGAMENTO_FALHOU)).toBe(true);
  });

  it('monta e valida o envelope do evento', () => {
    const envelope = buildEnvelope({
      type: EVENT_NAMES.AGENDAMENTO_CRIADO,
      aggregateId: 'agendamento-1',
      aggregateType: 'Agendamento',
      correlationId: 'correlacao-1',
      payload: { agendamentoId: 'agendamento-1', valorCentavos: 1000 }
    });

    expect(envelope.schemaVersion).toBe(1);
    expect(envelope.type).toBe('agendamento.criado');
    expect(parseEnvelope(JSON.stringify(envelope))?.eventId).toBe(envelope.eventId);
  });

  it('descarta envelope com tipo desconhecido', () => {
    const invalido = {
      eventId: 'evento-1',
      occurredAt: new Date().toISOString(),
      schemaVersion: 1,
      correlationId: 'correlacao-1',
      type: 'evento.desconhecido',
      aggregate: { id: 'x', type: 'y' },
      payload: {}
    };
    expect(parseEnvelope(JSON.stringify(invalido))).toBeNull();
    expect(parseEnvelope('nao-e-json')).toBeNull();
  });
});
~~~


## tests > unit > gateway-resiliente.test.ts

~~~typescript
import { describe, expect, it } from 'vitest';
import { CircuitBreaker } from '../../src/shared/resilience/circuit-breaker.js';
import { GatewayIndisponivelError } from '../../src/shared/errors/concrete-errors.js';
import { GatewayResiliente } from '../../src/modules/pagamentos/infrastructure/gateway/gateway-resiliente.js';
import type {
  DadosAutorizacao,
  PagamentoGateway,
  RespostaGateway
} from '../../src/modules/pagamentos/infrastructure/gateway/pagamento-gateway.js';

function loggerFalso() {
  return {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined
  } as never;
}

const dados: DadosAutorizacao = {
  referencia: 'pagamento-1',
  valorCentavos: 10000,
  moeda: 'BRL',
  metodo: 'PIX'
};

describe('GatewayResiliente', () => {
  it('repete a chamada e respeita o orcamento de 2 segundos', async () => {
    let tentativas = 0;
    const gateway: PagamentoGateway = {
      autorizar: async () => {
        tentativas += 1;
        throw new Error('timeout');
      }
    };
    const breaker = new CircuitBreaker({
      failureThresholdPercent: 100,
      windowMs: 30_000,
      openMs: 30_000,
      halfOpenCalls: 3,
      minimumCalls: 20
    });
    const resiliente = new GatewayResiliente(
      gateway,
      {
        timeoutMs: 500,
        maxAttempts: 3,
        baseDelayMs: 100,
        circuitBreaker: breaker
      },
      loggerFalso()
    );

    const inicio = Date.now();
    await expect(resiliente.autorizar(dados)).rejects.toBeInstanceOf(
      GatewayIndisponivelError
    );
    const duracao = Date.now() - inicio;

    expect(tentativas).toBe(3);
    expect(duracao).toBeLessThanOrEqual(2_000);
  });

  it('devolve a aprovacao na primeira tentativa bem sucedida', async () => {
    const resposta: RespostaGateway = {
      aprovado: true,
      codigoAutorizacao: 'AUTH-1',
      motivo: null
    };
    const gateway: PagamentoGateway = {
      autorizar: async () => resposta
    };
    const breaker = new CircuitBreaker({
      failureThresholdPercent: 50,
      windowMs: 30_000,
      openMs: 30_000,
      halfOpenCalls: 3,
      minimumCalls: 20
    });
    const resiliente = new GatewayResiliente(
      gateway,
      {
        timeoutMs: 500,
        maxAttempts: 3,
        baseDelayMs: 100,
        circuitBreaker: breaker
      },
      loggerFalso()
    );

    await expect(resiliente.autorizar(dados)).resolves.toEqual(resposta);
  });
});
~~~


## tests > unit > pagamento.gateway-fora-transacao.test.ts

~~~typescript
import { describe, expect, it } from 'vitest';
import { PagamentoService } from '../../src/modules/pagamentos/application/pagamento.service.js';
import { GatewayIndisponivelError } from '../../src/shared/errors/concrete-errors.js';
import type {
  PagamentoRow,
  PagamentoRepository
} from '../../src/modules/pagamentos/infrastructure/pagamento-repository.js';
import type { PagamentoGateway } from '../../src/modules/pagamentos/infrastructure/gateway/pagamento-gateway.js';

interface ClienteFalso {
  consultas: string[];
  query: (texto: string) => Promise<unknown>;
  release: () => void;
}

interface EstadoPool {
  ativos: number;
  clientes: ClienteFalso[];
}

function poolFalso() {
  const estado: EstadoPool = { ativos: 0, clientes: [] };
  const pool = {
    connect: async () => {
      estado.ativos += 1;
      const cliente: ClienteFalso = {
        consultas: [],
        query: async (texto: string) => {
          cliente.consultas.push(texto);
          return { rows: [], rowCount: 0 };
        },
        release: () => {
          estado.ativos -= 1;
        }
      };
      estado.clientes.push(cliente);
      return cliente;
    }
  };
  return { pool: pool as never, estado };
}

function pagamentoRow(overrides: Partial<PagamentoRow> = {}): PagamentoRow {
  return {
    id: 'pagamento-1',
    agendamento_id: 'agendamento-1',
    usuario_id: 'cliente-1',
    valor_centavos: 12000,
    moeda: 'BRL',
    metodo: 'PIX',
    status: 'PENDENTE',
    tentativas: 0,
    gateway_referencia: null,
    criado_em: new Date('2026-03-01T10:00:00.000Z'),
    atualizado_em: new Date('2026-03-01T10:00:00.000Z'),
    ...overrides
  };
}

interface UsoRepositorio {
  criar: unknown[];
  idempotencia: unknown[];
  registrarTentativa: unknown[];
  atualizarStatus: unknown[];
  idempotencias: { usuarioId: string; chave: string; pagamentoId: string }[];
}

function repositorioFalso(linhas: PagamentoRow[]) {
  const uso: UsoRepositorio = {
    criar: [],
    idempotencia: [],
    registrarTentativa: [],
    atualizarStatus: [],
    idempotencias: []
  };
  const repositorio = {
    consultarPorId: async (id: string) =>
      linhas.find((linha) => linha.id === id) ?? null,
    consultarAtivoPorAgendamento: async (agendamentoId: string) =>
      linhas.find(
        (linha) =>
          linha.agendamento_id === agendamentoId &&
          ['PENDENTE', 'PROCESSANDO', 'CONFIRMADO'].includes(linha.status)
      ) ?? null,
    valorDoAgendamento: async () => ({
      valor_centavos: 12000,
      cliente_id: 'cliente-1'
    }),
    criar: async (dados: { id: string }, client?: unknown) => {
      uso.criar.push(client);
      const linha = pagamentoRow({ id: dados.id });
      linhas.push(linha);
      return linha;
    },
    registrarIdempotencia: async (
      dados: { usuarioId: string; chave: string; pagamentoId: string },
      client?: unknown
    ) => {
      uso.idempotencia.push(client);
      uso.idempotencias.push(dados);
    },
    registrarTentativa: async (id: string, client?: unknown) => {
      uso.registrarTentativa.push(client);
      const linha = linhas.find((item) => item.id === id);
      if (linha) {
        linha.status = 'PROCESSANDO';
        linha.tentativas += 1;
      }
    },
    atualizarStatus: async (
      id: string,
      status: string,
      _referencia?: string | null,
      client?: unknown
    ) => {
      uso.atualizarStatus.push(client);
      const linha = linhas.find((item) => item.id === id);
      if (linha) linha.status = status;
      return linha ?? null;
    },
    buscarIdempotencia: async () => null,
    listar: async () => ({ itens: linhas, total: linhas.length })
  } as unknown as PagamentoRepository;
  return { repositorio, uso };
}

function loggerFalso() {
  return {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined,
    debug: () => undefined
  } as never;
}

const contexto = {
  requestId: 'req-1',
  correlationId: 'corr-1',
  usuarioId: 'cliente-1',
  role: 'CLIENT' as const
};

const dto = {
  agendamentoId: 'agendamento-1',
  metodo: 'PIX' as const,
  idempotencyKey: 'chave-1'
};

describe('fluxo de pagamento sem chamada externa em transacao', () => {
  it('chama o gateway sem nenhuma conexao do pool em uso', async () => {
    const { pool, estado } = poolFalso();
    const linhas: PagamentoRow[] = [];
    const { repositorio } = repositorioFalso(linhas);
    let ativosNaChamada = -1;

    const gateway: PagamentoGateway = {
      autorizar: async () => {
        ativosNaChamada = estado.ativos;
        return { aprovado: true, codigoAutorizacao: 'AUTH-1', motivo: null };
      }
    };

    const service = new PagamentoService({
      pool,
      repositorio,
      outbox: { enqueue: async () => undefined } as never,
      gateway,
      logger: loggerFalso()
    });

    const resultado = await service.criar(dto, contexto);

    expect(ativosNaChamada).toBe(0);
    expect(resultado.status).toBe('CONFIRMADO');
    expect(estado.clientes).toHaveLength(2);
  });

  it('mantem o pagamento como PENDENTE quando o gateway falha', async () => {
    const { pool } = poolFalso();
    const linhas: PagamentoRow[] = [];
    const { repositorio, uso } = repositorioFalso(linhas);
    const eventos: unknown[] = [];

    const gateway: PagamentoGateway = {
      autorizar: async () => {
        throw new GatewayIndisponivelError({ tentativas: 3, causa: 'timeout' });
      }
    };

    const service = new PagamentoService({
      pool,
      repositorio,
      outbox: {
        enqueue: async (_client: unknown, envelope: unknown) => {
          eventos.push(envelope);
        }
      } as never,
      gateway,
      logger: loggerFalso()
    });

    await expect(service.criar(dto, contexto)).rejects.toBeInstanceOf(
      GatewayIndisponivelError
    );

    expect(linhas).toHaveLength(1);
    expect(linhas[0]?.status).toBe('PENDENTE');
    expect(linhas[0]?.tentativas).toBe(1);
    expect(uso.idempotencias).toHaveLength(1);
    expect(uso.idempotencias[0]?.chave).toBe('chave-1');
    expect(eventos).toHaveLength(0);
  });

  it('grava o status e o evento da outbox na mesma transacao', async () => {
    const { pool, estado } = poolFalso();
    const linhas: PagamentoRow[] = [];
    const { repositorio, uso } = repositorioFalso(linhas);
    const clienteOutbox: unknown[] = [];

    const service = new PagamentoService({
      pool,
      repositorio,
      outbox: {
        enqueue: async (client: unknown) => {
          clienteOutbox.push(client);
        }
      } as never,
      gateway: {
        autorizar: async () => ({
          aprovado: true,
          codigoAutorizacao: 'AUTH-1',
          motivo: null
        })
      },
      logger: loggerFalso()
    });

    await service.criar(dto, contexto);

    const clienteStatus = uso.atualizarStatus[0];
    expect(clienteStatus).toBeDefined();
    expect(clienteOutbox[0]).toBe(clienteStatus);
    const transacao = estado.clientes.find((cliente) => cliente === clienteStatus);
    expect(transacao?.consultas).toEqual(['BEGIN', 'COMMIT']);
    expect(uso.criar[0]).not.toBe(clienteStatus);
  });
});
~~~


## tests > unit > pagamento.service.test.ts

~~~typescript
import { describe, expect, it } from 'vitest';
import { PagamentoService } from '../../src/modules/pagamentos/application/pagamento.service.js';
import type {
  PagamentoRow,
  PagamentoRepository
} from '../../src/modules/pagamentos/infrastructure/pagamento-repository.js';
import type { PagamentoGateway } from '../../src/modules/pagamentos/infrastructure/gateway/pagamento-gateway.js';

function pagamentoRow(overrides: Partial<PagamentoRow> = {}): PagamentoRow {
  return {
    id: 'pagamento-1',
    agendamento_id: 'agendamento-1',
    usuario_id: 'cliente-1',
    valor_centavos: 12000,
    moeda: 'BRL',
    metodo: 'PIX',
    status: 'PENDENTE',
    tentativas: 0,
    gateway_referencia: null,
    criado_em: new Date('2026-03-01T10:00:00.000Z'),
    atualizado_em: new Date('2026-03-01T10:00:00.000Z'),
    ...overrides
  };
}

function repositorioFalso(linhas: PagamentoRow[]) {
  return {
    consultarPorId: async (id: string) =>
      linhas.find((linha) => linha.id === id) ?? null,
    consultarAtivoPorAgendamento: async (agendamentoId: string) =>
      linhas.find(
        (linha) =>
          linha.agendamento_id === agendamentoId &&
          ['PENDENTE', 'PROCESSANDO', 'CONFIRMADO'].includes(linha.status)
      ) ?? null,
    valorDoAgendamento: async () => ({
      valor_centavos: 12000,
      cliente_id: 'cliente-1'
    }),
    criar: async (dados: { id: string }) => {
      const linha = pagamentoRow({ id: dados.id });
      linhas.push(linha);
      return linha;
    },
    registrarTentativa: async () => undefined,
    atualizarStatus: async (id: string, status: string) => {
      const linha = linhas.find((item) => item.id === id);
      if (linha) linha.status = status;
      return linha ?? null;
    },
    registrarIdempotencia: async () => undefined,
    buscarIdempotencia: async () => null,
    listar: async () => ({ itens: linhas, total: linhas.length })
  } as unknown as PagamentoRepository;
}

function poolFalso() {
  const client = {
    query: async () => ({ rows: [], rowCount: 0 }),
    release: () => undefined
  };
  return { connect: async () => client } as never;
}

function gatewayFalso(aprovado = true): PagamentoGateway {
  return {
    autorizar: async () => ({
      aprovado,
      codigoAutorizacao: aprovado ? 'AUTH-1' : null,
      motivo: aprovado ? null : 'recusa'
    })
  };
}

function loggerFalso() {
  return {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined
  } as never;
}

const contexto = {
  requestId: 'req-1',
  correlationId: 'corr-1',
  usuarioId: 'cliente-1',
  role: 'CLIENT' as const
};

describe('PagamentoService', () => {
  it('processa a pagamento e publica o evento de confirmacao', async () => {
    const linhas = [pagamentoRow({ status: 'CONFIRMADO' })];
    const service = new PagamentoService({
      pool: poolFalso(),
      repositorio: repositorioFalso(linhas),
      outbox: { enqueue: async () => undefined } as never,
      gateway: gatewayFalso(),
      logger: loggerFalso()
    });

    const resultado = await service.criar(
      {
        agendamentoId: 'agendamento-1',
        metodo: 'PIX',
        idempotencyKey: 'chave-1'
      },
      contexto
    );

    expect(resultado.status).toBe('CONFIRMADO');
  });

  it('retoma o pagamento existente em vez de criar um segundo', async () => {
    const linhas = [pagamentoRow()];
    const service = new PagamentoService({
      pool: poolFalso(),
      repositorio: repositorioFalso(linhas),
      outbox: { enqueue: async () => undefined } as never,
      gateway: gatewayFalso(),
      logger: loggerFalso()
    });

    const resultado = await service.criar(
      {
        agendamentoId: 'agendamento-1',
        metodo: 'PIX',
        idempotencyKey: 'chave-1'
      },
      contexto
    );

    expect(resultado.id).toBe('pagamento-1');
    expect(linhas).toHaveLength(1);
  });
});
~~~


## tests > unit > transacao-outbox.test.ts

~~~typescript
import { describe, expect, it } from 'vitest';
import { AgendamentoService } from '../../src/modules/agendamento/application/agendamento.service.js';
import { PagamentoService } from '../../src/modules/pagamentos/application/pagamento.service.js';
import type { AgendamentoRepository } from '../../src/modules/agendamento/infrastructure/agendamento-repository.js';
import type { PagamentoRepository } from '../../src/modules/pagamentos/infrastructure/pagamento-repository.js';
import type { OutboxRepository } from '../../src/shared/events/outbox-repository.js';
import type { CacheAside } from '../../src/shared/cache/cache-aside.js';
import type { AppLogger } from '../../src/shared/logger/logger.js';

interface ClienteFalso {
  query: (texto: string) => Promise<unknown>;
  release: () => void;
}

function poolFalso() {
  const clientes: ClienteFalso[] = [];
  const pool = {
    connect: async () => {
      const cliente: ClienteFalso = {
        query: async () => ({ rows: [], rowCount: 0 }),
        release: () => undefined
      };
      clientes.push(cliente);
      return cliente;
    }
  };
  return { pool: pool as never, clientes };
}

function loggerFalso() {
  return {
    info: () => undefined,
    warn: () => undefined,
    error: () => undefined,
    debug: () => undefined
  } as unknown as AppLogger;
}

describe('escrita transacional da outbox', () => {
  it('grava reserva, idempotencia e evento da outbox no mesmo cliente', async () => {
    const { pool, clientes: clientesDoPool } = poolFalso();
    const clientes: unknown[] = [];

    const repositorio = {
      buscarIdempotencia: async () => null,
      consultarPorId: async () => null,
      servicoPublico: async () => ({
        id: 'servico-1',
        profissional_id: 'profissional-1',
        nome: 'Corte',
        preco_centavos: 5000,
        duracao_minutos: 30,
        ativo: true
      }),
      criar: async (_dados: unknown, client?: unknown) => {
        clientes.push(client);
        return {
          id: 'agendamento-1',
          servico_id: 'servico-1',
          profissional_id: 'profissional-1',
          cliente_id: 'cliente-1',
          inicio: new Date('2026-03-10T13:00:00.000Z'),
          fim: new Date('2026-03-10T13:30:00.000Z'),
          valor_centavos: 5000,
          status: 'AGUARDANDO_PAGAMENTO',
          criado_em: new Date('2026-03-01T10:00:00.000Z'),
          cancelado_em: null,
          motivo_cancelamento: null
        };
      },
      registrarIdempotencia: async (_dados: unknown, client?: unknown) => {
        clientes.push(client);
      },
      atualizarStatus: async () => null,
      listar: async () => ({ itens: [], total: 0 }),
      horariosDeTrabalho: async () => [],
      occupiedSlots: async () => []
    } as unknown as AgendamentoRepository;

    let clienteOutbox: unknown = null;
    const outbox = {
      enqueue: async (_client: unknown, _envelope: unknown) => {
        clienteOutbox = _client;
      }
    } as unknown as OutboxRepository;

    const cache = {
      invalidateByPrefix: async () => undefined,
      getOrSet: async () => ({ valor: undefined, outcome: 'bypass' })
    } as unknown as CacheAside;

    const service = new AgendamentoService({
      pool,
      repositorio,
      outbox,
      cache,
      logger: loggerFalso(),
      ttlAgendaSegundos: 60
    });

    await service.criar(
      {
        servicoId: 'servico-1',
        inicio: '2026-03-10T13:00:00.000Z',
        idempotencyKey: 'chave-1'
      },
      {
        requestId: 'req-1',
        correlationId: 'corr-1',
        clienteId: 'cliente-1',
        role: 'CLIENT'
      }
    );

    expect(clientes).toHaveLength(2);
    expect(clientesDoPool).toHaveLength(1);
    expect(clientes[0]).toBe(clientesDoPool[0]);
    expect(clientes[1]).toBe(clientesDoPool[0]);
    expect(clienteOutbox).toBe(clientesDoPool[0]);
  });

  it('grava pagamento e idempotencia em uma transacao, e status e outbox em outra', async () => {
    const { pool, clientes: clientesDoPool } = poolFalso();
    const criacao: unknown[] = [];
    const idempotencia: unknown[] = [];
    const status: unknown[] = [];

    const repositorio = {
      buscarIdempotencia: async () => null,
      consultarPorId: async (id: string) =>
        id === 'pagamento-1'
          ? {
              id: 'pagamento-1',
              agendamento_id: 'agendamento-1',
              usuario_id: 'cliente-1',
              valor_centavos: 5000,
              moeda: 'BRL',
              metodo: 'PIX',
              status: 'PENDENTE',
              tentativas: 0,
              gateway_referencia: null,
              criado_em: new Date('2026-03-01T10:00:00.000Z'),
              atualizado_em: new Date('2026-03-01T10:00:00.000Z')
            }
          : null,
      consultarAtivoPorAgendamento: async () => null,
      valorDoAgendamento: async () => ({ valor_centavos: 5000, cliente_id: 'cliente-1' }),
      criar: async (_dados: unknown, client?: unknown) => {
        criacao.push(client);
        return {
          id: 'pagamento-1',
          agendamento_id: 'agendamento-1',
          usuario_id: 'cliente-1',
          valor_centavos: 5000,
          moeda: 'BRL',
          metodo: 'PIX',
          status: 'PENDENTE',
          tentativas: 0,
          gateway_referencia: null,
          criado_em: new Date('2026-03-01T10:00:00.000Z'),
          atualizado_em: new Date('2026-03-01T10:00:00.000Z')
        };
      },
      registrarIdempotencia: async (_dados: unknown, client?: unknown) => {
        idempotencia.push(client);
      },
      registrarTentativa: async () => undefined,
      atualizarStatus: async (_id: string, _status: string, _ref?: unknown, client?: unknown) => {
        status.push(client);
        return null;
      },
      listar: async () => ({ itens: [], total: 0 })
    } as unknown as PagamentoRepository;

    const clienteOutbox: unknown[] = [];
    const outbox = {
      enqueue: async (_client: unknown, _envelope: unknown) => {
        clienteOutbox.push(_client);
      }
    } as unknown as OutboxRepository;

    const service = new PagamentoService({
      pool,
      repositorio,
      outbox,
      gateway: {
        autorizar: async () => ({
          aprovado: true,
          codigoAutorizacao: 'AUTH-1',
          motivo: null
        })
      },
      logger: loggerFalso()
    });

    await service.criar(
      { agendamentoId: 'agendamento-1', metodo: 'PIX', idempotencyKey: 'chave-1' },
      {
        requestId: 'req-1',
        correlationId: 'corr-1',
        usuarioId: 'cliente-1',
        role: 'CLIENT'
      }
    );

    // Transacao 1: criacao do pagamento e registro da idempotencia.
    expect(criacao).toHaveLength(1);
    expect(idempotencia[0]).toBe(criacao[0]);
    // Transacao 2: status do pagamento e evento da outbox.
    expect(status).toHaveLength(1);
    expect(clienteOutbox[0]).toBe(status[0]);
    // As duas transacoes sao distintas: a chamada ao gateway fica entre elas.
    expect(clientesDoPool).toHaveLength(2);
    expect(criacao[0]).toBe(clientesDoPool[0]);
    expect(status[0]).toBe(clientesDoPool[1]);
    expect(criacao[0]).not.toBe(status[0]);
  });
});
~~~

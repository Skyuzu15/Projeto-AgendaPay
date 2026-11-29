# AgendaPay

API REST para agendamento de serviços com pagamentos online, construída como monólito modular em Node.js + TypeScript.

Projeto acadêmico do curso de **Tecnólogo em ADS**, desenvolvido para as disciplinas de Arquitetura de Software, Back-end Avançado e Tech Forge.

Repositório: https://github.com/Skyuzu15/Projeto-AgendaPay

## Tecnologias Utilizadas

- **Backend:** Node.js 22 + TypeScript (ESM, modo estrito) + Express
- **Banco de dados:** PostgreSQL 16 (schemas por contexto, outbox transacional e inbox de consumo)
- **Cache e mensageria:** Redis 7 (cache-aside com TTL e Pub/Sub para os eventos de domínio)
- **Infraestrutura:** Docker Compose, Nginx como proxy reverso e healthchecks
- **Entrega contínua:** GitHub Actions (tipos, testes, cobertura, imagem por SHA, promoção e rollback)
- **Qualidade:** Vitest (testes unitários e cobertura v8), Zod (validação de entrada) e Pino (logs estruturados)
- **Documentação:** OpenAPI 3, ADRs, diagramas C4, Context Map, SLOs e runbook de incidentes

## Funcionalidades (Arquitetura de Software, Back-end Avançado e Tech Forge)

- Cadastro e login com JWT (access token e refresh token rotativo), papéis `CLIENT`, `PROFESSIONAL` e `ADMIN`;
- Catálogo de serviços com preço, duração e publicação, com cache-aside e invalidação por prefixo;
- Disponibilidade de agenda por profissional, com restrição de exclusão no banco contra reservas sobrepostas;
- Reserva idempotente de agendamento, cancelamento com registro de motivo e histórico;
- Pagamento online com gateway simulado, circuit breaker, repetição com espera crescente e unicidade de pagamento ativo por agendamento;
- Comunicação entre contextos por eventos no Redis Pub/Sub (`agendamento.criado`, `agendamento.cancelado`, `pagamento.confirmado`, `pagamento.falhou`, `pagamento.reembolsado`), com outbox transacional, inbox e reconciliação;
- Notificações geradas a partir dos eventos, healthchecks, logs com `requestId` e `correlationId` e envelope de erro padronizado.

## Como rodar o projeto

1. **Dependências:** `npm install`
2. **Configuração:** `cp .env.example .env` (ajustar as credenciais do banco, do Redis e os segredos JWT)
3. **Subir o ambiente:** `docker compose up -d --build`
4. **Verificar os serviços:** `docker compose ps`
5. **Aplicar o esquema:** `npm run migrate` (aplica de forma versionada os arquivos SQL de `docker/postgres/init`)

A API responde em `http://localhost:8088` (Nginx) e os endpoints de saúde ficam em `/health/live` e `/health/ready`.

## Entregáveis

| # | Disciplina | Documento |
|---|---|---|
| 1 | Projeto | [docs/00_projeto.md](docs/00_projeto.md) |
| 2 | Arquitetura de Software (3,0) | [docs/01_arquitetura_software.md](docs/01_arquitetura_software.md) |
| 3 | Back-end Avançado (3,0) | [docs/02_backend_avancado.md](docs/02_backend_avancado.md) |
| 4 | Tech Forge (3,0) | [docs/03_tech_forge.md](docs/03_tech_forge.md) |
| 5 | Checklist final | [docs/04_checklist_rubrica.md](docs/04_checklist_rubrica.md) |

Anexos: `docs/c4/`, `docs/adrs/`, `docs/ddd/`, `docs/quality/`, `docs/slo/`, `docs/ci-cd/`, `docs/runbook/`, `docs/jira/`, `docs/cynefin/`, `docs/agile/`, `openapi/openapi.yaml` e `.github/workflows/ci-cd.yml`.

## Como verificar

~~~text
npm run typecheck
npm test
npm test -- --coverage
npm run build
~~~

O pipeline do GitHub Actions executa a verificação de tipos e os testes com cobertura no job `verify`, publica o relatório de cobertura e constrói a imagem do contêiner por SHA, promovendo o mesmo digest entre os ambientes.

## Estrutura do repositório

~~~text
src/                código da API (server, app, shared e módulos por contexto)
tests/unit/         testes unitários
docs/               entregáveis das disciplinas e anexos
openapi/            contrato da API
scripts/            scripts de implantação, promoção, rollback, backup e migração
docker/             Nginx e esquema inicial do PostgreSQL
.github/workflows/  pipeline de CI/CD
~~~

## Limitações declaradas

- O gateway de pagamento é um adaptador simulado, conforme a rubrica, e não trata dados reais de cartão;
- A suíte é unitária; a integração com PostgreSQL e Redis depende de um ambiente com Docker;
- O Pub/Sub mantém entrega *at-most-once*; a recuperação de eventos depende de outbox, inbox e reconciliação;
- A implantação em host único usa uma réplica da API; rolling e blue-green permanecem como evolução futura.

## Aviso sobre os números

Todos os percentuais, latências, prazos e metas presentes nos documentos são valor-alvo ou proposta. Não há métrica observada, execução de ambiente, cliente real ou pessoa real registrada.

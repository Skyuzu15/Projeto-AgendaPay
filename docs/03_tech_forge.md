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

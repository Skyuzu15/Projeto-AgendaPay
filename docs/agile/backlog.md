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

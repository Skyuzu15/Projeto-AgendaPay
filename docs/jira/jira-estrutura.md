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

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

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

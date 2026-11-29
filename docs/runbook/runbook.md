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

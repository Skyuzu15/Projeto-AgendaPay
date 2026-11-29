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

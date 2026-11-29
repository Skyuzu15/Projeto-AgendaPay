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

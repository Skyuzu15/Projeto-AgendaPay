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

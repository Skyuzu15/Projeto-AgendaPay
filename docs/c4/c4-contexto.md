# C4 Nível 1 — Contexto do Sistema

> **Status:** proposta  
> **Sistema:** AgendaPay  
> **Escopo:** visão externa; detalhes internos aparecem no C4 Nível 2.

## Objetivo do diagrama

O diagrama mostra o sistema sob a perspectiva de usuários e sistemas externos. O backend do AgendaPay é tratado como uma única fronteira: módulos internos, banco, cache e proxy não são detalhados neste nível.

~~~mermaid
C4Context
    title C4 Nível 1 — Contexto do AgendaPay

    Person(cliente, "Cliente", "Consulta serviços, agenda um profissional e paga pelo atendimento.")
    Person(profissional, "Profissional", "Mantém sua disponibilidade e acompanha seus agendamentos.")
    Person(admin, "Administrador", "Mantém catálogo, usuários e parâmetros da agenda.")

    System(agendapay, "AgendaPay", "API REST para agendamento de serviços, consulta de disponibilidade e pagamento online.")

    System_Ext(gateway, "Gateway de Pagamento Simulado", "Processa tentativas de pagamento e devolve confirmação, recusa ou falha técnica.")
    System_Ext(notificacoes, "Provedor de Notificações Simulado", "Registra as notificações que seriam enviadas aos participantes.")
    System_Ext(github, "GitHub e GitHub Actions", "Versionamento, integração contínua, construção de imagem e implantação.")

    Rel(cliente, agendapay, "Usa", "HTTPS/JSON")
    Rel(profissional, agendapay, "Usa", "HTTPS/JSON")
    Rel(admin, agendapay, "Administra", "HTTPS/JSON")
    Rel(agendapay, gateway, "Solicita pagamento e reembolso", "HTTPS/JSON")
    Rel(agendapay, notificacoes, "Envia eventos de notificação", "HTTPS/JSON")
    Rel(github, agendapay, "Entrega versões", "Imagem de contêiner")
~~~

## Responsabilidades externas

| Elemento | Responsabilidade | Limite |
|---|---|---|
| Cliente | autenticar-se, consultar, reservar e pagar | não altera estado por acesso direto ao banco |
| Profissional | gerenciar disponibilidade e agendamentos | não consulta dados de outros clientes |
| Administrador | manter dados mestres e regras | todas as ações são auditáveis |
| Gateway simulado | decidir resultado da transação | não é fonte de verdade do pagamento |
| Provedor de notificações simulado | registrar uma notificação | não altera o estado do agendamento |
| GitHub Actions | validar e entregar artefatos | não contém regra de negócio |

## Relação com o restante da documentação

- C4 Nível 2: docs/c4/c4-containers.md
- Decisões: docs/adrs/
- Domínios: docs/ddd/context-map.md

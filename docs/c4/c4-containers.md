# C4 Nível 2 — Contêineres do Sistema

> **Status:** proposta  
> **Responsabilidade:** mostrar unidades executáveis, Stores de dados e interações externas.

## Visão de contêineres

~~~mermaid
C4Container
    title C4 Nível 2 — Contêineres do AgendaPay

    Person(cliente, "Cliente", "")
    Person(profissional, "Profissional", "")
    Person(admin, "Administrador", "")

    System_Ext(gateway, "Gateway de Pagamento Simulado", "Sistema externo HTTPS")
    System_Ext(provedor_notificacoes, "Provedor de Notificações Simulado", "Sistema externo ou registro local")
    System_Ext(github, "GitHub Actions", "CI/CD")

    System_Boundary(agendapay, "AgendaPay") {
        Container(nginx, "Nginx", "Proxy reverso", "TLS, limites de requisição, roteamento e healthcheck externo.")
        Container(api, "Aplicação REST", "Node.js, TypeScript, Express", "Módulos de domínio, casos de uso, controllers, eventos, cache e resiliência.")
        ContainerDb(postgres, "PostgreSQL", "Banco relacional", "Fonte de verdade, transações, constraints e esquemas por contexto.")
        ContainerDb(redis, "Redis", "Cache e Pub/Sub", "Cache-aside, invalidação e transporte de eventos; não é fonte de verdade.")
    }

    Rel(cliente, nginx, "Usa", "HTTPS/JSON")
    Rel(profissional, nginx, "Usa", "HTTPS/JSON")
    Rel(admin, nginx, "Usa", "HTTPS/JSON")
    Rel(nginx, api, "Encaminha", "HTTP interno")
    Rel(api, postgres, "Lê e grava", "SQL parametrizado")
    Rel(api, redis, "Cachea e publica/consome eventos", "Redis")
    Rel(api, gateway, "Processa pagamento", "HTTPS/JSON")
    Rel(api, provedor_notificacoes, "Registra notificação", "Adaptador simulado")
    Rel(github, nginx, "Atualiza versão implantada", "Artefato de CI/CD")
~~~

## Catálogo de contêineres

| Contêiner | Responsabilidade | Tecnologia | Estado |
|---|---|---|---|
| Nginx | entrada externa, TLS, proxy e limites | Nginx | stateless |
| Aplicação REST | regras de negócio e API | Node.js, TypeScript, Express | stateless |
| PostgreSQL | consistência transacional | PostgreSQL | stateful |
| Redis | cache e eventos | Redis | stateful e reconstruível |

## Responsabilidades internas da aplicação

| Módulo | Responsabilidade | Interface pública |
|---|---|---|
| Usuários | identidade, autenticação e papéis | casos de uso de autenticação e perfil público |
| Catálogo | serviços, preços e duração | consulta pública de serviço |
| Agendamento | disponibilidade, reserva e cancelamento | casos de uso e eventos de agendamento |
| Pagamentos | tentativa, confirmação e reembolso | gateway e casos de uso de pagamento |
| Notificações | registro e entrega simulada | consumidor de eventos |

## Boundary de confiança

- Nginx é a única entrada pública do ambiente de aplicação.
- PostgreSQL e Redis não publicam portas para o host na implantação de referência.
- A API usa credenciais de menor privilégio para cada Store.
- O gateway de pagamento recebe apenas dados mínimos da tentativa.
- A conexão entre módulos dentro do processo é feita por interfaces do módulo; os eventos usam Redis Pub/Sub.

## Decisões relacionadas

- ADR-001 — monólito modular;
- ADR-002 — PostgreSQL;
- ADR-003 — Redis;
- ADR-004 — Nginx e Docker Compose;
- ADR-005 — CI/CD e implantação contínua.

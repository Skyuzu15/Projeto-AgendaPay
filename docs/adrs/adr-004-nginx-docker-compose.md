# ADR-004 — Nginx e Docker Compose

- **Status:** aceito como proposta;
- **Data:** 2026-11-16;
- **Decisores:** equipe do projeto.

## Contexto

O projeto precisa iniciar API, PostgreSQL, Redis e Nginx com um único comando, proporcionando um ambiente reproduzível e manter a API fora da exposição direta.

## Decisão

Usar Docker Compose como orquestrador local e Nginx como proxy reverso.

### Serviços

| Serviço | Função |
|---|---|
| api | aplicação Node.js/TypeScript/Express |
| postgres | banco relacional |
| redis | cache e Pub/Sub |
| nginx | proxy reverso e entrada externa |

### Regras

- verificação de saúde em cada serviço;
- dependências iniciadas pela condição service_healthy;
- volumes nomeados para PostgreSQL e, se necessário, dados de Redis;
- rede privada Compose;
- somente Nginx publica porta no host;
- variáveis em .env e valores sensíveis por variáveis de ambiente;
- imagens com etiqueta imutável, sem a etiqueta latest;
- inicialização SQL opcional para criação dos esquemas.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| execução direta em Node | simples, mas não reproduz dependências |
| Nginx no host | exige configuração externa e perde isolamento |
| Kubernetes local | mais fiel à produção, porém complexo demais |
| proxy na própria API | mistura entrada, aplicação e hospedagem |

## Consequências

### Positivas

- ambiente reproduzível;
- inicialização com docker compose up --build;
- proxy consistente entre local e referência de implantação;
- verificações de saúde formalizados.

### Negativas

- Compose não oferece rolling nativo com múltiplas réplicas;
- volumes exigem backup explícito;
- ambiente local e produção podem divergir.

A implantação contínua será descrita como referência de produção e será executada no alvo real quando as credenciais e a infraestrutura forem fornecidas.

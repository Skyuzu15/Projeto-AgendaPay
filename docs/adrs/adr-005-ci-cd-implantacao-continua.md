# ADR-005 — CI/CD e Implantação Contínua

- **Status:** aceito como proposta;
- **Data:** 2026-11-16;
- **Decisores:** equipe do projeto.

## Contexto

O backend precisa validar alterações, construir imagem imutável, publicar artefato, implantar em ambiente de testes, promover para produção e permitir rollback.

O alvo de referência do projeto é um host único com Docker Compose e Nginx. Esse alvo não oferece desvio progressivo de tráfego entre múltiplas réplicas.

## Decisão

Usar GitHub Actions com pipeline em estágios e implantação contínua sobre Docker Compose.

### Estágios

1. verificação;
2. testes;
3. construção da imagem;
4. publicação com etiqueta SHA e digest;
5. implantação em testes;
6. testes de fumaça;
7. aprovação para produção;
8. implantação contínua;
9. verificação;
10. rollback automático quando a verificação de saúde ou o teste de fumaça falha.

### Estratégia de implantação

- uma réplica da API;
- a imagem é baixada por digest, nunca por etiqueta mutável;
- o serviço da API é recriado por docker compose up -d --no-deps api;
- a verificação de saúde /health/ready precisa ficar positiva por até 150 s;
- a implantação em andamento é registrada em deploying-image antes de qualquer passo que possa falhar, inclusive o download da imagem;
- a versão implantada e saudável é registrada como pendente em pending-image;
- a promoção para current-image só ocorre após o teste de fumaça externo, por scripts/promote.sh;
- a versão anterior à promovida é preservada em previous-image;
- Nginx mantém a entrada pública e remove a réplica em caso de falha.

**Limite declarado:** a recriação da réplica pode produzir indisponibilidade breve enquanto o contêiner novo inicia. Estratégias de tráfego progressivo (rolling) ou blue/green dependem de um orquestrador com múltiplas réplicas e ficam registradas como evolução futura, não como capacidade entregue por este projeto.

### Rollback

- automático quando a verificação de saúde ou o teste de fumaça falha, e também quando o pipeline é cancelado depois da recriação do contêiner;
- executa scripts/rollback.sh, que escolhe o destino pela etapa registrada no host: current-image quando há deploying-image ou pending-image, e previous-image quando a versão problemática já foi promovida; após o sucesso, a versão restaurada é registrada em current-image e previous-image;
- manual pelo runbook quando métricas de erro ou latência sinalizam regressão sem falha de saúde;
- migrações no padrão expandir-contract, compatíveis com a versão anterior.

### Versionamento e artefato

- a imagem é construída uma única vez;
- a mesma imagem é promovida entre ambientes;
- o digest é a referência de versão em produção;
- a etiqueta SHA é mantida para rastreabilidade.
- o grupo de concorrência do pipeline cancela apenas execuções de pull_request; implantações em main não são canceladas.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| implantação manual | simples, mas lenta e pouco rastreável |
| blue/green comutação ampla | exige orquestrador e configuração de proxy mais complexa |
| rolling em orquestrador | atende disponibilidade contínua, porém exige infraestrutura fora do escopo |
| substituição da réplica com Compose | escolhida por ser coerente com o alvo de referência e verificável |

## Condições de promoção

- build e testes aprovados;
- imagem sem etiqueta mutável;
- testes de fumaça do ambiente de testes aprovados;
- aprovação manual no ambiente de produção;
- verificação de saúde da nova versão positiva;
- versão registrada em current-image.

## Consequências

### Positivas

- pipeline simples e reproduzível no alvo de referência;
- versão exata identificável por digest;
- rollback sem dependência de etiqueta mutável;
- estado da implantação auditável no host.

### Negativas

- possível indisponibilidade breve durante a recriação da réplica;
- rollback depende da integridade do arquivo de estado no host;
- não há tráfego progressivo nem coexistência de réplicas.

### Mitigações

- verificação de saúde antes de aceitar a versão;
- registro imediato da versão válida;
- preservação da versão anterior em previous-image;
- testes de fumaça externos ao contêiner;
- runbook para rollback manual em regressões de métricas.

## Observação

O arquivo .github/workflows/ci-cd.yml é um esqueleto funcional. A execução real depende do registro de imagens, credenciais de implantação e do ambiente de destino.

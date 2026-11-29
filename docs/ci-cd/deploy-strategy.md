# Estratégia de Implantação e Rollback

> **Status:** proposta  
> **Estratégia:** implantação contínua simples com substituição da réplica do Compose.

## Premissas do alvo

- host único com Docker Compose, Nginx, PostgreSQL e Redis;
- uma réplica da API;
- Nginx é a entrada pública;
- a versão em uso é identificada por digest;
- scripts de implantação versionados em scripts/deploy.sh, scripts/promote.sh e scripts/rollback.sh.

## Sequência de implantação

1. o CI constrói a imagem e a publica com a etiqueta SHA;
2. o job de implantação executa actions/checkout para obter os scripts versionados;
3. o script baixa a imagem por digest;
4. antes de qualquer passo que possa falhar, inclusive o download da imagem, o script registra a implantação em andamento em deploying-image;
5. o Docker Compose recria apenas o serviço api;
6. a verificação de saúde interna /health/ready é consultada por até 150 s;
7. com saúde positiva, a nova imagem é gravada como pendente em pending-image e o marcador deploying-image é removido, sem alterar a versão válida;
8. o teste de fumaça externo confirma a resposta pública;
9. somente após o teste de fumaça, scripts/promote.sh promove a versão: current-image passa a ser a nova imagem e a antiga é preservada em previous-image.

## Limite declarado

A recriação da réplica pode causar indisponibilidade breve enquanto o contêiner novo inicia. Tráfego progressivo (rolling) e blue/green exigem orquestrador com múltiplas réplicas, fora do Compose de referência; por isso não são afirmados como capacidade entregue.

## Critérios de sucesso

- verificação de saúde positiva;
- 5xx abaixo de 1%;
- p95 dentro do SLO;
- circuit breaker no estado FECHADO;
- ausência de duplicidade de reserva;
- backlog de eventos sem crescimento contínuo.

## Rollback automático

Condições:

- falha da verificação de saúde;
- falha do teste de fumaça;
- cancelamento do pipeline depois da recriação do contêiner.

As implantações em main não são canceladas pelo mecanismo de concorrência do GitHub Actions; apenas execuções de pull_request são canceláveis. O passo de rollback do pipeline trata falha e cancelamento, mas só é executado se a etapa de implantação tiver começado.

Ações:

1. interromper a promoção da versão com falha;
2. executar scripts/rollback.sh;
3. o script escolhe o destino conforme o estágio da implantação, sem depender de suposição sobre a ordem dos eventos:
   - se existe deploying-image, a implantação falhou antes de ficar pronta e o destino é current-image, última versão promovida;
   - se existe pending-image, a nova versão passou na verificação de saúde mas ainda não foi promovida, e o destino é current-image;
   - se não existe nenhum dos dois marcadores, a versão problemática já foi promovida e o destino é previous-image, versão anterior a ela;
4. a versão escolhida é baixada e o serviço api é recriado;
5. a verificação de saúde é repetida;
6. a versão pendente é descartada, para que não seja promovida;
7. current-image e previous-image passam a apontar para a versão restaurada, de modo que nenhum rollback automático selecione a versão com defeito;
8. o resultado é registrado no pipeline.

## Rollback manual

Usado quando a degradação não cruza o gatilho automático, mas o Product Owner e a equipe decidem reverter. O procedimento é o mesmo, com a opção de informar ROLLBACK_IMAGE para escolher outro digest.

## Estado da implantação

| Arquivo | Conteúdo |
|---|---|
| current-image | digest da última versão promovida e considerada válida |
| previous-image | digest da versão anterior à promovida |
| pending-image | digest da versão implantada que ainda não passou no teste de fumaça |
| deploying-image | digest da versão cuja implantação está em andamento, antes da promoção |

Local padrão: diretório de estado do usuário de implantação, configurável pela variável STATE_DIR. O rollback depende da integridade desse arquivo; por isso current-image só é sobrescrito na promoção, depois da verificação de saúde interna e do teste de fumaça externo.

## Migrações de banco

Estratégia expandir-contract:

1. versão nova adiciona coluna ou tabela compatível;
2. aplicação nova funciona com esquema anterior e novo;
3. após estabilização, leitura ou escrita usa a estrutura nova;
4. versão seguinte remove estrutura antiga.

Nenhuma migração destrutiva ocorre na mesma implantação da aplicação que depende dela.

## Compose local versus produção

O Docker Compose do projeto é o ambiente local de referência. A implantação contínua de produção pressupõe o mesmo host com credenciais e registro de imagens configurados. Diferenças de infraestrutura são registradas no incidente quando ocorrem.

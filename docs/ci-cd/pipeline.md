# Pipeline de CI/CD

> **Status:** esqueleto executável após configuração de segredos e ambiente  
> **Arquivo:** .github/workflows/ci-cd.yml  
> **Metas:** cobertura, janelas e tempos de execução são **valores-alvo** propostos.

## Objetivos

- impedir a integração de código que falha na verificação;
- publicar imagem imutável identificada pelo SHA;
- promover a mesma imagem entre ambientes;
- automatizar rollback quando a verificação pós-implantação falhar.

## Estágios

| Estágio | Ferramentas | Resultado exigido |
|---|---|---|
| Verificação | Node.js, npm, TypeScript em modo estrito | tipos sem erro |
| Testes | Jest ou Vitest, Testcontainers | testes unitários e de integração aprovados |
| Imagem | Docker Buildx | imagem com etiqueta SHA |
| Publicação | GitHub Container Registry | artefato imutável disponível |
| Testes de ambiente | Docker Compose, testes de fumaça | ambiente provisionado e rotas respondem |
| Produção | ambiente GitHub, SSH ou runner | promoção aprovada, versão registrada e verificação de saúde positiva |

Os comandos npm run typecheck e npm test -- --coverage executam o job verify e exigem o package.json e os scripts correspondentes, previstos no Entregável 3 — Back-end Avançado. A cobertura usa o provedor v8 (@vitest/coverage-v8) e o relatório é publicado como artefato do job. Não há etapa de lint: a checagem de estilo é substituída pela verificação de tipos em modo estrito do TypeScript, que é bloqueante.

## Regras de qualidade

- cobertura mínima inicial: 70% em domínio e aplicação, como meta de projeto;
- verificação de tipos em modo estrito é bloqueante, no lugar da análise de estilo;
- testes de contrato de evento são bloqueantes;
- teste de arquitetura de módulos é bloqueante;
- imagem não usa etiqueta flutuante (latest);
- a implantação usa o digest da imagem, nunca uma etiqueta mutável;
- dependências são instaladas com npm ci;
- cache do npm é usado apenas para acelerar a execução;
- nenhum segredo é impresso nos logs.

## Matriz de ambientes

| Ambiente | Finalidade | Promoção |
|---|---|---|
| solicitação de integração | validação de código | automática após todos os jobs |
| testes | integração e testes de fumaça | automática do ramo principal |
| produção | versão aprovada | manual após sucesso em testes |

## Segredos necessários

| Segredo | Uso |
|---|---|
| REGISTRY_USERNAME | autenticação no registro de imagens |
| REGISTRY_PASSWORD | autenticação no registro de imagens |
| DEPLOY_HOST | host de implantação |
| DEPLOY_USER | usuário de implantação |
| DEPLOY_SSH_KEY | acesso SSH |
| SSH_KNOWN_HOSTS | chave pública fixa do host de implantação |
| TEST_ENV_URL | URL do ambiente de testes |
| PRODUCTION_ENV_URL | URL de produção |

Os valores não são incluídos no repositório.

## Promoção

1. a imagem é construída uma vez;
2. a etiqueta SHA é propagada sem nova compilação;
3. o ambiente de testes recebe a etiqueta SHA;
4. testes de fumaça precisam passar;
5. produção exige aprovação;
6. os jobs de implantação executam actions/checkout para copiar os scripts versionados;
7. a imagem é baixada e implantada por digest;
8. a versão implantada fica pendente em pending-image até o teste de fumaça;
9. após o teste de fumaça, scripts/promote.sh registra a versão válida em current-image;
10. o rollback automático lê current-image e a reimplanta quando a verificação de saúde ou o teste de fumaça falha.

## Concorrência e cancelamento

O workflow usa um grupo de concorrência por referência do Git, com cancelamento automático apenas em execuções de pull_request. Implantações em main não são canceladas, para que a etapa de rollback automático permaneça válida. Quando o pipeline é cancelado depois da recriação do contêiner, o passo de rollback também é executado, pois a condição considera o cancelamento além da falha.

## Backup e restauração

O backup do PostgreSQL é executado por scripts/backup.sh, agendado no host por cron ou pelo agendador da infraestrutura, e verificado mensalmente. O procedimento completo, com metas de RPO e RTO, está em docs/ci-cd/backup.md.

## Ramos e solicitações de integração

- main: código pronto para promoção;
- feature/*: incremento de sprint;
- hotfix/*: correção urgente;
- ramos curtos, com solicitação de integração e revisão.

## Definição de Pronto do pipeline

- compilação e testes aprovados;
- imagem publicada com SHA;
- manifesto de implantação registra versão e resultado;
- testes de fumaça do ambiente de testes aprovados;
- promoção ou rollback observado em log de pipeline;
- Jira atualizado com a evidência.

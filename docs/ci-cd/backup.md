# Backup e Restauração do PostgreSQL

> **Status:** proposta  
> **Metas:** RPO ≤ 15 min e RTO ≤ 60 min, ambos **valores-alvo** de projeto.

## Objetivo

Garantir a recuperação do banco de dados, que é a fonte de verdade do AgendaPay. O cache Redis não é copiado porque é reconstruível; a outbox e as inboxes dos consumidores são protegidas pelo backup do PostgreSQL.

## Escopo dos dados

| Dado | Store | Protegida por backup |
|---|---|---|
| agendamentos, pagamentos, serviços, usuários | PostgreSQL | sim |
| outbox de eventos e inboxes de confirmação | PostgreSQL | sim |
| cache de leituras | Redis | não, é reconstruível |
| eventos em trânsito no Pub/Sub | Redis | não, são reconciliados pela outbox |

## Estratégia proposta

1. **Base física ou cópia pgBackRest**: executada diariamente pelo agente de backup;
2. **Arquivamento contínuo do WAL**: permite recuperação até um ponto no tempo;
3. **Dump lógico com pg_dump**: executado como camada independente, em formato customizado;
4. **Verificação mensal de restauração**: obrigatória para considerar o backup válido.

As retenções sugeridas — 14 diários, 8 semanais e 6 mensais — são **valores-alvo** de projeto.

## Procedimento automatizado

O script scripts/backup.sh executa o dump lógico a partir do contêiner do PostgreSQL, calcula a soma de verificação e aplica a política de retenção.

~~~text
backup/
  agendapay-AAAAMMDD-HHMM.dump
  agendapay-AAAAMMDD-HHMM.dump.sha256
  estado.json
~~~

## Regras de segurança

- o destino do backup fica fora do volume de dados da aplicação;
- acesso ao destino por credencial de menor privilégio;
- criptografia em repouso no destino;
- o backup nunca é exposto pela API;
- comandos de restauração exigem confirmação explícita do responsável.

## Procedimento de restauração

1. declarar o incidente e interromper a escrita na aplicação;
2. provisionar uma instância PostgreSQL vazia com a mesma versão;
3. restaurar a base de backup ou o dump lógico escolhido;
4. reproduzir o WAL até o ponto no tempo imediatamente anterior à falha;
5. validar versão do esquema, migrações aplicadas e contagens por tabela;
6. verificar a integridade referencial e a ausência de reservas sobrepostas;
7. iniciar a API em modo somente leitura;
8. executar a reconciliação da outbox com as inboxes dos consumidores;
9. liberar o tráfego de escrita;
10. confirmar o estado do agendamento e do pagamento de amostras.

## Verificação e evidências

| Item | Valor-alvo |
|---|---:|
| teste de restauração | 1 por mês |
| retenção mínima de dumps | 14 dias |
| tempo máximo de restauração (RTO) | 60 min |
| perda máxima de dados (RPO) | 15 min |

Cada teste gera um registro com data, duração, tamanho do backup, comandos executados e resultado das validações. Resultados de execução reais devem ser anexados quando existirem; enquanto isso, o documento declara apenas metas.

## Alertas

- falha do job de backup;
- ausência de dump nas últimas 24 horas;
- soma de verificação divergente;
- crescimento do volume de backup acima do previsto;
- teste de restauração vencido.

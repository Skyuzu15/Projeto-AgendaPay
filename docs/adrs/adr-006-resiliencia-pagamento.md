# ADR-006 — Resiliência da Integração com Pagamento

- **Status:** aceito como proposta;
- **Data:** 2026-11-16;
- **Decisores:** equipe do projeto.

## Contexto

A criação de um agendamento depende da confirmação do gateway de pagamento. Falhas de rede, lentidão, respostas ambíguas e recusas legítimas precisam ser tratadas sem cobrar duas vezes.

## Decisão

Implementar uma política explícita de timeout, retry e circuit breaker para o gateway simulado. Os tempos, contagens e percentuais citados são **valores-alvo** de projeto.

### Timeout

- timeout por tentativa da chamada externa: 500 ms;
- orçamento máximo da operação de pagamento: 2.000 ms;
- verificação do orçamento: 3 × 500 ms + 300 ms de espera = 1.800 ms, dentro do limite de 2.000 ms;
- timeout separado para conexão e leitura;
- cancelamento do contexto HTTP ao atingir o limite.

Os tempos são **valores-alvo** de projeto; o gateway simulado deve respeitar o orçamento de 2 s para responder em tempo compatível.

### Retry

- até três tentativas totais para falha transitória;
- espera exponencial com jitter;
- retry somente em timeout, erro de conexão ou resposta 5xx;
- não repetir recusa de negócio ou requisição sem idempotency key;
- cada tentativa registra attempt, duração e resultado.

### Circuit breaker

- janela móvel de 20 chamadas ou 30 segundos;
- abre quando a taxa de falha excede 50%;
- permanece aberto por 30 segundos;
- entra em half-open para três chamadas de teste;
- fecha após chamadas bem-sucedidas consecutivas.

### Idempotência

- a API envia uma chave de idempotência ao gateway;
- o gateway simulado registra a chave e retorna o mesmo resultado quando a chave se repete;
- Pagamentos mantém estado intermediário antes de chamar o provedor;
- eventos duplicados são ignorados pelo eventId.

### Resposta de fallback

Quando o circuito estiver aberto, a API retorna erro temporário estável:

~~~json
{
  "error": {
    "code": "PAYMENT_PROVIDER_UNAVAILABLE",
    "message": "O serviço de pagamento está temporariamente indisponível.",
    "details": { "retryable": true },
    "correlationId": "uuid"
  }
}
~~~

O agendamento permanece em estado pendente ou é marcado como falha retryable conforme a política do caso de uso, sem falsa confirmação.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| retry infinito | pode amplificar falha e exceder orçamento |
| espera fixa | rajadas podem sincronizar novas tentativas |
| nenhuma proteção | timeout e falha em cascata ficam sem contenção |
| fila durável externa | mais robusta, porém fora do escopo de Redis Pub/Sub |

## Consequências

- maior resiliência diante de falhas transitórias;
- respostas mais rápidas quando o provedor está indisponível;
- necessidade de métricas do circuito e teste de falha;
- estado intermediário explícito no módulo de Pagamentos.

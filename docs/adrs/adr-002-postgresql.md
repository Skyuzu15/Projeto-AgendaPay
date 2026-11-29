# ADR-002 — PostgreSQL como Banco de Dados

- **Status:** aceito como proposta;
- **Data:** 2026-11-16;
- **Decisores:** equipe do projeto.

## Contexto

O sistema precisa preservar a consistência de reservas, evitar conflitos de horário, relacionar pagamentos a agendamentos e oferecer filtros por profissional, período, estado e serviço.

## Decisão

Usar PostgreSQL como sistema gerenciador de banco de dados relacional e fonte de verdade.

### Organização

- uma instância para o monólito modular;
- esquemas separados por contexto;
- UUID como identificador;
- timestamptz em UTC;
- dinheiro em inteiro de centavos;
- restrições de integridade no banco;
- transações nos repositórios e casos de uso.

### Decisões específicas

1. Agendamentos usam intervalo de tempo e restrição de exclusão para impedir sobreposição do mesmo profissional.
2. O preço é capturado no agendamento como fotografia imutável (snapshot).
3. Referências entre contextos usam UUID; a exceção consciente é a chave estrangeira de `pagamentos.pagamentos` para `agendamento.appointments`, que preserva a integridade referencial da cobrança, com decisão e trade-off registrados no ADR-001.
4. Consultas frequentes usam índices compostos definidos pelo plano de consulta.
5. JSONB será usado apenas quando o formato evolui sem justificar uma tabela relacional.

## Alternativas consideradas

| Alternativa | Avaliação |
|---|---|
| MySQL | viável, mas PostgreSQL oferece recursos mais adequados para intervalos, JSONB e extensibilidade |
| MongoDB | Rejeitada: consistência e filtros relacionais são centrais |
| Banco por módulo | rejeitada no escopo inicial por custo operacional |
| Redis como banco principal | rejeitada: não garante integridade transacional |

## Consequências

### Positivas

- integridade transacional ACID;
- proteção de concorrência no banco;
- consultas relacionais e agregações;
- menor número de stores de dados;
- maturidade de ferramentas de migração e observabilidade.

### Negativas

- esquema precisa de migrações controladas;
- é possível criar índices com custo de escrita;
- escala horizontal exige particionamento ou réplicas no futuro.

## Evolução

Migrações seguem estratégia expandir-contract: primeiro adiciona estrutura compatível, depois implanta código e, por último, remove estrutura antiga. O rollback de aplicação não depende de rollback destrutivo de banco.

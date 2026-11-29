# ADR-001 — Monólito Modular versus Monólito Simples e Microsserviços

- **Status:** aceito como proposta;
- **Data:** 2026-11-16;
- **Decisores:** equipe do projeto;
- **Escopo:** estilo arquitetural principal.

## Contexto

O AgendaPay possui cinco contextos de domínio, exige integração assíncrona entre eles e será avaliado como projeto acadêmico. A equipe precisa demonstrar separação conceitual, testabilidade, entrega contínua e operação simples por Docker Compose.

## Decisão

Adotar um **monólito modular (modulith)**: uma única aplicação e processo de implantação, dividida internamente em módulos por Bounded Context.

Cada módulo possui:

- domínio;
- camada de aplicação;
- adaptadores de infraestrutura;
- controllers e DTOs;
- tabelas próprias em schemas PostgreSQL;
- interface pública;
- testes próprios.

Comunicação interna:

- interface pública para consulta síncrona de dados de referência;
- eventos de domínio por Redis Pub/Sub para fatos de negócio;
- proibição de importação de repositórios internos de outro módulo.

## Acesso direto ao banco entre contextos — decisão consciente

### Contexto

No monólito modular adotado, o módulo de Pagamentos precisa do valor e do cliente do agendamento para criar a tentativa de pagamento. A implementação atual faz essa leitura de forma síncrona na tabela `agendamento.appointments`, e o schema `pagamentos` declara chave estrangeira para `agendamento.appointments`. Isso viola a leitura estrita de *modularity enforced by the compiler*, em que cada módulo só conversa com outros por interface pública e eventos.

### Decisão

Manter o acesso direto ao banco entre contextos como **decisão consciente** do monólito modular com banco único, e não como esquecimento de desenho. O estado é explícito:

- cada contexto mantém a propriedade exclusiva das suas tabelas e schemas (`usuarios`, `catalogo`, `agendamento`, `pagamentos`, `notificacoes`);
- o módulo de Pagamentos não importa repositório, serviço ou pasta interna do módulo de Agendamento: a leitura é feita por consulta SQL própria, contra a tabela do outro contexto;
- a chave estrangeira garante integridade referencial no banco, impedindo pagamento sem agendamento;
- a regra continua valendo: nenhum módulo altera dados de outro contexto; o acesso é somente de leitura, restrito a dados de referência já válidos.

### Alternativas consideradas

- **Projeção local de agendamento**: o Agendamento publica uma projeção (`agendamento_id`, `valor_centavos`, `cliente_id`) consumida por Pagamentos. **Prós:** elimina o acesso direto e a chave estrangeira, e prepares a extração do módulo. **Contras:** exige consistência eventual no dado que origina a cobrança e um mecanismo de reprocessamento.
- **Consulta pela interface pública do módulo de Agendamento**: chamada em processo à interface do módulo, que devolve o valor vigente. **Prós:** mantém o encapsulamento sem depender de evento. **Contras:** acopla Pagamentos à disponibilidade do módulo de Agendamento no mesmo processo e reintroduz sincronismo entre contextos.
- **Microsserviços com contratos assíncronos**: **prós:** isolamento máximo. **Contras:** custo operacional incompatível com o escopo acadêmico e com a decisão de ADR-001.

### Consequências

- **Positivas:** simplicidade de implementação, integridade referencial garantida pelo banco, menos uma ida ao event bus no caminho crítico da cobrança e ausência de estado duplicado.
- **Negativas:** acoplamento de schema entre dois contextos, dependência da leitura direta para o valor do agendamento e aumento do esforço de extração futura para serviços separados.

### Evolução futura

A evolução prevista, caso o projeto seja levado adiante, é substituir a leitura direta por **uma projeção local mantida por evento** ou **por uma consulta à interface pública do módulo de Agendamento**, removendo em seguida a chave estrangeira entre os schemas. O registro fica aqui para que o desvio seja conhecido, medido e datado, e não descoberto por um incidente.

## Alternativas consideradas

### Monólito em camadas horizontais

- **Prós:** menor estrutura inicial;
- **contras:** regras espalhadas, dependências amplas e contextos difíceis de testar;
- **motivo da rejeição:** não evidencia os Bounded Contexts exigidos na rubrica.

### Microsserviços

- **Prós:** implantação e escala independentes;
- **contras:** comunicação distribuída, observabilidade e operação mais complexas;
- **motivo da rejeição:** escopo acadêmico não justifica o custo operacional.

### Monólito modular

- **Prós:** isolamento de domínio, transação local simples, implantação única e evolução modular;
- **contras:** disciplina de limites de contexto e possibilidade de acoplamento indevido;
- **motivo da escolha:** melhor relação entre demonstração arquitetural e viabilidade.

## Consequências

### Positivas

- uma única imagem e pipeline;
- transações locais simples;
- testes de integração mais rápidos;
- possibilidade real de extrair módulo posteriormente;
- estrutura alinhada ao Context Map.

### Negativas

- desenvolvedores podem ignorar limites de contexto se não houver lint arquitetural;
- falhas no processo afetam todos os módulos;
- escala é inicialmente do processo completo.

## Medidas de conformidade

- regra de importação proibida entre pastas internas de módulos;
- testes de arquitetura com dependency-cruiser ou ferramenta equivalente;
- esquemas separados;
- contratos de evento versionados;
- code review obrigatório em mudanças de interface pública.

## Consequência para operação

Uma nova versão substitui a imagem inteira. A estratégia de implantação contínua e rollback é descrita no ADR-005.

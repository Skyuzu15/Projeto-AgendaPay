-- Esquema inicial do AgendaPay.
-- Cada contexto de dominio usa um schema proprio; outbox e inbox sao
-- tabelas tecnicas compartilhadas pelo nucleo de infraestrutura.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE SCHEMA IF NOT EXISTS usuarios;
CREATE SCHEMA IF NOT EXISTS catalogo;
CREATE SCHEMA IF NOT EXISTS agendamento;
CREATE SCHEMA IF NOT EXISTS pagamentos;
CREATE SCHEMA IF NOT EXISTS notificacoes;
CREATE SCHEMA IF NOT EXISTS outbox;
CREATE SCHEMA IF NOT EXISTS inbox;

-- Contexto: Usuarios e Profissionais
CREATE TABLE IF NOT EXISTS usuarios.usuarios (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nome text NOT NULL,
    email text NOT NULL UNIQUE,
    senha_hash text NOT NULL,
    papel text NOT NULL CHECK (papel IN ('CLIENT', 'PROFESSIONAL', 'ADMIN')),
    criado_em timestamptz NOT NULL DEFAULT now(),
    atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS usuarios.profissionais (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id uuid NOT NULL REFERENCES usuarios.usuarios (id) ON DELETE CASCADE,
    especialidade text NOT NULL,
    descricao text,
    valor_hora_centavos integer NOT NULL CHECK (valor_hora_centavos >= 0),
    criado_em timestamptz NOT NULL DEFAULT now(),
    atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS usuarios_profissionais_usuario_idx
    ON usuarios.profissionais (usuario_id);

-- Contexto: Catalogo de Servicos
CREATE TABLE IF NOT EXISTS catalogo.servicos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    profissional_id uuid NOT NULL REFERENCES usuarios.profissionais (id) ON DELETE CASCADE,
    nome text NOT NULL,
    descricao text,
    preco_centavos integer NOT NULL CHECK (preco_centavos >= 0),
    duracao_minutos integer NOT NULL CHECK (duracao_minutos BETWEEN 15 AND 480),
    ativo boolean NOT NULL DEFAULT true,
    criado_em timestamptz NOT NULL DEFAULT now(),
    atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS catalogo_servicos_profissional_idx
    ON catalogo.servicos (profissional_id);

CREATE INDEX IF NOT EXISTS catalogo_servicos_ativo_idx
    ON catalogo.servicos (ativo);

-- Projecao publica de leitura usada por outros contextos.
CREATE OR REPLACE VIEW catalogo.v_servicos_publicados AS
SELECT id, profissional_id, nome, preco_centavos, duracao_minutos, ativo
FROM catalogo.servicos;

-- Contexto: Agendamento
CREATE TABLE IF NOT EXISTS agendamento.horarios_trabalho (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    profissional_id uuid NOT NULL REFERENCES usuarios.profissionais (id) ON DELETE CASCADE,
    dia_semana smallint NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
    inicio_minuto smallint NOT NULL CHECK (inicio_minuto BETWEEN 0 AND 1439),
    fim_minuto smallint NOT NULL CHECK (fim_minuto BETWEEN 1 AND 1440),
    duracao_padrao_minutos smallint NOT NULL DEFAULT 30 CHECK (duracao_padrao_minutos BETWEEN 15 AND 480),
    criado_em timestamptz NOT NULL DEFAULT now(),
    UNIQUE (profissional_id, dia_semana, inicio_minuto),
    CHECK (fim_minuto > inicio_minuto)
);

CREATE TABLE IF NOT EXISTS agendamento.appointments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    servico_id uuid NOT NULL REFERENCES catalogo.servicos (id),
    profissional_id uuid NOT NULL REFERENCES usuarios.profissionais (id),
    cliente_id uuid NOT NULL REFERENCES usuarios.usuarios (id),
    inicio timestamptz NOT NULL,
    fim timestamptz NOT NULL,
    periodo tstzrange GENERATED ALWAYS AS (tstzrange(inicio, fim, '[)')) STORED,
    valor_centavos integer NOT NULL CHECK (valor_centavos >= 0),
    status text NOT NULL CHECK (status IN ('AGUARDANDO_PAGAMENTO', 'CONFIRMADO', 'CANCELADO', 'EXPIRADO', 'FALHO')),
    criado_em timestamptz NOT NULL DEFAULT now(),
    atualizado_em timestamptz NOT NULL DEFAULT now(),
    cancelado_em timestamptz,
    motivo_cancelamento text,
    CHECK (fim > inicio)
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'appointments_sem_conflito'
    ) THEN
        ALTER TABLE agendamento.appointments
            ADD CONSTRAINT appointments_sem_conflito
            EXCLUDE USING gist (
                profissional_id WITH =,
                periodo WITH &&
            )
            WHERE (status IN ('AGUARDANDO_PAGAMENTO', 'CONFIRMADO'));
    END IF;
END
$$;

CREATE INDEX IF NOT EXISTS agendamento_appointments_cliente_idx
    ON agendamento.appointments (cliente_id, inicio DESC);

CREATE INDEX IF NOT EXISTS agendamento_appointments_profissional_idx
    ON agendamento.appointments (profissional_id, inicio DESC);

CREATE TABLE IF NOT EXISTS agendamento.idempotencia (
    cliente_id uuid NOT NULL REFERENCES usuarios.usuarios (id),
    chave text NOT NULL,
    hash_requisicao text NOT NULL,
    agendamento_id uuid NOT NULL REFERENCES agendamento.appointments (id),
    criado_em timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (cliente_id, chave)
);

-- Contexto: Pagamentos
CREATE TABLE IF NOT EXISTS pagamentos.pagamentos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    agendamento_id uuid NOT NULL REFERENCES agendamento.appointments (id),
    usuario_id uuid NOT NULL REFERENCES usuarios.usuarios (id),
    valor_centavos integer NOT NULL CHECK (valor_centavos >= 0),
    moeda text NOT NULL DEFAULT 'BRL',
    metodo text NOT NULL,
    status text NOT NULL CHECK (status IN ('PENDENTE', 'PROCESSANDO', 'CONFIRMADO', 'FALHOU', 'REEMBOLSADO')),
    tentativas integer NOT NULL DEFAULT 0,
    gateway_referencia text,
    criado_em timestamptz NOT NULL DEFAULT now(),
    atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS pagamentos_unico_ativo_idx
    ON pagamentos.pagamentos (agendamento_id)
    WHERE status IN ('PENDENTE', 'PROCESSANDO', 'CONFIRMADO');

CREATE INDEX IF NOT EXISTS pagamentos_usuario_idx
    ON pagamentos.pagamentos (usuario_id, criado_em DESC);

CREATE TABLE IF NOT EXISTS pagamentos.idempotencia (
    usuario_id uuid NOT NULL REFERENCES usuarios.usuarios (id),
    chave text NOT NULL,
    hash_requisicao text NOT NULL,
    pagamento_id uuid NOT NULL REFERENCES pagamentos.pagamentos (id),
    criado_em timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (usuario_id, chave)
);

-- Contexto: Notificacoes
CREATE TABLE IF NOT EXISTS notificacoes.notificacoes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id uuid NOT NULL REFERENCES usuarios.usuarios (id),
    tipo text NOT NULL,
    canal text NOT NULL,
    titulo text NOT NULL,
    corpo text NOT NULL,
    status text NOT NULL DEFAULT 'PENDENTE' CHECK (status IN ('PENDENTE', 'ENVIADA', 'LIDA', 'FALHOU')),
    lida_em timestamptz,
    criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notificacoes_usuario_idx
    ON notificacoes.notificacoes (usuario_id, criado_em DESC);

-- Nucleo tecnico: outbox transacional
CREATE TABLE IF NOT EXISTS outbox.events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id uuid NOT NULL UNIQUE,
    event_type text NOT NULL,
    aggregate_type text NOT NULL,
    aggregate_id uuid NOT NULL,
    payload jsonb NOT NULL,
    correlation_id text NOT NULL,
    occurred_at timestamptz NOT NULL,
    published_at timestamptz,
    confirmed_at timestamptz,
    publish_attempts integer NOT NULL DEFAULT 0,
    last_error text,
    criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS outbox_events_pendentes_idx
    ON outbox.events (occurred_at) WHERE published_at IS NULL;

CREATE INDEX IF NOT EXISTS outbox_events_sem_confirmacao_idx
    ON outbox.events (published_at) WHERE confirmed_at IS NULL AND published_at IS NOT NULL;

-- Nucleo tecnico: inbox de confirmacao de consumo
CREATE TABLE IF NOT EXISTS inbox.consumidores (
    consumidor text NOT NULL,
    event_id uuid NOT NULL,
    event_type text NOT NULL,
    outcome text NOT NULL CHECK (outcome IN ('processado', 'duplicado', 'erro')),
    detalhe text,
    processed_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (consumidor, event_id)
);

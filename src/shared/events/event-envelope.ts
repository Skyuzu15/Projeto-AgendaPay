import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { isCanonicalEventName, type EventName } from './event-names.js';

export interface EventEnvelope<TPayload = Record<string, unknown>> {
  eventId: string;
  occurredAt: string;
  schemaVersion: 1;
  correlationId: string;
  type: EventName;
  aggregate: {
    id: string;
    type: string;
  };
  payload: TPayload;
}

export interface BuildEnvelopeInput<TPayload> {
  type: EventName;
  aggregateId: string;
  aggregateType: string;
  correlationId: string;
  payload: TPayload;
  eventId?: string;
  occurredAt?: string;
}

export function buildEnvelope<TPayload>(
  input: BuildEnvelopeInput<TPayload>
): EventEnvelope<TPayload> {
  return {
    eventId: input.eventId ?? randomUUID(),
    occurredAt: input.occurredAt ?? new Date().toISOString(),
    schemaVersion: 1,
    correlationId: input.correlationId,
    type: input.type,
    aggregate: {
      id: input.aggregateId,
      type: input.aggregateType
    },
    payload: input.payload
  };
}

const envelopeSchema = z.object({
  eventId: z.string().min(1),
  occurredAt: z.string().min(1),
  schemaVersion: z.literal(1),
  correlationId: z.string().min(1),
  type: z.string().refine(isCanonicalEventName, {
    message: 'tipo de evento fora do catálogo canônico'
  }),
  aggregate: z.object({
    id: z.string().min(1),
    type: z.string().min(1)
  }),
  payload: z.record(z.unknown())
});

export function parseEnvelope(bruto: string): EventEnvelope | null {
  let convertido: unknown;
  try {
    convertido = JSON.parse(bruto);
  } catch {
    return null;
  }
  const resultado = envelopeSchema.safeParse(convertido);
  if (!resultado.success) {
    return null;
  }
  return resultado.data as EventEnvelope;
}

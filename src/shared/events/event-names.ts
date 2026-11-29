export const EVENT_NAMES = {
  AGENDAMENTO_CRIADO: 'agendamento.criado',
  AGENDAMENTO_CANCELADO: 'agendamento.cancelado',
  PAGAMENTO_CONFIRMADO: 'pagamento.confirmado',
  PAGAMENTO_FALHOU: 'pagamento.falhou',
  PAGAMENTO_REEMBOLSADO: 'pagamento.reembolsado'
} as const;

export type EventName = (typeof EVENT_NAMES)[keyof typeof EVENT_NAMES];

export const CANONICAL_EVENT_NAMES: readonly EventName[] =
  Object.values(EVENT_NAMES);

export function isCanonicalEventName(value: string): value is EventName {
  return (CANONICAL_EVENT_NAMES as readonly string[]).includes(value);
}

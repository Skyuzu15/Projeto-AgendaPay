import { describe, expect, it } from 'vitest';
import { Agendamento } from '../../src/modules/agendamento/domain/agendamento.js';

function novoAgendamento() {
  return Agendamento.criar({
    id: 'agendamento-1',
    servicoId: 'servico-1',
    profissionalId: 'profissional-1',
    clienteId: 'cliente-1',
    inicio: new Date('2026-03-10T13:00:00.000Z'),
    fim: new Date('2026-03-10T14:00:00.000Z'),
    valorCentavos: 12000
  });
}

describe('Agendamento', () => {
  it('nace aguardando pagamento', () => {
    expect(novoAgendamento().status).toBe('AGUARDANDO_PAGAMENTO');
  });

  it('confirma o pagamento somente quando esta aguardando', () => {
    const agendamento = novoAgendamento();
    expect(agendamento.confirmarPagamento().alterado).toBe(true);
    expect(agendamento.status).toBe('CONFIRMADO');

    const segunda = agendamento.confirmarPagamento();
    expect(segunda.alterado).toBe(false);
    expect(agendamento.status).toBe('CONFIRMADO');
  });

  it('nao permite cancelar um agendamento ja cancelado', () => {
    const agendamento = novoAgendamento();
    expect(agendamento.cancelar('cliente desistiu').alterado).toBe(true);
    expect(agendamento.status).toBe('CANCELADO');

    const segunda = agendamento.cancelar('nova tentativa');
    expect(segunda.alterado).toBe(false);
  });

  it('recusa intervalo de tempo invalido', () => {
    expect(() =>
      Agendamento.criar({
        id: 'agendamento-2',
        servicoId: 'servico-1',
        profissionalId: 'profissional-1',
        clienteId: 'cliente-1',
        inicio: new Date('2026-03-10T14:00:00.000Z'),
        fim: new Date('2026-03-10T13:00:00.000Z'),
        valorCentavos: 100
      })
    ).toThrow();
  });
});

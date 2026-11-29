export type StatusAgendamento =
  | 'AGUARDANDO_PAGAMENTO'
  | 'CONFIRMADO'
  | 'CANCELADO'
  | 'EXPIRADO'
  | 'FALHO';

export interface AgendamentoProps {
  id: string;
  servicoId: string;
  profissionalId: string;
  clienteId: string;
  inicio: Date;
  fim: Date;
  valorCentavos: number;
  status: StatusAgendamento;
  criadoEm: Date;
  canceladoEm?: Date | null;
  motivoCancelamento?: string | null;
}

export interface ResultadoTransicao {
  alterado: boolean;
  motivo?: string;
}

const STATUS_FINAIS: StatusAgendamento[] = ['CANCELADO', 'EXPIRADO', 'FALHO'];

export class Agendamento {
  private constructor(private props: AgendamentoProps) {}

  static criar(dados: {
    id: string;
    servicoId: string;
    profissionalId: string;
    clienteId: string;
    inicio: Date;
    fim: Date;
    valorCentavos: number;
  }): Agendamento {
    if (dados.fim <= dados.inicio) {
      throw new Error('Intervalo de tempo inválido');
    }
    if (dados.valorCentavos < 0) {
      throw new Error('Valor inválido');
    }
    return new Agendamento({
      ...dados,
      status: 'AGUARDANDO_PAGAMENTO',
      criadoEm: new Date()
    });
  }

  static restaurar(props: AgendamentoProps): Agendamento {
    return new Agendamento(props);
  }

  get id(): string {
    return this.props.id;
  }

  get status(): StatusAgendamento {
    return this.props.status;
  }

  get inicio(): Date {
    return this.props.inicio;
  }

  get fim(): Date {
    return this.props.fim;
  }

  get valorCentavos(): number {
    return this.props.valorCentavos;
  }

  get clienteId(): string {
    return this.props.clienteId;
  }

  get profissionalId(): string {
    return this.props.profissionalId;
  }

  get servicoId(): string {
    return this.props.servicoId;
  }

  confirmarPagamento(): ResultadoTransicao {
    if (this.props.status !== 'AGUARDANDO_PAGAMENTO') {
      return {
        alterado: false,
        motivo: 'Agendamento não está aguardando pagamento'
      };
    }
    this.props = { ...this.props, status: 'CONFIRMADO' };
    return { alterado: true };
  }

  cancelar(motivo: string): ResultadoTransicao {
    if (STATUS_FINAIS.includes(this.props.status)) {
      return {
        alterado: false,
        motivo: 'Agendamento em estado final não pode ser cancelado'
      };
    }
    this.props = {
      ...this.props,
      status: 'CANCELADO',
      canceladoEm: new Date(),
      motivoCancelamento: motivo
    };
    return { alterado: true };
  }

  expirar(): ResultadoTransicao {
    if (this.props.status !== 'AGUARDANDO_PAGAMENTO') {
      return { alterado: false, motivo: 'Agendamento não expira neste estado' };
    }
    this.props = { ...this.props, status: 'EXPIRADO' };
    return { alterado: true };
  }

  toSnapshot(): AgendamentoProps {
    return { ...this.props };
  }
}

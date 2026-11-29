export type StatusPagamento =
  | 'PENDENTE'
  | 'PROCESSANDO'
  | 'CONFIRMADO'
  | 'FALHOU'
  | 'REEMBOLSADO';

export interface PagamentoProps {
  id: string;
  agendamentoId: string;
  usuarioId: string;
  valorCentavos: number;
  moeda: string;
  metodo: string;
  status: StatusPagamento;
  tentativas: number;
  gatewayReferencia: string | null;
  criadoEm: Date;
  atualizadoEm: Date;
}

export class Pagamento {
  private constructor(private props: PagamentoProps) {}

  static criar(dados: {
    id: string;
    agendamentoId: string;
    usuarioId: string;
    valorCentavos: number;
    metodo: string;
  }): Pagamento {
    return new Pagamento({
      ...dados,
      moeda: 'BRL',
      status: 'PENDENTE',
      tentativas: 0,
      gatewayReferencia: null,
      criadoEm: new Date(),
      atualizadoEm: new Date()
    });
  }

  static restaurar(props: PagamentoProps): Pagamento {
    return new Pagamento(props);
  }

  get id(): string {
    return this.props.id;
  }

  get status(): StatusPagamento {
    return this.props.status;
  }

  get agendamentoId(): string {
    return this.props.agendamentoId;
  }

  get valorCentavos(): number {
    return this.props.valorCentavos;
  }

  get usuarioId(): string {
    return this.props.usuarioId;
  }

  get tentativas(): number {
    return this.props.tentativas;
  }

  get gatewayReferencia(): string | null {
    return this.props.gatewayReferencia;
  }

  iniciarProcessamento(): void {
    this.props = {
      ...this.props,
      status: 'PROCESSANDO',
      tentativas: this.props.tentativas + 1,
      atualizadoEm: new Date()
    };
  }

  confirmar(referencia: string): void {
    this.props = {
      ...this.props,
      status: 'CONFIRMADO',
      gatewayReferencia: referencia,
      atualizadoEm: new Date()
    };
  }

  falhar(): void {
    this.props = { ...this.props, status: 'FALHOU', atualizadoEm: new Date() };
  }

  reembolsar(): void {
    this.props = { ...this.props, status: 'REEMBOLSADO', atualizadoEm: new Date() };
  }

  toSnapshot(): PagamentoProps {
    return { ...this.props };
  }
}

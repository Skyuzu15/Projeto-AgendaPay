export type StatusNotificacao = 'PENDENTE' | 'LIDA';
export type TipoNotificacao = string;
export type CanalNotificacao = string;

export interface NotificacaoProps {
  id: string;
  usuarioId: string;
  tipo: TipoNotificacao;
  canal: CanalNotificacao;
  titulo: string;
  corpo: string;
  status: StatusNotificacao;
  lidaEm: Date | null;
  criadoEm: Date;
}

export class Notificacao {
  private constructor(private props: NotificacaoProps) {}

  static criar(dados: {
    id: string;
    usuarioId: string;
    tipo: TipoNotificacao;
    canal: CanalNotificacao;
    titulo: string;
    corpo: string;
    status?: StatusNotificacao;
    lidaEm?: Date | null;
    criadoEm?: Date;
  }): Notificacao {
    return new Notificacao({
      id: dados.id,
      usuarioId: dados.usuarioId,
      tipo: dados.tipo,
      canal: dados.canal,
      titulo: dados.titulo,
      corpo: dados.corpo,
      status: dados.status ?? 'PENDENTE',
      lidaEm: dados.lidaEm ?? null,
      criadoEm: dados.criadoEm ?? new Date()
    });
  }

  static restaurar(props: NotificacaoProps): Notificacao {
    return new Notificacao({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get usuarioId(): string {
    return this.props.usuarioId;
  }

  get tipo(): TipoNotificacao {
    return this.props.tipo;
  }

  get canal(): CanalNotificacao {
    return this.props.canal;
  }

  get titulo(): string {
    return this.props.titulo;
  }

  get corpo(): string {
    return this.props.corpo;
  }

  get status(): StatusNotificacao {
    return this.props.status;
  }

  get lidaEm(): Date | null {
    return this.props.lidaEm;
  }

  get criadoEm(): Date {
    return this.props.criadoEm;
  }

  marcarComoLida(em: Date = new Date()): void {
    this.props = {
      ...this.props,
      status: 'LIDA',
      lidaEm: this.props.lidaEm ?? em
    };
  }

  toSnapshot(): NotificacaoProps {
    return { ...this.props };
  }
}

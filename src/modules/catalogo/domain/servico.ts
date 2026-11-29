import { ConflitoDeRegraError } from '../../../shared/errors/concrete-errors.js';

export interface ServicoProps {
  id: string;
  profissionalId: string;
  nome: string;
  descricao: string;
  precoCentavos: number;
  duracaoMinutos: number;
  ativo: boolean;
  criadoEm: Date;
  atualizadoEm: Date;
}

export class Servico {
  private constructor(private props: ServicoProps) {}

  static criar(dados: {
    id: string;
    profissionalId: string;
    nome: string;
    descricao: string;
    precoCentavos: number;
    duracaoMinutos: number;
    ativo?: boolean;
  }): Servico {
    if (dados.precoCentavos < 0) {
      throw new ConflitoDeRegraError('preço do serviço não pode ser negativo');
    }
    if (dados.duracaoMinutos <= 0) {
      throw new ConflitoDeRegraError('duração do serviço deve ser positiva');
    }
    const agora = new Date();
    return new Servico({
      id: dados.id,
      profissionalId: dados.profissionalId,
      nome: dados.nome.trim(),
      descricao: dados.descricao.trim(),
      precoCentavos: dados.precoCentavos,
      duracaoMinutos: dados.duracaoMinutos,
      ativo: dados.ativo ?? true,
      criadoEm: agora,
      atualizadoEm: agora
    });
  }

  static restaurar(props: ServicoProps): Servico {
    return new Servico({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get profissionalId(): string {
    return this.props.profissionalId;
  }

  get nome(): string {
    return this.props.nome;
  }

  get descricao(): string {
    return this.props.descricao;
  }

  get precoCentavos(): number {
    return this.props.precoCentavos;
  }

  get duracaoMinutos(): number {
    return this.props.duracaoMinutos;
  }

  get ativo(): boolean {
    return this.props.ativo;
  }

  get criadoEm(): Date {
    return this.props.criadoEm;
  }

  get atualizadoEm(): Date {
    return this.props.atualizadoEm;
  }

  desativar(): void {
    this.props = { ...this.props, ativo: false, atualizadoEm: new Date() };
  }

  toSnapshot(): ServicoProps {
    return { ...this.props };
  }
}

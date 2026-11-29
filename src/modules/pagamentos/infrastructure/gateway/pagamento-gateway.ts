export interface DadosAutorizacao {
  referencia: string;
  valorCentavos: number;
  moeda: string;
  metodo: string;
}

export interface RespostaGateway {
  aprovado: boolean;
  codigoAutorizacao: string | null;
  motivo: string | null;
}

export interface PagamentoGateway {
  autorizar(dados: DadosAutorizacao): Promise<RespostaGateway>;
}

export interface GatewaySimuladoOptions {
  latenciaMs?: number;
  taxaRecusa?: number;
  /** Valor em centavos usado para forçar recusa, util em testes. */
  valorRecusado?: number;
}

/**
 * Adaptador simulado do gateway. Nao ha integracao externa real no projeto:
 * a decisao e deterministica e configuravel, e nenhuma informacao de cartao
 * e recebida ou registrada.
 */
export class GatewaySimulado implements PagamentoGateway {
  private readonly latenciaMs: number;
  private readonly taxaRecusa: number;
  private readonly valorRecusado?: number;

  constructor(opcoes: GatewaySimuladoOptions = {}) {
    this.latenciaMs = opcoes.latenciaMs ?? 40;
    this.taxaRecusa = opcoes.taxaRecusa ?? 0.05;
    this.valorRecusado = opcoes.valorRecusado;
  }

  async autorizar(dados: DadosAutorizacao): Promise<RespostaGateway> {
    await new Promise((resolve) => setTimeout(resolve, this.latenciaMs));
    const recusadoPorValor =
      this.valorRecusado !== undefined && dados.valorCentavos === this.valorRecusado;
    const recusadoPorSorteio = Math.random() < this.taxaRecusa;
    if (recusadoPorValor || recusadoPorSorteio) {
      return {
        aprovado: false,
        codigoAutorizacao: null,
        motivo: recusadoPorValor
          ? 'recusa simulada por valor de teste'
          : 'recusa simulada do provedor'
      };
    }
    return {
      aprovado: true,
      codigoAutorizacao: 'AUTH-' + dados.referencia.slice(0, 8).toUpperCase(),
      motivo: null
    };
  }
}

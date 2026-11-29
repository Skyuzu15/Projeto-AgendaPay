export type EstadoCircuito = 'FECHADO' | 'ABERTO' | 'SEMI_ABERTO';

export interface CircuitBreakerOptions {
  failureThresholdPercent: number;
  windowMs: number;
  openMs: number;
  halfOpenCalls: number;
  minimumCalls: number;
  now?: () => number;
}

export interface CircuitBreakerSnapshot {
  estado: EstadoCircuito;
  falhasNaJanela: number;
  totalNaJanela: number;
  chamadasEmSemiAberto: number;
}

export class CircuitOpenError extends Error {
  constructor(public readonly snapshot: CircuitBreakerSnapshot) {
    super('Circuito aberto: chamada bloqueada para proteger a dependência');
    this.name = 'CircuitOpenError';
  }
}

/**
 * Circuit breaker com janela deslizante simples. Fecha o circuito quando a
 * taxa de falhas na janela ultrapassa o limiar, abre pelo tempo definido e
 * permite chamadas de teste em estado semiaberto.
 */
export class CircuitBreaker {
  private readonly now: () => number;
  private estado: EstadoCircuito = 'FECHADO';
  private resultados: { timestamp: number; sucesso: boolean }[] = [];
  private abertoEm = 0;
  private chamadasEmSemiAberto = 0;
  private sucessosEmSemiAberto = 0;

  constructor(private readonly opcoes: CircuitBreakerOptions) {
    this.now = opcoes.now ?? Date.now;
  }

  get snapshot(): CircuitBreakerSnapshot {
    const janela = this.resultados.filter(
      (item) => this.now() - item.timestamp <= this.opcoes.windowMs
    );
    const falhas = janela.filter((item) => !item.sucesso).length;
    return {
      estado: this.estado,
      falhasNaJanela: falhas,
      totalNaJanela: janela.length,
      chamadasEmSemiAberto: this.chamadasEmSemiAberto
    };
  }

  async executar<T>(acao: () => Promise<T>): Promise<T> {
    this.verificarEstado();
    if (this.estado === 'ABERTO') {
      throw new CircuitOpenError(this.snapshot);
    }
    if (this.estado === 'SEMI_ABERTO') {
      this.chamadasEmSemiAberto += 1;
    }

    try {
      const resultado = await acao();
      this.registrar(true);
      return resultado;
    } catch (erro) {
      this.registrar(false);
      throw erro;
    }
  }

  private registrar(sucesso: boolean): void {
    const agora = this.now();
    this.resultados.push({ timestamp: agora, sucesso });
    this.resultados = this.resultados.filter(
      (item) => agora - item.timestamp <= this.opcoes.windowMs
    );

    if (this.estado === 'SEMI_ABERTO') {
      if (sucesso) {
        this.sucessosEmSemiAberto += 1;
        if (this.sucessosEmSemiAberto >= this.opcoes.halfOpenCalls) {
          this.fechar();
        }
      } else {
        this.abrir();
      }
      return;
    }

    const janela = this.resultados;
    if (janela.length < this.opcoes.minimumCalls) {
      return;
    }
    const falhas = janela.filter((item) => !item.sucesso).length;
    const percentual = (falhas / janela.length) * 100;
    if (percentual >= this.opcoes.failureThresholdPercent) {
      this.abrir();
    }
  }

  private verificarEstado(): void {
    if (this.estado === 'ABERTO' && this.now() - this.abertoEm >= this.opcoes.openMs) {
      this.estado = 'SEMI_ABERTO';
      this.chamadasEmSemiAberto = 0;
      this.sucessosEmSemiAberto = 0;
    }
  }

  private abrir(): void {
    this.estado = 'ABERTO';
    this.abertoEm = this.now();
    this.chamadasEmSemiAberto = 0;
    this.sucessosEmSemiAberto = 0;
  }

  private fechar(): void {
    this.estado = 'FECHADO';
    this.resultados = [];
    this.chamadasEmSemiAberto = 0;
    this.sucessosEmSemiAberto = 0;
  }
}

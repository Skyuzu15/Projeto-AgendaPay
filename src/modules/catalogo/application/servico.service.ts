import { randomUUID } from 'node:crypto';
import type { CacheAside } from '../../../shared/cache/cache-aside.js';
import { cacheKeys } from '../../../shared/cache/cache-keys.js';
import {
  EntradaInvalidaError,
  OperacaoNaoPermitidaError,
  RecursoNaoEncontradoError
} from '../../../shared/errors/concrete-errors.js';
import { Servico } from '../domain/servico.js';
import type {
  ServicoRepository,
  ServicoRow
} from '../infrastructure/servico-repository.js';
import type {
  AlterarServicoDto,
  CriarServicoDto,
  ListarServicosDto
} from './dto/servico.dto.js';

export type PapelCatalogo = 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';

export interface ContextoCatalogo {
  usuarioId: string;
  papel: PapelCatalogo;
  professionalId?: string;
}

export interface ServicoResposta {
  id: string;
  profissionalId: string;
  nome: string;
  descricao: string;
  precoCentavos: number;
  duracaoMinutos: number;
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ServicoServiceDependencies {
  repository: ServicoRepository;
  cache: CacheAside;
  ttlCatalogoSegundos: number;
}

export class ServicoService {
  constructor(private readonly deps: ServicoServiceDependencies) {}

  async listar(
    dto: ListarServicosDto
  ): Promise<{
    itens: ServicoResposta[];
    total: number;
    pagina: number;
    tamanho: number;
  }> {
    const resultado = await this.deps.cache.getOrSet(
      this.chaveListagem(dto),
      async () => {
        const pagina = await this.deps.repository.listar(dto);
        return {
          itens: pagina.itens.map((item) => this.paraResposta(item)),
          total: pagina.total,
          pagina: dto.pagina,
          tamanho: dto.tamanho
        };
      },
      { ttlSeconds: this.deps.ttlCatalogoSegundos }
    );
    return resultado.valor;
  }

  async consultar(id: string): Promise<ServicoResposta> {
    const resultado = await this.deps.cache.getOrSet(
      cacheKeys.catalogoServico(id),
      async () => {
        const servico = await this.deps.repository.consultarPorId(id);
        if (!servico) {
          throw new RecursoNaoEncontradoError('Serviço', id);
        }
        return this.paraResposta(servico);
      },
      { ttlSeconds: this.deps.ttlCatalogoSegundos }
    );
    return resultado.valor;
  }

  async criar(
    dto: CriarServicoDto,
    contexto: ContextoCatalogo
  ): Promise<ServicoResposta> {
    const profissionalId = this.profissionalAutorizadoParaCriacao(
      dto.profissionalId,
      contexto
    );

    if (!(await this.deps.repository.profissionalExiste(profissionalId))) {
      throw new RecursoNaoEncontradoError('Profissional', profissionalId);
    }

    const id = randomUUID();
    const servico = Servico.criar({
      id,
      profissionalId,
      nome: dto.nome,
      descricao: dto.descricao,
      precoCentavos: dto.precoCentavos,
      duracaoMinutos: dto.duracaoMinutos,
      ativo: dto.ativo
    });
    const criado = await this.deps.repository.criar({
      id: servico.id,
      profissionalId: servico.profissionalId,
      nome: servico.nome,
      descricao: servico.descricao,
      precoCentavos: servico.precoCentavos,
      duracaoMinutos: servico.duracaoMinutos,
      ativo: servico.ativo
    });

    await this.invalidarCatalogo();
    return this.paraResposta(criado);
  }

  async alterar(
    id: string,
    dto: AlterarServicoDto,
    contexto: ContextoCatalogo
  ): Promise<ServicoResposta> {
    const atual = await this.deps.repository.consultarPorId(id);
    if (!atual) {
      throw new RecursoNaoEncontradoError('Serviço', id);
    }
    this.exigirProprietarioOuAdministrador(atual, contexto);

    const atualizado = await this.deps.repository.atualizar(id, dto);
    if (!atualizado) {
      throw new RecursoNaoEncontradoError('Serviço', id);
    }

    await this.invalidarCatalogo();
    return this.paraResposta(atualizado);
  }

  async desativar(
    id: string,
    contexto: ContextoCatalogo
  ): Promise<ServicoResposta> {
    const atual = await this.deps.repository.consultarPorId(id);
    if (!atual) {
      throw new RecursoNaoEncontradoError('Serviço', id);
    }
    this.exigirProprietarioOuAdministrador(atual, contexto);

    const desativado = await this.deps.repository.desativar(id);
    if (!desativado) {
      throw new RecursoNaoEncontradoError('Serviço', id);
    }

    await this.invalidarCatalogo();
    return this.paraResposta(desativado);
  }

  private profissionalAutorizadoParaCriacao(
    profissionalIdInformado: string | undefined,
    contexto: ContextoCatalogo
  ): string {
    if (contexto.papel === 'ADMIN') {
      if (!profissionalIdInformado) {
        throw new EntradaInvalidaError({
          campos: [
            {
              campo: 'profissionalId',
              mensagem: 'profissionalId é obrigatório para ADMIN'
            }
          ]
        });
      }
      return profissionalIdInformado;
    }

    if (contexto.papel !== 'PROFESSIONAL') {
      throw new OperacaoNaoPermitidaError('apenas profissionais e ADMIN podem criar serviços');
    }
    if (!contexto.professionalId) {
      throw new OperacaoNaoPermitidaError('perfil profissional não identificado');
    }
    if (
      profissionalIdInformado &&
      profissionalIdInformado !== contexto.professionalId
    ) {
      throw new OperacaoNaoPermitidaError(
        'profissional não pode criar serviço para outro profissional'
      );
    }
    return contexto.professionalId;
  }

  private exigirProprietarioOuAdministrador(
    servico: ServicoRow,
    contexto: ContextoCatalogo
  ): void {
    if (contexto.papel === 'ADMIN') {
      return;
    }
    if (
      contexto.papel !== 'PROFESSIONAL' ||
      !contexto.professionalId ||
      servico.profissional_id !== contexto.professionalId
    ) {
      throw new OperacaoNaoPermitidaError(
        'apenas o proprietário ou ADMIN pode alterar o serviço'
      );
    }
  }

  private chaveListagem(dto: ListarServicosDto): string {
    const base = cacheKeys.catalogoServicos(dto.pagina, dto.tamanho);
    const filtros: string[] = [];
    if (dto.profissionalId) {
      filtros.push('profissional:' + dto.profissionalId);
    }
    if (dto.ativo !== undefined) {
      filtros.push('ativo:' + String(dto.ativo));
    }
    return filtros.length > 0 ? base + ':filtro:' + filtros.join(':') : base;
  }

  private async invalidarCatalogo(): Promise<void> {
    await this.deps.cache.invalidateByPrefix(cacheKeys.catalogoPrefixo());
  }

  private paraResposta(row: ServicoRow): ServicoResposta {
    return {
      id: row.id,
      profissionalId: row.profissional_id,
      nome: row.nome,
      descricao: row.descricao,
      precoCentavos: row.preco_centavos,
      duracaoMinutos: row.duracao_minutos,
      ativo: row.ativo,
      criadoEm: row.criado_em.toISOString(),
      atualizadoEm: row.atualizado_em.toISOString()
    };
  }
}

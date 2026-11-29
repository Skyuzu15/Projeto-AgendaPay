import { RecursoNaoEncontradoError } from '../../../shared/errors/concrete-errors.js';
import type { UsuarioRepository } from '../infrastructure/usuario-repository.js';

export interface UsuarioServiceDependencies {
  repository: UsuarioRepository;
}

export class UsuarioService {
  constructor(private readonly deps: UsuarioServiceDependencies) {}

  async consultarPorId(id: string): Promise<{
    id: string;
    nome: string;
    email: string;
    papel: string;
    professionalId?: string;
    criadoEm: string;
    atualizadoEm: string;
  }> {
    const usuario = await this.deps.repository.buscarPorId(id);
    if (!usuario) {
      throw new RecursoNaoEncontradoError('Usuário', id);
    }
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      papel: usuario.papel,
      ...(usuario.profissional_id
        ? { professionalId: usuario.profissional_id }
        : {}),
      criadoEm: usuario.criado_em.toISOString(),
      atualizadoEm: usuario.atualizado_em.toISOString()
    };
  }
}

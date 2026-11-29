import { describe, expect, it } from 'vitest';
import { AuthService } from '../../src/modules/usuarios/application/auth.service.js';
import { CredenciaisInvalidasError } from '../../src/modules/usuarios/domain/errors.js';
import type {
  UsuarioAutenticacaoRow,
  UsuarioRepository
} from '../../src/modules/usuarios/infrastructure/usuario-repository.js';
import type { PasswordHasher } from '../../src/modules/usuarios/infrastructure/password-hasher.js';
import { signRefreshToken } from '../../src/shared/http/auth.middleware.js';

const tokenConfig = {
  accessSecret: 'segredo-de-teste-acesso-com-tamanho',
  accessTtlSeconds: 900,
  refreshSecret: 'segredo-de-teste-refresh-com-tamanho',
  refreshTtlSeconds: 1209600
};

function usuarioRow(): UsuarioAutenticacaoRow {
  return {
    id: 'usuario-1',
    nome: 'Cliente Exemplo',
    email: 'cliente@exemplo.test',
    senha_hash: 'hash-falso',
    papel: 'CLIENT',
    profissional_id: null,
    criado_em: new Date('2026-03-01T10:00:00.000Z'),
    atualizado_em: new Date('2026-03-01T10:00:00.000Z')
  };
}

function hasherFalso(senhaCorreta: string): PasswordHasher {
  return {
    hashSenha: async (senha: string) => 'hash:' + senha,
    verificarSenha: async (hash: string, senha: string) => hash === 'hash:' + senhaCorreta && senha === senhaCorreta
  };
}

function repositorioFalso(usuario: UsuarioAutenticacaoRow | null) {
  return {
    criar: async (dados: { id: string; nome: string; email: string; senhaHash: string; papel: string }) => ({
      ...usuarioRow(),
      id: dados.id,
      nome: dados.nome,
      email: dados.email,
      senha_hash: dados.senhaHash,
      papel: dados.papel as UsuarioAutenticacaoRow['papel']
    }),
    buscarPorEmail: async () => usuario,
    buscarPorId: async () => usuario,
    atualizarSenha: async () => undefined,
    hashSenha: async (senha: string) => 'hash:' + senha,
    verificarSenha: async () => true
  } as unknown as UsuarioRepository;
}

describe('AuthService', () => {
  it('cadastra o usuario com a senha em hash e devolve tokens', async () => {
    const service = new AuthService({
      repository: repositorioFalso(null),
      hasher: hasherFalso('Senha123'),
      tokenConfig
    });

    const resposta = await service.registrar({
      nome: 'Cliente Exemplo',
      email: 'cliente@exemplo.test',
      senha: 'Senha123',
      papel: 'CLIENT'
    });

    expect(resposta.tokenType).toBe('Bearer');
    expect(resposta.accessToken).toBeTruthy();
    expect(resposta.refreshToken).toBeTruthy();
    expect(resposta.usuario.email).toBe('cliente@exemplo.test');
  });

  it('recusa senha incorreta sem indicar se o email existe', async () => {
    const service = new AuthService({
      repository: repositorioFalso(usuarioRow()),
      hasher: hasherFalso('Senha123'),
      tokenConfig
    });

    await expect(
      service.autenticar({ email: 'cliente@exemplo.test', senha: 'SenhaErrada' })
    ).rejects.toBeInstanceOf(CredenciaisInvalidasError);

    const serviceSemUsuario = new AuthService({
      repository: repositorioFalso(null),
      hasher: hasherFalso('Senha123'),
      tokenConfig
    });

    await expect(
      serviceSemUsuario.autenticar({ email: 'inexistente@exemplo.test', senha: 'Senha123' })
    ).rejects.toBeInstanceOf(CredenciaisInvalidasError);
  });

  it('renova o token de acesso a partir do refresh token valido', async () => {
    const service = new AuthService({
      repository: repositorioFalso(usuarioRow()),
      hasher: hasherFalso('Senha123'),
      tokenConfig
    });

    const refreshToken = signRefreshToken(
      { sub: 'usuario-1', role: 'CLIENT' },
      tokenConfig
    );

    const resposta = await service.renovarToken({ refreshToken });

    expect(resposta.accessToken).toBeTruthy();
    expect(resposta.refreshToken).toBeTruthy();
  });
});

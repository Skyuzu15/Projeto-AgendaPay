import { hash, verify, type Options } from '@node-rs/argon2';

const ARGON2ID_OPCOES: Options = {
  algorithm: 2,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32
};

export interface PasswordHasher {
  hashSenha(senha: string): Promise<string>;
  verificarSenha(hash: string, senha: string): Promise<boolean>;
}

export async function hashSenhaArgon2id(senha: string): Promise<string> {
  return hash(senha, ARGON2ID_OPCOES);
}

export async function verificarSenhaArgon2id(
  senhaHash: string,
  senha: string
): Promise<boolean> {
  return verify(senhaHash, senha, ARGON2ID_OPCOES);
}

export class Argon2PasswordHasher implements PasswordHasher {
  hashSenha(senha: string): Promise<string> {
    return hashSenhaArgon2id(senha);
  }

  verificarSenha(hash: string, senha: string): Promise<boolean> {
    return verificarSenhaArgon2id(hash, senha);
  }
}

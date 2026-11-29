import { z } from 'zod';

const perfilProfissionalSchema = z.object({
  especialidade: z.string().trim().min(2).max(120),
  descricao: z.string().trim().max(2_000).default(''),
  valorHoraCentavos: z.number().int().min(0).max(100_000_000)
});

export const cadastrarUsuarioSchema = z
  .object({
    nome: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
    senha: z.string().min(8).max(72),
    papel: z.enum(['CLIENT', 'PROFESSIONAL', 'ADMIN']),
    perfilProfissional: perfilProfissionalSchema.optional()
  })
  .superRefine((dados, contexto) => {
    if (dados.papel !== 'PROFESSIONAL' && dados.perfilProfissional !== undefined) {
      contexto.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['perfilProfissional'],
        message: 'perfilProfissional é permitido somente para PROFESSIONAL'
      });
    }
  });

export const registrarUsuarioSchema = cadastrarUsuarioSchema;

export const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  senha: z.string().min(1).max(72)
});

export const autenticarUsuarioSchema = loginSchema;

export const renovarTokenSchema = z.object({
  refreshToken: z.string().min(1)
});

export type CadastrarUsuarioDto = z.infer<typeof cadastrarUsuarioSchema>;
export type RegistrarUsuarioDto = z.infer<typeof registrarUsuarioSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
export type AutenticarUsuarioDto = z.infer<typeof autenticarUsuarioSchema>;
export type RenovarTokenDto = z.infer<typeof renovarTokenSchema>;
export type PerfilProfissionalDto = z.infer<typeof perfilProfissionalSchema>;

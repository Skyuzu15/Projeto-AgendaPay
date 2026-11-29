import { z } from 'zod';

const consultaBooleana = z.preprocess((valor) => {
  if (valor === 'true') {
    return true;
  }
  if (valor === 'false') {
    return false;
  }
  return valor;
}, z.boolean());

export const listarServicosSchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  tamanho: z.coerce.number().int().min(1).max(100).default(20),
  profissionalId: z.string().uuid('profissionalId deve ser um UUID').optional(),
  ativo: consultaBooleana.optional()
});

export const criarServicoSchema = z.object({
  profissionalId: z.string().uuid('profissionalId deve ser um UUID').optional(),
  nome: z.string().trim().min(2).max(120),
  descricao: z.string().trim().max(2_000).default(''),
  precoCentavos: z.number().int().min(0).max(100_000_000),
  duracaoMinutos: z.number().int().min(1).max(1_440),
  ativo: z.boolean().default(true)
});

export const alterarServicoSchema = z
  .object({
    nome: z.string().trim().min(2).max(120).optional(),
    descricao: z.string().trim().max(2_000).optional(),
    precoCentavos: z.number().int().min(0).max(100_000_000).optional(),
    duracaoMinutos: z.number().int().min(1).max(1_440).optional(),
    ativo: z.boolean().optional()
  })
  .refine(
    (dados) =>
      dados.nome !== undefined ||
      dados.descricao !== undefined ||
      dados.precoCentavos !== undefined ||
      dados.duracaoMinutos !== undefined ||
      dados.ativo !== undefined,
    { message: 'informe ao menos um campo para alteração' }
  );

export type ListarServicosDto = z.infer<typeof listarServicosSchema>;
export type CriarServicoDto = z.infer<typeof criarServicoSchema>;
export type AlterarServicoDto = z.infer<typeof alterarServicoSchema>;

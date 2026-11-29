import { z } from 'zod';

export const criarPagamentoSchema = z.object({
  agendamentoId: z.string().uuid('agendamentoId deve ser um UUID'),
  metodo: z.enum(['CARTAO_CREDITO', 'CARTAO_DEBITO', 'PIX', 'BOLETO']),
  idempotencyKey: z.string().min(8).max(128)
});

export const listarPagamentosSchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  tamanho: z.coerce.number().int().min(1).max(100).default(20),
  agendamentoId: z.string().uuid().optional()
});

export const reembolsarPagamentoSchema = z.object({
  motivo: z.string().min(3).max(500)
});

export type CriarPagamentoDto = z.infer<typeof criarPagamentoSchema>;
export type ListarPagamentosDto = z.infer<typeof listarPagamentosSchema>;
export type ReembolsarPagamentoDto = z.infer<typeof reembolsarPagamentoSchema>;

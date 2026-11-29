import { z } from 'zod';

export const criarAgendamentoSchema = z.object({
  servicoId: z.string().uuid('servicoId deve ser um UUID'),
  inicio: z.string().datetime({ offset: true }),
  idempotencyKey: z.string().min(8).max(128)
});

export const listarAgendamentosSchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  tamanho: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(['AGUARDANDO_PAGAMENTO', 'CONFIRMADO', 'CANCELADO', 'EXPIRADO', 'FALHO'])
    .optional()
});

export const cancelarAgendamentoSchema = z.object({
  motivo: z.string().min(3).max(500)
});

export const consultarDisponibilidadeSchema = z.object({
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'data deve estar no formato AAAA-MM-DD')
});

export type CriarAgendamentoDto = z.infer<typeof criarAgendamentoSchema>;
export type ListarAgendamentosDto = z.infer<typeof listarAgendamentosSchema>;
export type CancelarAgendamentoDto = z.infer<typeof cancelarAgendamentoSchema>;
export type ConsultarDisponibilidadeDto = z.infer<typeof consultarDisponibilidadeSchema>;

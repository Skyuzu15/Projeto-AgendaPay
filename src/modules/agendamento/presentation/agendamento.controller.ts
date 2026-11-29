import type { Request, Response } from 'express';
import { asyncHandler } from '../../../shared/http/async-handler.js';
import { OperacaoNaoPermitidaError } from '../../../shared/errors/concrete-errors.js';
import {
  cancelarAgendamentoSchema,
  consultarDisponibilidadeSchema,
  criarAgendamentoSchema,
  listarAgendamentosSchema,
  type CancelarAgendamentoDto,
  type CriarAgendamentoDto,
  type ListarAgendamentosDto
} from '../application/dto/agendamento.dto.js';
import {
  AgendamentoService,
  type ContextoRequisicao
} from '../application/agendamento.service.js';

export function contextoDaRequisicao(req: Request): ContextoRequisicao {
  if (!req.auth) {
    throw new OperacaoNaoPermitidaError('usuário não autenticado');
  }
  return {
    requestId: req.requestId,
    correlationId: req.correlationId,
    clienteId: req.auth.userId,
    ...(req.auth.professionalId
      ? { profissionalId: req.auth.professionalId }
      : {}),
    role: req.auth.role
  };
}

export function criarControladorAgendamento(service: AgendamentoService) {
  return {
    listar: asyncHandler(async (req: Request, res: Response) => {
      const dto: ListarAgendamentosDto = listarAgendamentosSchema.parse(req.query);
      const resultado = await service.listar(dto, contextoDaRequisicao(req));
      res.status(200).json(resultado);
    }),

    criar: asyncHandler(async (req: Request, res: Response) => {
      const corpo = criarAgendamentoSchema.parse(req.body);
      const chave = req.header('idempotency-key') ?? corpo.idempotencyKey;
      const dto: CriarAgendamentoDto = { ...corpo, idempotencyKey: chave };
      const agendamento = await service.criar(dto, contextoDaRequisicao(req));
      res.status(201).json(agendamento);
    }),

    consultar: asyncHandler(async (req: Request, res: Response) => {
      const id = req.params['appointmentId'];
      const agendamento = await service.consultar(
        String(id),
        contextoDaRequisicao(req)
      );
      res.status(200).json(agendamento);
    }),

    cancelar: asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params['appointmentId']);
      const dto: CancelarAgendamentoDto = cancelarAgendamentoSchema.parse(req.body);
      const agendamento = await service.cancelar(id, dto, contextoDaRequisicao(req));
      res.status(200).json(agendamento);
    }),

    disponibilidade: asyncHandler(async (req: Request, res: Response) => {
      const dto = consultarDisponibilidadeSchema.parse(req.query);
      const profissionalId = String(req.params['professionalId']);
      const resultado = await service.disponibilidade(profissionalId, dto.data);
      res.status(200).json(resultado);
    })
  };
}

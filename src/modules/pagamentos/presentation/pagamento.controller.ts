import type { Request, Response } from 'express';
import { asyncHandler } from '../../../shared/http/async-handler.js';
import { OperacaoNaoPermitidaError } from '../../../shared/errors/concrete-errors.js';
import {
  criarPagamentoSchema,
  listarPagamentosSchema,
  reembolsarPagamentoSchema,
  type CriarPagamentoDto,
  type ListarPagamentosDto,
  type ReembolsarPagamentoDto
} from '../application/dto/pagamento.dto.js';
import {
  PagamentoService,
  type ContextoPagamento
} from '../application/pagamento.service.js';

function contextoDaRequisicao(req: Request): ContextoPagamento {
  if (!req.auth) {
    throw new OperacaoNaoPermitidaError('usuário não autenticado');
  }
  return {
    requestId: req.requestId,
    correlationId: req.correlationId,
    usuarioId: req.auth.userId,
    role: req.auth.role
  };
}

export function criarControladorPagamento(service: PagamentoService) {
  return {
    listar: asyncHandler(async (req: Request, res: Response) => {
      const dto: ListarPagamentosDto = listarPagamentosSchema.parse(req.query);
      const resultado = await service.listar(dto, contextoDaRequisicao(req));
      res.status(200).json(resultado);
    }),

    criar: asyncHandler(async (req: Request, res: Response) => {
      const corpo = criarPagamentoSchema.parse(req.body);
      const chave = req.header('idempotency-key') ?? corpo.idempotencyKey;
      const dto: CriarPagamentoDto = { ...corpo, idempotencyKey: chave };
      const pagamento = await service.criar(dto, contextoDaRequisicao(req));
      res.status(201).json(pagamento);
    }),

    consultar: asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params['paymentId']);
      const pagamento = await service.consultar(id, contextoDaRequisicao(req));
      res.status(200).json(pagamento);
    }),

    reembolsar: asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params['paymentId']);
      const dto: ReembolsarPagamentoDto = reembolsarPagamentoSchema.parse(req.body);
      const pagamento = await service.reembolsar(id, dto, contextoDaRequisicao(req));
      res.status(200).json(pagamento);
    })
  };
}

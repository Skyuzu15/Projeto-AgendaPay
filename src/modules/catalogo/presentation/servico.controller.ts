import type { Request, Response } from 'express';
import { asyncHandler } from '../../../shared/http/async-handler.js';
import { OperacaoNaoPermitidaError } from '../../../shared/errors/concrete-errors.js';
import type {
  ContextoCatalogo,
  ServicoService
} from '../application/servico.service.js';
import {
  alterarServicoSchema,
  criarServicoSchema,
  listarServicosSchema
} from '../application/dto/servico.dto.js';

function contextoDaRequisicao(req: Request): ContextoCatalogo {
  if (!req.auth) {
    throw new OperacaoNaoPermitidaError('usuário não autenticado');
  }
  return {
    usuarioId: req.auth.userId,
    papel: req.auth.role,
    ...(req.auth.professionalId
      ? { professionalId: req.auth.professionalId }
      : {})
  };
}

export function criarControladorServicos(service: ServicoService) {
  return {
    listar: asyncHandler(async (req: Request, res: Response) => {
      const dto = listarServicosSchema.parse(req.query);
      const resultado = await service.listar(dto);
      res.status(200).json(resultado);
    }),

    consultar: asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params['serviceId']);
      const servico = await service.consultar(id);
      res.status(200).json(servico);
    }),

    criar: asyncHandler(async (req: Request, res: Response) => {
      const dto = criarServicoSchema.parse(req.body);
      const servico = await service.criar(dto, contextoDaRequisicao(req));
      res.status(201).json(servico);
    }),

    alterar: asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params['serviceId']);
      const dto = alterarServicoSchema.parse(req.body);
      const servico = await service.alterar(id, dto, contextoDaRequisicao(req));
      res.status(200).json(servico);
    }),

    desativar: asyncHandler(async (req: Request, res: Response) => {
      const id = String(req.params['serviceId']);
      const servico = await service.desativar(id, contextoDaRequisicao(req));
      res.status(200).json(servico);
    })
  };
}

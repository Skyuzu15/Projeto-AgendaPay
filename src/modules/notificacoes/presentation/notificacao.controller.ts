import type { Request, Response } from 'express';
import { asyncHandler } from '../../../shared/http/async-handler.js';
import {
  OperacaoNaoPermitidaError
} from '../../../shared/errors/concrete-errors.js';
import type { NotificacaoService } from '../application/notificacao.service.js';
import {
  listarNotificacoesSchema,
  registrarNotificacaoSchema
} from '../application/notificacao.service.js';

export function criarControladorNotificacoes(service: NotificacaoService) {
  return {
    registrar: asyncHandler(async (req: Request, res: Response) => {
      if (!req.auth) {
        throw new OperacaoNaoPermitidaError('usuário não autenticado');
      }
      const dto = registrarNotificacaoSchema.parse(req.body);
      if (req.auth.role !== 'ADMIN' && dto.usuarioId !== req.auth.userId) {
        throw new OperacaoNaoPermitidaError(
          'usuário não pode registrar notificação para outro usuário'
        );
      }
      const notificacao = await service.registrar(dto);
      res.status(201).json(notificacao);
    }),

    listar: asyncHandler(async (req: Request, res: Response) => {
      if (!req.auth) {
        throw new OperacaoNaoPermitidaError('usuário não autenticado');
      }
      const dto = listarNotificacoesSchema.parse(req.query);
      const resultado = await service.listar(req.auth.userId, dto);
      res.status(200).json(resultado);
    }),

    marcarComoLida: asyncHandler(async (req: Request, res: Response) => {
      if (!req.auth) {
        throw new OperacaoNaoPermitidaError('usuário não autenticado');
      }
      const id = String(req.params['notificationId']);
      const notificacao = await service.marcarComoLida(id, req.auth.userId);
      res.status(200).json(notificacao);
    })
  };
}

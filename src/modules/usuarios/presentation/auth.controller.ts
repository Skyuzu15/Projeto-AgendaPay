import type { Request, Response } from 'express';
import { asyncHandler } from '../../../shared/http/async-handler.js';
import { OperacaoNaoPermitidaError } from '../../../shared/errors/concrete-errors.js';
import type { AuthService } from '../application/auth.service.js';
import {
  cadastrarUsuarioSchema,
  loginSchema,
  renovarTokenSchema
} from '../application/dto/auth.dto.js';

export function criarControladorAuth(service: AuthService) {
  return {
    registrar: asyncHandler(async (req: Request, res: Response) => {
      const dto = cadastrarUsuarioSchema.parse(req.body);
      const resultado = await service.registrar(dto);
      res.status(201).json(resultado);
    }),

    login: asyncHandler(async (req: Request, res: Response) => {
      const dto = loginSchema.parse(req.body);
      const resultado = await service.autenticar(dto);
      res.status(200).json(resultado);
    }),

    renovarToken: asyncHandler(async (req: Request, res: Response) => {
      const dto = renovarTokenSchema.parse(req.body);
      const resultado = await service.renovarToken(dto);
      res.status(200).json(resultado);
    }),

    perfil: asyncHandler(async (req: Request, res: Response) => {
      if (!req.auth) {
        throw new OperacaoNaoPermitidaError('usuário não autenticado');
      }
      const usuario = await service.consultarPerfil(req.auth.userId);
      res.status(200).json(usuario);
    })
  };
}

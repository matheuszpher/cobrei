// Confere o token e guarda a loja dona da requisição até o fim dela.
import { NextFunction, Request, Response } from 'express';
import { emissorDeToken } from '../../../infra/container';
import { comLoja } from '../../../infra/lojaAtual';
import { ErroHttp } from '../ErroHttp';

export function exigirLogin(req: Request, _res: Response, next: NextFunction) {
  const [, token] = (req.headers.authorization ?? '').split(' ');
  const usuarioId = emissorDeToken.lerUsuario(token ?? '');
  if (usuarioId === null) return next(new ErroHttp(401, 'Sessão expirada, faça login novamente'));
  comLoja(usuarioId, next);
}

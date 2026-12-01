// Traduz cada tipo de erro em status HTTP e corpo { erro }.
import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { CredenciaisInvalidas, DadoInvalido, ErroDeNegocio, NaoEncontrado, RegraViolada } from '../../../domain/erros';
import { ErroHttp } from '../ErroHttp';

function statusDoNegocio(err: ErroDeNegocio) {
  if (err instanceof NaoEncontrado) return 404;
  if (err instanceof RegraViolada) return 409;
  if (err instanceof CredenciaisInvalidas) return 401;
  if (err instanceof DadoInvalido) return 400;
  return 400;
}

export function tratarErros(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ErroDeNegocio) return res.status(statusDoNegocio(err)).json({ erro: err.message });
  if (err instanceof ErroHttp) return res.status(err.status).json({ erro: err.message });
  if (err instanceof z.ZodError) return res.status(400).json({ erro: err.issues.map((i) => i.message).join('; ') });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ erro: 'Corpo da requisição não é um JSON válido' });
  if (err?.type === 'entity.too.large') return res.status(413).json({ erro: 'Requisição grande demais' });
  console.error(err);
  res.status(500).json({ erro: 'Erro interno' });
}

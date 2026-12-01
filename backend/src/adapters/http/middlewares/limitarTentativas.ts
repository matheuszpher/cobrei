// Limite simples contra tentativa de senha em massa: 20 tentativas a cada 15 minutos por IP.
import { NextFunction, Request, Response } from 'express';
import { ErroHttp } from '../ErroHttp';

const JANELA_MS = 15 * 60 * 1000;
const MAXIMO = 20;
const tentativas = new Map<string, { total: number; desde: number }>();

export function limitarTentativas(req: Request, _res: Response, next: NextFunction) {
  const agora = Date.now();
  const chave = req.ip ?? 'desconhecido';
  const atual = tentativas.get(chave);
  const registro = atual && agora - atual.desde < JANELA_MS ? atual : { total: 0, desde: agora };
  registro.total += 1;
  tentativas.set(chave, registro);
  if (tentativas.size > 10000) for (const [k, v] of tentativas) if (agora - v.desde >= JANELA_MS) tentativas.delete(k);
  if (registro.total > MAXIMO) return next(new ErroHttp(429, 'Muitas tentativas. Aguarde alguns minutos e tente de novo.'));
  next();
}

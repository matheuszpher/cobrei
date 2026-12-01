import { Router } from 'express';
import * as autenticacao from '../../../application/usecases/autenticacao';
import { limitarTentativas } from '../middlewares/limitarTentativas';
import { cadastroSchema, loginSchema } from '../schemas';

export const rotasAutenticacao = Router();

rotasAutenticacao.post('/cadastro', limitarTentativas, async (req, res) => {
  res.status(201).json(await autenticacao.cadastrar(cadastroSchema.parse(req.body)));
});

rotasAutenticacao.post('/login', limitarTentativas, async (req, res) => {
  const { email, senha } = loginSchema.parse(req.body);
  res.json(await autenticacao.entrar(email, senha));
});

import { Router } from 'express';
import * as uc from '../../../application/usecases/pagamentos';
import { filtroClienteId, idDaRota } from '../parametros';
import { pagamentoSchema } from '../schemas';

export const rotasPagamentos = Router();

rotasPagamentos.get('/', async (req, res) => { res.json(await uc.listarPagamentos(filtroClienteId(req.query.clienteId))); });
rotasPagamentos.post('/', async (req, res) => { res.status(201).json(await uc.registrarPagamento(pagamentoSchema.parse(req.body))); });
rotasPagamentos.delete('/:id', async (req, res) => { await uc.excluirPagamento(idDaRota(req)); res.status(204).end(); });

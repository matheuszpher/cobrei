import { Router } from 'express';
import * as uc from '../../../application/usecases/vendas';
import { filtroClienteId, idDaRota } from '../parametros';
import { vendaSchema } from '../schemas';

export const rotasVendas = Router();

rotasVendas.get('/', async (req, res) => {
  res.json(await uc.listarVendas({ status: req.query.status as string | undefined, clienteId: filtroClienteId(req.query.clienteId) }));
});
rotasVendas.get('/:id', async (req, res) => { res.json(await uc.detalharVenda(idDaRota(req))); });
rotasVendas.post('/', async (req, res) => { res.status(201).json(await uc.registrarVenda(vendaSchema.parse(req.body))); });
rotasVendas.delete('/:id', async (req, res) => { await uc.cancelarVenda(idDaRota(req)); res.status(204).end(); });

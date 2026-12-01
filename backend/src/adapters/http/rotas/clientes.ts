import { Router } from 'express';
import * as uc from '../../../application/usecases/clientes';
import { idDaRota } from '../parametros';
import { clienteSchema } from '../schemas';

export const rotasClientes = Router();

rotasClientes.get('/', async (req, res) => { res.json(await uc.listarClientes(req.query.busca as string | undefined)); });
rotasClientes.get('/:id', async (req, res) => { res.json(await uc.detalharCliente(idDaRota(req))); });
rotasClientes.post('/', async (req, res) => { res.status(201).json(await uc.criarCliente(clienteSchema.parse(req.body))); });
rotasClientes.put('/:id', async (req, res) => { res.json(await uc.atualizarCliente(idDaRota(req), clienteSchema.partial().parse(req.body))); });
rotasClientes.delete('/:id', async (req, res) => { await uc.excluirCliente(idDaRota(req)); res.status(204).end(); });

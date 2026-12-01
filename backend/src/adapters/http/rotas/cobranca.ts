import { Router } from 'express';
import { listarDevedores } from '../../../application/usecases/devedores';
import { cobrarCliente, listarCobrancas } from '../../../application/usecases/cobranca';
import { painel } from '../../../application/usecases/painel';
import { idDaRota } from '../parametros';

export const rotasCobranca = Router();

rotasCobranca.get('/devedores', async (_req, res) => { res.json(await listarDevedores()); });
rotasCobranca.get('/cobrancas', async (_req, res) => { res.json(await listarCobrancas()); });
rotasCobranca.post('/cobrancas/:id', async (req, res) => { res.status(201).json(await cobrarCliente(idDaRota(req))); });
rotasCobranca.get('/dashboard', async (_req, res) => { res.json(await painel()); });

// Monta a API: rotas públicas primeiro, depois o login passa a ser exigido.
import { Router } from 'express';
import { exigirLogin } from '../middlewares/exigirLogin';
import { rotasAutenticacao } from './autenticacao';
import { rotasClientes } from './clientes';
import { rotasVendas } from './vendas';
import { rotasPagamentos } from './pagamentos';
import { rotasCobranca } from './cobranca';

export const rotas = Router();

rotas.get('/health', (_req, res) => { res.json({ status: 'ok' }); });
rotas.use('/auth', rotasAutenticacao);

rotas.use(exigirLogin);
rotas.use('/clientes', rotasClientes);
rotas.use('/vendas', rotasVendas);
rotas.use('/pagamentos', rotasPagamentos);
rotas.use(rotasCobranca);

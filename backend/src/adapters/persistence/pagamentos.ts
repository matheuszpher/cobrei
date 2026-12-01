// Repositório de pagamentos (Prisma), sempre filtrado pela loja atual.
import { Pagamento as PagamentoPrisma } from '@prisma/client';
import { prisma } from '../../infra/prisma';
import { Pagamento, PagamentoRepositorio } from '../../application/ports';
import { daLoja, n } from './comum';

const comCliente = { cliente: { select: { nome: true } } };

const paraPagamento = (p: PagamentoPrisma & { cliente: { nome: string } }): Pagamento => ({
  id: p.id, vendaId: p.vendaId, clienteId: p.clienteId, cliente: p.cliente, valor: n(p.valor), forma: p.forma, data: p.data,
});

export const pagamentoRepositorioPrisma: PagamentoRepositorio = {
  async listar(clienteId) {
    const lista = await prisma.pagamento.findMany({ where: { clienteId, ...daLoja() }, include: comCliente, orderBy: { data: 'desc' } });
    return lista.map(paraPagamento);
  },
  async existe(id) {
    return !!(await prisma.pagamento.findFirst({ where: { id, ...daLoja() }, select: { id: true } }));
  },
  async criar(dados) {
    return paraPagamento(await prisma.pagamento.create({ data: dados, include: comCliente }));
  },
  async excluir(id) {
    await prisma.pagamento.deleteMany({ where: { id, ...daLoja() } });
  },
};

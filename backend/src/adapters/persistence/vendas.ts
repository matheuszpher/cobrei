// Repositório de vendas (Prisma), sempre filtrado pela loja atual.
import { Prisma } from '@prisma/client';
import { prisma } from '../../infra/prisma';
import { Venda, VendaRepositorio } from '../../application/ports';
import { daLoja, n } from './comum';

const incluir = {
  cliente: { select: { id: true, nome: true } },
  pagamentos: { select: { valor: true } },
} satisfies Prisma.VendaInclude;

type VendaPrisma = Prisma.VendaGetPayload<{ include: typeof incluir }>;

const paraVenda = (v: VendaPrisma): Venda => ({
  id: v.id, clienteId: v.clienteId, cliente: v.cliente, data: v.data, vencimento: v.vencimento,
  total: n(v.total), descricao: v.descricao, valoresPagos: v.pagamentos.map((p) => n(p.valor)),
});

export const vendaRepositorioPrisma: VendaRepositorio = {
  async listar({ clienteId }) {
    const lista = await prisma.venda.findMany({ where: { clienteId, ...daLoja() }, include: incluir, orderBy: { data: 'desc' } });
    return lista.map(paraVenda);
  },
  async buscar(id) {
    const v = await prisma.venda.findFirst({ where: { id, ...daLoja() }, include: incluir });
    return v && paraVenda(v);
  },
  async criar(dados) {
    return paraVenda(await prisma.venda.create({ data: dados, include: incluir }));
  },
  async excluir(id) {
    await prisma.venda.deleteMany({ where: { id, ...daLoja() } });
  },
};

// Repositório de clientes (Prisma). Toda consulta fica restrita à loja atual.
import { Cliente as ClientePrisma, Prisma } from '@prisma/client';
import { prisma } from '../../infra/prisma';
import { lojaAtual } from '../../infra/lojaAtual';
import { Cliente, ClienteRepositorio } from '../../application/ports';
import { n } from './comum';

const paraCliente = (c: ClientePrisma): Cliente => ({ ...c, limiteCredito: n(c.limiteCredito) });

async function buscar(id: number) {
  const c = await prisma.cliente.findFirst({ where: { id, usuarioId: lojaAtual() } });
  return c && paraCliente(c);
}

export const clienteRepositorioPrisma: ClienteRepositorio = {
  async listar(busca) {
    const lista = await prisma.cliente.findMany({
      where: {
        usuarioId: lojaAtual(),
        ...(busca ? { OR: [{ nome: { contains: busca, mode: 'insensitive' as const } }, { telefone: { contains: busca } }] } : {}),
      },
      orderBy: { nome: 'asc' },
    });
    return lista.map(paraCliente);
  },
  buscar,
  async criar(dados) {
    return paraCliente(await prisma.cliente.create({ data: { ...dados, usuario: { connect: { id: lojaAtual() } } } }));
  },
  async atualizar(id, dados) {
    const { count } = await prisma.cliente.updateMany({
      where: { id, usuarioId: lojaAtual() },
      data: dados as Prisma.ClienteUpdateManyMutationInput,
    });
    return count ? buscar(id) : null;
  },
  async excluirComHistorico(id) {
    await prisma.$transaction([
      prisma.notificacao.deleteMany({ where: { clienteId: id, cliente: { usuarioId: lojaAtual() } } }),
      prisma.pagamento.deleteMany({ where: { clienteId: id, cliente: { usuarioId: lojaAtual() } } }),
      prisma.venda.deleteMany({ where: { clienteId: id, cliente: { usuarioId: lojaAtual() } } }),
      prisma.cliente.deleteMany({ where: { id, usuarioId: lojaAtual() } }),
    ]);
  },
  async listarComUltimaCobranca() {
    const lista = await prisma.cliente.findMany({
      where: { usuarioId: lojaAtual() },
      include: { notificacoes: { orderBy: { criadaEm: 'desc' }, take: 1 } },
    });
    return lista.map(({ notificacoes, ...c }) => ({ ...paraCliente(c), ultimaCobranca: notificacoes[0]?.criadaEm ?? null }));
  },
};

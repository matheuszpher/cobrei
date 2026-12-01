// Repositório do histórico de cobranças (Prisma), sempre filtrado pela loja atual.
import { prisma } from '../../infra/prisma';
import { NotificacaoRepositorio } from '../../application/ports';
import { daLoja } from './comum';

const comCliente = { cliente: { select: { nome: true } } };

export const notificacaoRepositorioPrisma: NotificacaoRepositorio = {
  listar: () => prisma.notificacao.findMany({ where: daLoja(), include: comCliente, orderBy: { criadaEm: 'desc' } }),
  criar: ({ clienteId, mensagem }) =>
    prisma.notificacao.create({ data: { clienteId, canal: 'WHATSAPP', mensagem }, include: comCliente }),
};

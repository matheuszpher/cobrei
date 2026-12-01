// Repositório de usuários (cada usuário é uma loja).
import { prisma } from '../../infra/prisma';
import { UsuarioRepositorio } from '../../application/ports';
import { RegraViolada } from '../../domain/erros';

export const usuarioRepositorioPrisma: UsuarioRepositorio = {
  buscarPorEmail: (email) => prisma.usuario.findUnique({ where: { email } }),
  buscar: (id) => prisma.usuario.findUnique({ where: { id } }),
  async criar(dados) {
    try {
      return await prisma.usuario.create({ data: dados });
    } catch (erro) {
      // Dois cadastros com o mesmo e-mail ao mesmo tempo: o índice único do banco segura.
      if ((erro as { code?: string }).code === 'P2002') throw new RegraViolada('Já existe uma conta com este e-mail');
      throw erro;
    }
  },
};

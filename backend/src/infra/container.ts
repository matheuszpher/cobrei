// Composição: o único lugar que escolhe qual adaptador atende cada porta.
import {
  ClienteRepositorio, CriptografiaDeSenha, EmissorDeToken, NotificacaoRepositorio, Notificador,
  PagamentoRepositorio, Relogio, UsuarioRepositorio, VendaRepositorio,
} from '../application/ports';
import { WhatsAppLinkNotificador } from '../adapters/notificacao/WhatsAppLinkNotificador';
import { BcryptCriptografia } from '../adapters/seguranca/BcryptCriptografia';
import { JwtEmissorDeToken } from '../adapters/seguranca/JwtEmissorDeToken';
import { clienteRepositorioPrisma } from '../adapters/persistence/clientes';
import { vendaRepositorioPrisma } from '../adapters/persistence/vendas';
import { pagamentoRepositorioPrisma } from '../adapters/persistence/pagamentos';
import { notificacaoRepositorioPrisma } from '../adapters/persistence/notificacoes';
import { usuarioRepositorioPrisma } from '../adapters/persistence/usuarios';

function segredoJwt(): string {
  const segredo = process.env.JWT_SECRET;
  if (segredo) return segredo;
  if (process.env.NODE_ENV === 'production') throw new Error('Defina JWT_SECRET em produção.');
  return 'segredo-local';
}

export const relogio: Relogio = { agora: () => new Date() };
export const notificador: Notificador = new WhatsAppLinkNotificador();
export const criptografia: CriptografiaDeSenha = new BcryptCriptografia();
export const emissorDeToken: EmissorDeToken = new JwtEmissorDeToken(segredoJwt());

export const usuarios: UsuarioRepositorio = usuarioRepositorioPrisma;
export const clientes: ClienteRepositorio = clienteRepositorioPrisma;
export const vendas: VendaRepositorio = vendaRepositorioPrisma;
export const pagamentos: PagamentoRepositorio = pagamentoRepositorioPrisma;
export const notificacoes: NotificacaoRepositorio = notificacaoRepositorioPrisma;

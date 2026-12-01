// Casos de uso da cobrança por WhatsApp (RN10): gerar e listar o histórico.
import { mensagemDeCobranca } from '../../domain/fiado';
import { RegraViolada } from '../../domain/erros';
import { lojaAtual } from '../../infra/lojaAtual';
import { notificacoes, notificador, usuarios } from '../../infra/container';
import { listarDevedores } from './devedores';

export async function cobrarCliente(clienteId: number) {
  const devedor = (await listarDevedores()).find((d) => d.cliente.id === clienteId);
  if (!devedor) throw new RegraViolada('Cliente não tem saldo devedor');
  const loja = await usuarios.buscar(lojaAtual());
  const texto = mensagemDeCobranca(devedor.cliente.nome, devedor.saldo, devedor.diasAtraso, loja?.nomeLoja ?? '');
  const envio = await notificador.enviar(devedor.cliente.telefone, texto);
  const notificacao = await notificacoes.criar({ clienteId, mensagem: envio.mensagem });
  return { notificacao, mensagem: envio.mensagem, link: envio.link };
}

export const listarCobrancas = () => notificacoes.listar();

// Casos de uso de vendas fiado: listar, detalhar, registrar (RN01, RN09) e cancelar (RN05).
import { arred, cabeNoLimite, vencimentoValido } from '../../domain/fiado';
import { DadoInvalido, NaoEncontrado, RegraViolada } from '../../domain/erros';
import { calcularVenda } from '../calculos';
import { clientes, relogio, vendas } from '../../infra/container';
import { saldoDoCliente } from './clientes';

export async function listarVendas(filtro: { status?: string; clienteId?: number }) {
  const hoje = relogio.agora();
  const lista = (await vendas.listar({ clienteId: filtro.clienteId })).map((v) => calcularVenda(v, hoje));
  return filtro.status ? lista.filter((v) => v.status === filtro.status) : lista;
}

export async function detalharVenda(id: number) {
  const v = await vendas.buscar(id);
  if (!v) throw new NaoEncontrado('Venda não encontrada');
  return calcularVenda(v, relogio.agora());
}

export async function registrarVenda(dados: { clienteId: number; vencimento: Date; valor: number; descricao?: string | null }) {
  const cliente = await clientes.buscar(dados.clienteId);
  if (!cliente) throw new NaoEncontrado('Cliente não encontrado');
  const hoje = relogio.agora();
  if (!vencimentoValido(dados.vencimento, hoje)) throw new DadoInvalido('O vencimento não pode ser anterior à data da venda');
  const total = arred(dados.valor);
  const saldo = await saldoDoCliente(cliente.id);
  const limite = cliente.limiteCredito;
  if (!cabeNoLimite(saldo, total, limite)) {
    throw new RegraViolada(`Limite de crédito excedido: saldo R$ ${saldo.toFixed(2)} + compra R$ ${total.toFixed(2)} passa do limite de R$ ${limite.toFixed(2)}`);
  }
  const venda = await vendas.criar({ clienteId: cliente.id, vencimento: dados.vencimento, total, descricao: dados.descricao || null });
  return calcularVenda(venda, hoje);
}

export async function cancelarVenda(id: number) {
  const v = await vendas.buscar(id);
  if (!v) throw new NaoEncontrado('Venda não encontrada');
  if (v.valoresPagos.length) throw new RegraViolada('Venda com pagamento registrado não pode ser cancelada');
  await vendas.excluir(id);
}

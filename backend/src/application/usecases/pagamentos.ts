// Casos de uso de pagamentos: listar, registrar (RN03) e estornar.
import { arred } from '../../domain/fiado';
import { DadoInvalido, NaoEncontrado } from '../../domain/erros';
import { calcularVenda } from '../calculos';
import { FormaPagamento } from '../ports';
import { pagamentos, relogio, vendas } from '../../infra/container';

export const listarPagamentos = (clienteId?: number) => pagamentos.listar(clienteId);

export async function registrarPagamento(dados: { vendaId: number; valor: number; forma: FormaPagamento }) {
  const v = await vendas.buscar(dados.vendaId);
  if (!v) throw new NaoEncontrado('Venda não encontrada');
  const { saldo } = calcularVenda(v, relogio.agora());
  if (dados.valor <= 0) throw new DadoInvalido('Valor deve ser maior que zero');
  if (arred(dados.valor) > saldo) throw new DadoInvalido(`Valor maior que o saldo da venda (R$ ${saldo.toFixed(2)})`);
  return pagamentos.criar({ vendaId: v.id, clienteId: v.clienteId, valor: arred(dados.valor), forma: dados.forma });
}

export async function excluirPagamento(id: number) {
  if (!(await pagamentos.existe(id))) throw new NaoEncontrado('Pagamento não encontrado');
  await pagamentos.excluir(id);
}

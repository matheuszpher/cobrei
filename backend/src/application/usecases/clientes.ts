// Casos de uso de clientes: listar, detalhar, cadastrar, editar e excluir (RN04).
import { NaoEncontrado, RegraViolada } from '../../domain/erros';
import { calcularVenda, somaSaldos } from '../calculos';
import { DadosCliente } from '../ports';
import { clientes, pagamentos, relogio, vendas } from '../../infra/container';

export async function saldoDoCliente(clienteId: number) {
  const hoje = relogio.agora();
  return somaSaldos((await vendas.listar({ clienteId })).map((v) => calcularVenda(v, hoje)));
}

async function exigirCliente(id: number) {
  const c = await clientes.buscar(id);
  if (!c) throw new NaoEncontrado('Cliente não encontrado');
  return c;
}

export async function listarClientes(busca?: string) {
  const hoje = relogio.agora();
  const lista = await clientes.listar(busca);
  const todas = (await vendas.listar({})).map((v) => calcularVenda(v, hoje));
  return lista.map((c) => ({ ...c, saldoDevedor: somaSaldos(todas.filter((v) => v.clienteId === c.id)) }));
}

export async function detalharCliente(id: number) {
  const c = await exigirCliente(id);
  const hoje = relogio.agora();
  const doCliente = (await vendas.listar({ clienteId: id })).map((v) => calcularVenda(v, hoje));
  return { ...c, saldoDevedor: somaSaldos(doCliente), vendas: doCliente, pagamentos: await pagamentos.listar(id) };
}

export async function criarCliente(dados: DadosCliente) {
  return { ...(await clientes.criar(dados)), saldoDevedor: 0 };
}

export async function atualizarCliente(id: number, dados: Partial<DadosCliente>) {
  await exigirCliente(id);
  const c = await clientes.atualizar(id, dados);
  if (!c) throw new NaoEncontrado('Cliente não encontrado');
  return { ...c, saldoDevedor: await saldoDoCliente(id) };
}

export async function excluirCliente(id: number) {
  await exigirCliente(id);
  if ((await saldoDoCliente(id)) > 0) throw new RegraViolada('Cliente com saldo devedor não pode ser excluído');
  await clientes.excluirComHistorico(id);
}

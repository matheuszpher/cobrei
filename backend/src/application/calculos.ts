// Calcula os dados derivados de uma venda (pago, saldo, status e atraso) a partir das regras do domínio.
import { arred, diasDeAtraso, statusDaVenda } from '../domain/fiado';
import { Venda } from './ports';

export function calcularVenda(v: Venda, hoje: Date) {
  const valorPago = arred(v.valoresPagos.reduce((s, x) => s + x, 0));
  const saldo = arred(v.total - valorPago);
  const status = statusDaVenda(v.total, valorPago);
  return {
    id: v.id, clienteId: v.clienteId, cliente: v.cliente, data: v.data, vencimento: v.vencimento,
    total: v.total, valorPago, saldo, status, descricao: v.descricao,
    diasAtraso: status === 'QUITADA' ? 0 : diasDeAtraso(v.vencimento, hoje),
  };
}

export type VendaCalculada = ReturnType<typeof calcularVenda>;

export const somaSaldos = (vendas: { saldo: number }[]) => arred(vendas.reduce((s, v) => s + v.saldo, 0));

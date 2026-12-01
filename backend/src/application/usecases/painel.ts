// Caso de uso do painel: indicadores, faixas de atraso e últimos seis meses.
import { arred, faixaDeAtraso } from '../../domain/fiado';
import { calcularVenda } from '../calculos';
import { pagamentos, relogio, vendas } from '../../infra/container';
import { listarDevedores } from './devedores';

const chaveMes = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export async function painel() {
  const hoje = relogio.agora();
  const todas = (await vendas.listar({})).map((v) => calcularVenda(v, hoje));
  const recebidos = await pagamentos.listar();
  const devedores = await listarDevedores();

  const faixas = ['Em dia', '1-30 dias', '31-60 dias', '60+ dias'].map((faixa) => ({ faixa, valor: 0 }));
  for (const v of todas.filter((x) => x.saldo > 0)) {
    const f = faixas.find((x) => x.faixa === faixaDeAtraso(v.diasAtraso))!;
    f.valor = arred(f.valor + v.saldo);
  }
  const ultimos6Meses = Array.from({ length: 6 }, (_, i) => {
    const mes = chaveMes(new Date(hoje.getFullYear(), hoje.getMonth() - 5 + i, 1));
    return {
      mes,
      vendido: arred(todas.filter((v) => chaveMes(v.data) === mes).reduce((s, v) => s + v.total, 0)),
      recebido: arred(recebidos.filter((p) => chaveMes(p.data) === mes).reduce((s, p) => s + p.valor, 0)),
    };
  });
  return {
    totalEmAberto: arred(todas.reduce((s, v) => s + v.saldo, 0)),
    totalVencido: arred(todas.filter((v) => v.diasAtraso > 0).reduce((s, v) => s + v.saldo, 0)),
    clientesDevendo: devedores.length,
    recebidoNoMes: ultimos6Meses[5].recebido,
    vendidoNoMes: ultimos6Meses[5].vendido,
    faixasAtraso: faixas,
    ultimos6Meses,
    topDevedores: devedores.slice(0, 5),
  };
}

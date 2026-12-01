// Caso de uso do ranking de devedores (RN02 e ADR-007).
import { arred, diasDeAtraso, nivelDeAtraso } from '../../domain/fiado';
import { calcularVenda } from '../calculos';
import { clientes, relogio, vendas } from '../../infra/container';

export async function listarDevedores() {
  const hoje = relogio.agora();
  const emAberto = (await vendas.listar({})).map((v) => calcularVenda(v, hoje)).filter((v) => v.saldo > 0);
  const lista = (await clientes.listarComUltimaCobranca()).flatMap((c) => {
    const abertas = emAberto.filter((v) => v.clienteId === c.id);
    if (!abertas.length) return [];
    const maisAntiga = abertas.reduce((a, b) => (a.vencimento < b.vencimento ? a : b));
    const dias = diasDeAtraso(maisAntiga.vencimento, hoje);
    return [{
      cliente: { id: c.id, nome: c.nome, telefone: c.telefone },
      saldo: arred(abertas.reduce((s, v) => s + v.saldo, 0)),
      diasAtraso: dias,
      vencimentoMaisAntigo: maisAntiga.vencimento,
      vendasEmAberto: abertas.length,
      nivel: nivelDeAtraso(dias),
      ultimaCobranca: c.ultimaCobranca,
    }];
  });
  // Mais antigo primeiro; empate no atraso desempata pelo maior saldo (ADR-007).
  return lista.sort((a, b) => b.diasAtraso - a.diasAtraso || b.saldo - a.saldo || +a.vencimentoMaisAntigo - +b.vencimentoMaisAntigo);
}

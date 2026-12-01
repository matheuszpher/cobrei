// Leitura de parâmetros de rota e de consulta.
import { Request } from 'express';
import { ErroHttp } from './ErroHttp';

/** Id fora do formato vira 404: o recurso pedido não existe. */
export function idDaRota(req: Request) {
  const valor = Number(req.params.id);
  if (!Number.isInteger(valor) || valor <= 0) throw new ErroHttp(404, 'Registro não encontrado');
  return valor;
}

export function filtroClienteId(valor: unknown) {
  if (valor === undefined || valor === '') return undefined;
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero <= 0) throw new ErroHttp(400, 'Filtro clienteId inválido');
  return numero;
}

import { Prisma } from '@prisma/client';
import { lojaAtual } from '../../infra/lojaAtual';

/** Converte o Decimal do banco em number. */
export const n = (d: Prisma.Decimal | number | null | undefined) => (d == null ? 0 : Number(d));

/** Filtro aplicado a vendas, pagamentos e notificações: só o que é de cliente da loja atual. */
export const daLoja = () => ({ cliente: { usuarioId: lojaAtual() } });

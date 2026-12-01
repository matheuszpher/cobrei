// Validação de entrada com Zod: nada chega aos casos de uso sem passar por aqui.
import { z } from 'zod';

export const cadastroSchema = z.object({
  nomeLoja: z.string().trim().min(2, 'Nome da loja muito curto').max(80, 'Nome da loja muito longo'),
  nome: z.string().trim().min(2, 'Nome muito curto').max(80, 'Nome muito longo'),
  email: z.string().trim().toLowerCase().email('E-mail inválido').max(254, 'E-mail muito longo'),
  senha: z.string().min(8, 'A senha precisa ter no mínimo 8 caracteres').max(72, 'A senha pode ter no máximo 72 caracteres'),
});

export const loginSchema = z.object({ email: z.string().trim().toLowerCase(), senha: z.string() });

export const clienteSchema = z.object({
  nome: z.string().min(2, 'Nome muito curto'),
  telefone: z.string().min(8, 'Telefone inválido'),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')).nullable(),
  endereco: z.string().optional().nullable(),
  limiteCredito: z.coerce.number().min(0),
  observacao: z.string().optional().nullable(),
});

export const vendaSchema = z.object({
  clienteId: z.coerce.number().int(),
  // Data sem hora (AAAA-MM-DD) vale como meio-dia local, para não cair no dia anterior por causa do fuso.
  vencimento: z.preprocess((v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T12:00:00` : v), z.coerce.date()),
  valor: z.coerce.number().min(0.01, 'Valor deve ser de pelo menos R$ 0,01').max(99999999.99, 'Valor muito alto'),
  descricao: z.string().trim().max(200, 'Descrição muito longa').optional().nullable(),
});

export const pagamentoSchema = z.object({
  vendaId: z.coerce.number().int(),
  valor: z.coerce.number().positive('Valor deve ser positivo'),
  forma: z.enum(['DINHEIRO', 'PIX', 'CARTAO']).default('DINHEIRO'),
});

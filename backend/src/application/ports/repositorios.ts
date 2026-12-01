// Portas de persistência. Os tipos usam number para dinheiro: a conversão do banco fica no adaptador.
// Toda implementação deve restringir as consultas à loja da requisição.
export type FormaPagamento = 'DINHEIRO' | 'PIX' | 'CARTAO';

export interface Usuario {
  id: number;
  nome: string;
  nomeLoja: string;
  email: string;
  senhaHash: string;
  criadoEm: Date;
}

export interface Cliente {
  id: number;
  usuarioId: number;
  nome: string;
  telefone: string;
  email: string | null;
  endereco: string | null;
  limiteCredito: number;
  observacao: string | null;
  criadoEm: Date;
}

export interface DadosCliente {
  nome: string;
  telefone: string;
  email?: string | null;
  endereco?: string | null;
  limiteCredito: number;
  observacao?: string | null;
}

export interface Venda {
  id: number;
  clienteId: number;
  cliente: { id: number; nome: string };
  data: Date;
  vencimento: Date;
  total: number;
  descricao: string | null;
  valoresPagos: number[];
}

export interface Pagamento {
  id: number;
  vendaId: number;
  clienteId: number;
  cliente: { nome: string };
  valor: number;
  forma: FormaPagamento;
  data: Date;
}

export interface Notificacao {
  id: number;
  clienteId: number;
  canal: 'WHATSAPP';
  mensagem: string;
  criadaEm: Date;
  cliente: { nome: string };
}

export interface UsuarioRepositorio {
  buscarPorEmail(email: string): Promise<Usuario | null>;
  buscar(id: number): Promise<Usuario | null>;
  criar(dados: { nome: string; nomeLoja: string; email: string; senhaHash: string }): Promise<Usuario>;
}

export interface ClienteRepositorio {
  listar(busca?: string): Promise<Cliente[]>;
  buscar(id: number): Promise<Cliente | null>;
  criar(dados: DadosCliente): Promise<Cliente>;
  atualizar(id: number, dados: Partial<DadosCliente>): Promise<Cliente | null>;
  /** Remove o cliente com vendas, pagamentos e cobranças, numa única transação. */
  excluirComHistorico(id: number): Promise<void>;
  listarComUltimaCobranca(): Promise<(Cliente & { ultimaCobranca: Date | null })[]>;
}

export interface VendaRepositorio {
  listar(filtro: { clienteId?: number }): Promise<Venda[]>;
  buscar(id: number): Promise<Venda | null>;
  criar(dados: { clienteId: number; vencimento: Date; total: number; descricao: string | null }): Promise<Venda>;
  excluir(id: number): Promise<void>;
}

export interface PagamentoRepositorio {
  listar(clienteId?: number): Promise<Pagamento[]>;
  existe(id: number): Promise<boolean>;
  criar(dados: { vendaId: number; clienteId: number; valor: number; forma: FormaPagamento }): Promise<Pagamento>;
  excluir(id: number): Promise<void>;
}

export interface NotificacaoRepositorio {
  listar(): Promise<Notificacao[]>;
  criar(dados: { clienteId: number; mensagem: string }): Promise<Notificacao>;
}

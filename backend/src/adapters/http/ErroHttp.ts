// Erro que só existe na borda HTTP (token ausente, parâmetro inválido, excesso de tentativas).
export class ErroHttp extends Error {
  constructor(public readonly status: number, mensagem: string) {
    super(mensagem);
  }
}

// Portas de serviços externos: o núcleo depende destas interfaces, não das tecnologias.
export interface Relogio {
  agora(): Date;
}

export interface ResultadoEnvio {
  link: string;
  mensagem: string;
}

export interface Notificador {
  enviar(telefone: string, mensagem: string): Promise<ResultadoEnvio>;
}

export interface CriptografiaDeSenha {
  gerarHash(senha: string): Promise<string>;
  conferir(senha: string, hash: string): Promise<boolean>;
}

export interface EmissorDeToken {
  emitir(usuarioId: number, nome: string): string;
  /** Devolve o id do usuário dono do token, ou null se o token não vale. */
  lerUsuario(token: string): number | null;
}
